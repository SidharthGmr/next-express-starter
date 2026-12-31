import crypto from 'crypto';
import { Job, SmmPostStatus, SmmTargetStatus } from '@prisma/client';
import { inject, injectable } from 'inversify';
import { TYPES } from '../config/ioc.types';
import env from '../config/env';
import logger from '../utils/logger';
import { ListResponseDto, NotificationTypeEnum, SmmJobDto, SmmJobFilterParams } from '@pms/types';
import { SmmPostState, SmmTargetState, buildSmmMessage } from '../utils/smm/smm-state';
import { MetaApiError, errorRequiresReconnect, isRetryableSmmError } from '../utils/smm/meta-api-error';
import { SMM_PROCESS_CONTENT_JOB, SMM_PUBLISH_JOB } from '../utils/smm/smm-jobs';
import type IUnitOfWork from '../repository/interfaces/iunitofwork.repository';
import type { SmmPostRow } from '../repository/interfaces/ismm-post.repository';
import type { IFacebookService } from './interfaces/Ifacebook.service';
import type { ISmmContentService } from './interfaces/Ismm-content.service';
import { ISmmWorkerService, SmmTickResult } from './interfaces/Ismm-worker.service';

const SWEEP_HORIZON_MS = 5 * 60 * 1000;
const INTERRUPTED_STALE_MS = 30 * 60 * 1000;

// The only code that calls Facebook. Jobs come off the durable queue; each
// target succeeds or fails on its own, so one dead Page never aborts the rest.
@injectable()
export class SmmWorkerService implements ISmmWorkerService {
  private readonly workerId = `worker-${crypto.randomBytes(4).toString('hex')}`;

  constructor(
    @inject(TYPES.IUnitOfWork) private unitOfWork: IUnitOfWork,
    @inject(TYPES.IFacebookService) private facebook: IFacebookService,
    @inject(TYPES.ISmmContentService) private content: ISmmContentService
  ) {}

  async listJobs(filters?: SmmJobFilterParams): Promise<ListResponseDto<SmmJobDto>> {
    return this.unitOfWork.Job.findAll(filters);
  }

  async tick(maxJobs = 10): Promise<SmmTickResult> {
    const [sweptPosts, reclaimedJobs] = await Promise.all([this.sweepDuePosts(), this.unitOfWork.Job.reclaimStale()]);
    await this.unitOfWork.Social.purgeExpiredOAuthStates().catch(() => 0);

    const jobs = await this.unitOfWork.Job.claim([SMM_PUBLISH_JOB, SMM_PROCESS_CONTENT_JOB], maxJobs, this.workerId, env.SMM_WORKER_LOCK_TTL_MS);
    let completed = 0;
    let failed = 0;

    for (const job of jobs) {
      try {
        if (job.type === SMM_PROCESS_CONTENT_JOB) await this.handleContentJob(job);
        else await this.handlePublishJob(job);
        await this.unitOfWork.Job.complete(job.id);
        completed++;
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        await this.unitOfWork.Job.fail(job.id, job.attempts, job.maxAttempts, message, {
          retryable: isRetryableSmmError(error),
          retryAfterSeconds: error instanceof MetaApiError ? error.retryAfterSeconds : undefined,
        });
        failed++;
      }
    }

    if (jobs.length > 0) {
      logger.info('smm worker tick', { sweptPosts, reclaimedJobs, claimed: jobs.length, completed, failed });
    }
    return { sweptPosts, reclaimedJobs, claimed: jobs.length, completed, failed };
  }

  /** Safety net: SCHEDULED posts whose enqueue was lost still get a job. */
  private async sweepDuePosts(): Promise<number> {
    const due = await this.unitOfWork.SmmPost.findDueScheduled(SWEEP_HORIZON_MS, 100);
    for (const post of due) {
      await this.unitOfWork.Job.enqueue(
        SMM_PUBLISH_JOB,
        { postId: post.id },
        // runAt keeps the wall-clock time: the horizon must not publish early.
        { priority: 50, dedupeKey: `smm:post:${post.id}:publish`, ...(post.scheduledAt && { runAt: post.scheduledAt }) }
      );
    }

    const interrupted = await this.unitOfWork.SmmPost.findInterrupted(Math.max(INTERRUPTED_STALE_MS, env.SMM_WORKER_LOCK_TTL_MS), 50);
    for (const post of interrupted) {
      await this.unitOfWork.Job.enqueue(SMM_PUBLISH_JOB, { postId: post.id }, { priority: 20, dedupeKey: `smm:post:${post.id}:recover:${Date.now()}` });
    }

    return due.length + interrupted.length;
  }

  private async handleContentJob(job: Job): Promise<void> {
    const payload = job.payload as { contentItemId?: string };
    if (!payload.contentItemId) return;
    await this.content.processContent(payload.contentItemId);
  }

  private async handlePublishJob(job: Job): Promise<void> {
    const payload = job.payload as { postId?: string; targetIds?: string[] };
    if (!payload.postId) return;

    const post = await this.unitOfWork.SmmPost.getRow(payload.postId);
    if (!post) return;
    if (!SmmPostState.shouldHonourScheduledJob(post.status)) {
      logger.info('smm publish job skipped - post no longer publishable', { postId: post.id, status: post.status });
      return;
    }

    if (post.status !== SmmPostStatus.PROCESSING) {
      await this.unitOfWork.SmmPost.update(post.id, {
        status: SmmPostStatus.PROCESSING,
        attemptCount: { increment: 1 },
        lastAttemptAt: new Date(),
      });
    }

    const message = buildSmmMessage(post.caption, post.hashtags);
    const wanted = payload.targetIds && payload.targetIds.length > 0 ? new Set(payload.targetIds) : null;
    const targets = post.targets.filter((target) => SmmTargetState.isPublishable(target.status) && (!wanted || wanted.has(target.id)));

    const transientErrors: unknown[] = [];
    let publishedCount = 0;
    let firstError: string | null = null;

    for (const target of targets) {
      await this.unitOfWork.SmmPost.updateTarget(target.id, {
        status: SmmTargetStatus.PROCESSING,
        attempts: { increment: 1 },
        lastAttemptAt: new Date(),
      });

      try {
        const result = await this.facebook.publishToPage(target.pageId, {
          message,
          linkUrl: post.linkUrl,
          images: post.images,
        });

        await this.unitOfWork.SmmPost.updateTarget(target.id, {
          status: SmmTargetStatus.PUBLISHED,
          remotePostId: result.remotePostId,
          permalinkUrl: result.permalinkUrl,
          publishedAt: new Date(),
          lastError: null,
          lastErrorCode: null,
          lastErrorSubcode: null,
          fbTraceId: null,
        });
        await this.unitOfWork.Social.updatePage(target.pageId, { lastPublishedAt: new Date() });
        publishedCount++;
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : String(error);
        if (!firstError) firstError = errorMessage;

        await this.unitOfWork.SmmPost.updateTarget(target.id, {
          status: SmmTargetStatus.FAILED,
          lastError: errorMessage.slice(0, 1000),
          ...(error instanceof MetaApiError && {
            lastErrorCode: error.graphCode ?? null,
            lastErrorSubcode: error.graphSubcode ?? null,
            fbTraceId: error.fbTraceId ?? null,
          }),
        });

        if (errorRequiresReconnect(error)) {
          await this.facebook.markPageCredentialsInvalid(target.pageId, errorMessage);
          await this.notify(post, 'Facebook connection needs attention', `Publishing to "${target.page.name}" failed: the connection must be re-authorised.`, {
            kind: 'token-invalid',
            pageId: target.pageId,
          });
        } else if (isRetryableSmmError(error)) {
          transientErrors.push(error);
        }

        logger.warn('smm target publish failed', {
          postId: post.id,
          targetId: target.id,
          pageId: target.pageId,
          error: errorMessage,
          requiresReconnect: errorRequiresReconnect(error),
          retryable: isRetryableSmmError(error),
        });
      }
    }

    const statuses = await this.unitOfWork.SmmPost.targetStatuses(post.id);
    const derived = SmmPostState.deriveStatusFromTargets(statuses);

    if (derived !== SmmPostStatus.PROCESSING) {
      await this.unitOfWork.SmmPost.update(post.id, {
        status: derived,
        lastError: derived === SmmPostStatus.PUBLISHED ? null : firstError,
        ...((derived === SmmPostStatus.PUBLISHED || derived === SmmPostStatus.PARTIALLY_PUBLISHED) && { publishedAt: new Date() }),
      });

      if (derived === SmmPostStatus.FAILED || derived === SmmPostStatus.PARTIALLY_PUBLISHED) {
        await this.notify(
          post,
          derived === SmmPostStatus.FAILED ? 'Social post failed' : 'Social post partially published',
          `"${post.title}" ${derived === SmmPostStatus.FAILED ? 'could not be published to any Page' : 'failed on some Pages'}.${firstError ? ` Last error: ${firstError.slice(0, 200)}` : ''}`,
          { kind: 'post-failed', postId: post.id }
        );
      }
    }

    // Retry via queue backoff only when nothing published: a partial success
    // re-running automatically could double-post.
    if (transientErrors.length > 0 && publishedCount === 0 && job.attempts < job.maxAttempts) {
      throw transientErrors[0];
    }
  }

  private async notify(post: SmmPostRow, title: string, message: string, metadataMatch: Record<string, unknown>): Promise<void> {
    try {
      const alreadyOpen = await this.unitOfWork.Notification.hasUnread(post.createdById, NotificationTypeEnum.General, metadataMatch);
      if (alreadyOpen) return;
      await this.unitOfWork.Notification.createMany([
        {
          recipientId: post.createdById,
          type: NotificationTypeEnum.General,
          title,
          message,
          link: '/admin/smm-posts',
          metadata: metadataMatch,
        },
      ]);
    } catch (error) {
      logger.warn('smm notification failed', { postId: post.id, error: (error as Error).message });
    }
  }
}
