import { Job, JobStatus, Prisma } from '@prisma/client';
import prisma from '../config/prisma';
import env from '../config/env';
import logger from '../utils/logger';
import { ListResponseDto, SmmJobDto, SmmJobFilterParams } from '@pms/types';
import { EnqueueOptions, EnqueueResult, FailOptions, IJobRepository } from './interfaces/ijob.repository';

const FINISHED: JobStatus[] = [JobStatus.COMPLETED, JobStatus.FAILED, JobStatus.DEAD, JobStatus.CANCELLED];

function isDedupeKeyConflict(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === 'P2002' &&
    Array.isArray((error.meta as { target?: unknown } | undefined)?.target) &&
    ((error.meta as { target: string[] }).target ?? []).includes('dedupeKey')
  );
}

export class JobRepository implements IJobRepository {
  async enqueue(type: string, payload: Prisma.InputJsonValue, options?: EnqueueOptions): Promise<EnqueueResult> {
    const data = {
      type,
      payload,
      runAt: options?.runAt ?? new Date(),
      priority: options?.priority ?? 100,
      maxAttempts: options?.maxAttempts ?? env.SMM_JOB_MAX_ATTEMPTS,
      dedupeKey: options?.dedupeKey ?? null,
    };

    if (!data.dedupeKey) {
      return { job: await prisma.job.create({ data }), deduplicated: false };
    }

    try {
      return await prisma.$transaction(async (tx) => {
        const existing = await tx.job.findUnique({ where: { dedupeKey: data.dedupeKey as string } });
        if (existing) {
          if (existing.status === JobStatus.PENDING || existing.status === JobStatus.ACTIVE) {
            return { job: existing, deduplicated: true };
          }
          // A finished run only blocks the key, not the work.
          await tx.job.update({ where: { id: existing.id }, data: { dedupeKey: null } });
        }
        return { job: await tx.job.create({ data }), deduplicated: false };
      });
    } catch (error) {
      // Concurrent enqueue race: the loser re-reads the winner.
      if (isDedupeKeyConflict(error)) {
        const winner = await prisma.job.findUnique({ where: { dedupeKey: data.dedupeKey as string } });
        if (winner) return { job: winner, deduplicated: true };
      }
      throw error;
    }
  }

  // Raw SQL: Prisma has no FOR UPDATE SKIP LOCKED, which is what lets
  // concurrent workers claim disjoint batches without double-publishing.
  async claim(types: string[], limit: number, workerId: string, lockTtlMs: number): Promise<Job[]> {
    if (types.length === 0 || limit <= 0) return [];
    const now = new Date();
    const lockExpiresAt = new Date(now.getTime() + lockTtlMs);

    const rows = await prisma.$queryRaw<Job[]>`
      UPDATE "Job"
      SET "status" = 'ACTIVE',
          "attempts" = "attempts" + 1,
          "startedAt" = COALESCE("startedAt", ${now}),
          "lockedBy" = ${workerId},
          "lockedAt" = ${now},
          "lockExpiresAt" = ${lockExpiresAt},
          "updatedAt" = ${now}
      WHERE "id" IN (
        SELECT "id" FROM "Job"
        WHERE "status" = 'PENDING'
          AND "runAt" <= ${now}
          AND "type" = ANY(${types})
        ORDER BY "priority" ASC, "runAt" ASC
        LIMIT ${limit}
        FOR UPDATE SKIP LOCKED
      )
      RETURNING *;
    `;
    return rows;
  }

  async complete(id: string, result?: Prisma.InputJsonValue): Promise<void> {
    await prisma.job.update({
      where: { id },
      data: {
        status: JobStatus.COMPLETED,
        completedAt: new Date(),
        lockedBy: null,
        lockExpiresAt: null,
        ...(result !== undefined && { result }),
      },
    });
  }

  async fail(id: string, attempts: number, maxAttempts: number, errorMessage: string, options: FailOptions): Promise<void> {
    const willRetry = options.retryable && attempts < maxAttempts;
    // Exponential backoff + jitter, capped at an hour.
    const base = env.SMM_JOB_BACKOFF_BASE_MS * Math.pow(2, Math.max(0, attempts - 1));
    const backoffMs =
      options.retryAfterSeconds !== undefined
        ? options.retryAfterSeconds * 1000
        : Math.min(base, 3_600_000) + Math.min(Math.random() * base * 0.2, 30_000);

    await prisma.job.update({
      where: { id },
      data: willRetry
        ? {
            status: JobStatus.PENDING,
            runAt: new Date(Date.now() + backoffMs),
            lockedBy: null,
            lockExpiresAt: null,
            lastError: errorMessage.slice(0, 2000),
          }
        : {
            status: JobStatus.DEAD,
            completedAt: new Date(),
            lockedBy: null,
            lockExpiresAt: null,
            lastError: errorMessage.slice(0, 2000),
          },
    });

    if (!willRetry) {
      logger.warn('job moved to dead letter', { jobId: id, attempts, maxAttempts });
    }
  }

  async cancelByDedupePrefix(prefix: string): Promise<number> {
    const result = await prisma.job.updateMany({
      where: { status: JobStatus.PENDING, dedupeKey: { startsWith: prefix } },
      data: { status: JobStatus.CANCELLED, dedupeKey: null, completedAt: new Date() },
    });
    return result.count;
  }

  async reclaimStale(): Promise<number> {
    const result = await prisma.job.updateMany({
      where: { status: JobStatus.ACTIVE, lockExpiresAt: { lt: new Date() } },
      data: { status: JobStatus.PENDING, lockedBy: null, lockExpiresAt: null },
    });
    if (result.count > 0) logger.warn('reclaimed stale jobs from crashed workers', { count: result.count });
    return result.count;
  }

  async countDue(types: string[]): Promise<number> {
    if (types.length === 0) return 0;
    return prisma.job.count({ where: { status: JobStatus.PENDING, runAt: { lte: new Date() }, type: { in: types } } });
  }

  async purgeFinished(olderThanDays: number): Promise<number> {
    const cutoff = new Date(Date.now() - olderThanDays * 24 * 60 * 60 * 1000);
    const result = await prisma.job.deleteMany({ where: { status: { in: FINISHED }, updatedAt: { lt: cutoff } } });
    return result.count;
  }

  async findAll(filters?: SmmJobFilterParams): Promise<ListResponseDto<SmmJobDto>> {
    const page = filters?.page ?? 1;
    const limit = filters?.recordPerPage ?? 20;
    const where: Prisma.JobWhereInput = {};
    if (filters?.status !== undefined) where.status = filters.status;
    if (filters?.type !== undefined) where.type = filters.type;
    if (filters?.search) where.lastError = { contains: filters.search, mode: 'insensitive' };

    const [rows, total] = await Promise.all([
      prisma.job.findMany({ where, orderBy: { createdAt: 'desc' }, skip: (page - 1) * limit, take: limit }),
      prisma.job.count({ where }),
    ]);

    const postIds = new Set<string>();
    for (const row of rows) {
      const postId = (row.payload as { postId?: string } | null)?.postId;
      if (typeof postId === 'string') postIds.add(postId);
    }
    const posts =
      postIds.size > 0 ? await prisma.smmPost.findMany({ where: { id: { in: [...postIds] } }, select: { id: true, title: true } }) : [];
    const titles = new Map(posts.map((post) => [post.id, post.title]));

    const data: SmmJobDto[] = rows.map((row) => {
      const postId = (row.payload as { postId?: string } | null)?.postId ?? null;
      return {
        id: row.id,
        type: row.type,
        status: row.status,
        priority: row.priority,
        runAt: row.runAt,
        attempts: row.attempts,
        maxAttempts: row.maxAttempts,
        startedAt: row.lockedAt,
        completedAt: FINISHED.includes(row.status) ? row.updatedAt : null,
        lastError: row.lastError,
        dedupeKey: row.dedupeKey,
        createdAt: row.createdAt,
        updatedAt: row.updatedAt,
        postId,
        postTitle: postId ? (titles.get(postId) ?? null) : null,
      };
    });

    return { totalRecord: total, data };
  }
}
