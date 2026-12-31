import { SmmPostStatus } from '@prisma/client';
import { inject, injectable } from 'inversify';
import { TYPES } from '../config/ioc.types';
import CustomError from '../exceptions/custom-error';
import NotFoundError from '../exceptions/not-found-error';
import {
  CreateSmmPostModel,
  ListResponseDto,
  RetrySmmPostModel,
  ScheduleSmmPostModel,
  SmmDashboardDto,
  SmmPostDto,
  SmmPostFilterParams,
  UpdateSmmPostModel,
} from '@pms/types';
import { SmmPostState } from '../utils/smm/smm-state';
import { isFacebookConfigured } from '../utils/smm/graph-client';
import { publishDedupeKey, SMM_PROCESS_CONTENT_JOB, SMM_PUBLISH_JOB } from '../utils/smm/smm-jobs';
import type IUnitOfWork from '../repository/interfaces/iunitofwork.repository';
import { ISmmPostService } from './interfaces/Ismm-post.service';

export { SMM_PUBLISH_JOB };

// HTTP-side lifecycle: writes rows and enqueues jobs, NEVER calls Facebook.
// Only the worker talks to the Graph API, so a slow Meta can't slow a request.
@injectable()
export class SmmPostService implements ISmmPostService {
  constructor(@inject(TYPES.IUnitOfWork) private unitOfWork: IUnitOfWork) {}

  async getAll(filters?: SmmPostFilterParams): Promise<ListResponseDto<SmmPostDto>> {
    return this.unitOfWork.SmmPost.findAll(filters);
  }

  async getById(id: string): Promise<SmmPostDto> {
    const post = await this.unitOfWork.SmmPost.findById(id);
    if (!post) throw new NotFoundError('Post not found');
    return post;
  }

  async create(model: CreateSmmPostModel, userId: string): Promise<SmmPostDto> {
    await this.assertPagesExist(model.pageIds);
    const scheduledAt = this.parseScheduledAt(model.scheduledAt);

    const id = await this.unitOfWork.SmmPost.create({
      title: model.title,
      caption: model.caption ?? '',
      hashtags: model.hashtags ?? [],
      linkUrl: model.linkUrl ?? null,
      images: model.images ?? [],
      status: scheduledAt ? SmmPostStatus.SCHEDULED : SmmPostStatus.DRAFT,
      scheduledAt,
      timezone: model.timezone ?? 'UTC',
      createdById: userId,
      pageIds: model.pageIds,
    });

    if (scheduledAt) await this.enqueuePublish(id, scheduledAt);
    return this.getById(id);
  }

  async update(id: string, model: UpdateSmmPostModel, userId: string): Promise<SmmPostDto> {
    const post = await this.getRowOrThrow(id);
    if (!SmmPostState.isEditable(post.status)) {
      throw new CustomError(`A ${post.status.toLowerCase().replace(/_/g, ' ')} post cannot be edited`, 409, undefined, 'NOT_EDITABLE');
    }
    if (model.pageIds) await this.assertPagesExist(model.pageIds);

    // undefined = untouched; null = explicitly unscheduled.
    const scheduleTouched = model.scheduledAt !== undefined;
    const scheduledAt = scheduleTouched ? this.parseScheduledAt(model.scheduledAt) : post.scheduledAt;
    const nextStatus =
      post.status === SmmPostStatus.FAILED ? post.status : scheduledAt ? SmmPostStatus.SCHEDULED : SmmPostStatus.DRAFT;

    await this.unitOfWork.SmmPost.update(
      id,
      {
        ...(model.title !== undefined && { title: model.title }),
        ...(model.caption !== undefined && { caption: model.caption }),
        ...(model.hashtags !== undefined && { hashtags: model.hashtags }),
        ...(model.linkUrl !== undefined && { linkUrl: model.linkUrl ?? null }),
        ...(model.images !== undefined && { images: model.images }),
        ...(scheduleTouched && { scheduledAt }),
        ...(model.timezone !== undefined && { timezone: model.timezone }),
        status: nextStatus,
        updatedBy: { connect: { userId } },
      },
      { pageIds: model.pageIds }
    );

    // Any pending job carries the old time: replace it.
    await this.unitOfWork.Job.cancelByDedupePrefix(publishDedupeKey(id));
    if (nextStatus === SmmPostStatus.SCHEDULED && scheduledAt) {
      await this.enqueuePublish(id, scheduledAt);
    }

    return this.getById(id);
  }

  async delete(id: string): Promise<void> {
    const post = await this.getRowOrThrow(id);
    if (post.status !== SmmPostStatus.DRAFT && post.status !== SmmPostStatus.CANCELLED) {
      throw new CustomError('Only draft or cancelled posts can be deleted', 409, undefined, 'NOT_DELETABLE');
    }
    await this.unitOfWork.Job.cancelByDedupePrefix(publishDedupeKey(id));
    await this.unitOfWork.transaction(async (tx) => {
      await tx.smmPostTarget.deleteMany({ where: { postId: id } });
      await tx.smmPost.delete({ where: { id } });
    });
  }

  async publishNow(id: string, userId: string): Promise<SmmPostDto> {
    const post = await this.getRowOrThrow(id);
    if (post.status !== SmmPostStatus.SCHEDULED) SmmPostState.assertTransition(post.status, SmmPostStatus.SCHEDULED);

    if (SmmPostState.isRetryable(post.status)) {
      await this.unitOfWork.SmmPost.resetTargets(id);
    }
    await this.unitOfWork.SmmPost.update(id, {
      status: SmmPostStatus.SCHEDULED,
      scheduledAt: new Date(),
      updatedBy: { connect: { userId } },
    });
    await this.enqueuePublish(id, new Date());
    return this.getById(id);
  }

  async schedule(id: string, model: ScheduleSmmPostModel, userId: string): Promise<SmmPostDto> {
    const post = await this.getRowOrThrow(id);
    if (post.status !== SmmPostStatus.SCHEDULED) SmmPostState.assertTransition(post.status, SmmPostStatus.SCHEDULED);

    const scheduledAt = this.parseScheduledAt(model.scheduledAt);
    if (!scheduledAt || scheduledAt.getTime() < Date.now() - 60_000) {
      throw new CustomError('The scheduled time must be in the future', 400);
    }

    if (SmmPostState.isRetryable(post.status)) {
      await this.unitOfWork.SmmPost.resetTargets(id);
    }
    await this.unitOfWork.SmmPost.update(id, {
      status: SmmPostStatus.SCHEDULED,
      scheduledAt,
      ...(model.timezone !== undefined && { timezone: model.timezone }),
      updatedBy: { connect: { userId } },
    });
    await this.unitOfWork.Job.cancelByDedupePrefix(publishDedupeKey(id));
    await this.enqueuePublish(id, scheduledAt);
    return this.getById(id);
  }

  async cancel(id: string, userId: string): Promise<SmmPostDto> {
    const post = await this.getRowOrThrow(id);
    SmmPostState.assertTransition(post.status, SmmPostStatus.CANCELLED);

    await this.unitOfWork.Job.cancelByDedupePrefix(publishDedupeKey(id));
    await this.unitOfWork.SmmPost.cancelPendingTargets(id);
    await this.unitOfWork.SmmPost.update(id, { status: SmmPostStatus.CANCELLED, updatedBy: { connect: { userId } } });
    return this.getById(id);
  }

  async retry(id: string, model: RetrySmmPostModel | undefined, userId: string): Promise<SmmPostDto> {
    const post = await this.getRowOrThrow(id);
    if (!SmmPostState.isRetryable(post.status)) {
      throw new CustomError('Only failed or partially published posts can be retried', 409, undefined, 'NOT_RETRYABLE');
    }

    const reset = await this.unitOfWork.SmmPost.resetTargets(id, model?.targetIds);
    if (reset === 0) {
      throw new CustomError('There are no failed targets to retry', 409);
    }

    await this.unitOfWork.SmmPost.update(id, { status: SmmPostStatus.SCHEDULED, scheduledAt: new Date(), updatedBy: { connect: { userId } } });
    await this.enqueuePublish(id, new Date());
    return this.getById(id);
  }

  async dashboard(): Promise<SmmDashboardDto> {
    const [pageCounts, accounts, stats, queueDue, rules, content] = await Promise.all([
      this.unitOfWork.Social.countPages(),
      this.unitOfWork.Social.countAccounts(),
      this.unitOfWork.SmmPost.stats(),
      this.unitOfWork.Job.countDue([SMM_PUBLISH_JOB, SMM_PROCESS_CONTENT_JOB]),
      this.unitOfWork.SmmRule.count(),
      this.unitOfWork.SmmContent.count(),
    ]);

    return {
      configured: isFacebookConfigured(),
      accounts,
      pages: pageCounts.total,
      activePages: pageCounts.active,
      pagesNeedingReconnect: pageCounts.needsReconnect,
      postsByStatus: stats.byStatus,
      publishedLast7Days: stats.publishedLast7Days,
      queueDue,
      upcoming: stats.upcoming,
      recentFailures: stats.recentFailures,
      rules,
      content,
    };
  }

  private async getRowOrThrow(id: string) {
    const post = await this.unitOfWork.SmmPost.getRow(id);
    if (!post) throw new NotFoundError('Post not found');
    return post;
  }

  private async enqueuePublish(postId: string, runAt: Date): Promise<void> {
    await this.unitOfWork.Job.enqueue(SMM_PUBLISH_JOB, { postId }, { runAt, priority: 50, dedupeKey: publishDedupeKey(postId) });
  }

  private parseScheduledAt(raw: string | null | undefined): Date | null {
    if (raw === undefined || raw === null || raw === '') return null;
    const parsed = new Date(raw);
    if (isNaN(parsed.getTime())) throw new CustomError('scheduledAt is not a valid datetime', 400);
    return parsed;
  }

  private async assertPagesExist(pageIds: string[]): Promise<void> {
    const pages = await this.unitOfWork.Social.findPages();
    const known = new Set(pages.map((page) => page.id));
    const missing = pageIds.filter((pageId) => !known.has(pageId));
    if (missing.length > 0) {
      throw new CustomError('One or more selected Pages do not exist', 400);
    }
  }
}
