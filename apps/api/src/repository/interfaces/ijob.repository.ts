import { Job, Prisma } from '@prisma/client';
import { ListResponseDto, SmmJobDto, SmmJobFilterParams } from '@pms/types';

export interface EnqueueOptions {
  runAt?: Date;
  priority?: number;
  maxAttempts?: number;
  /** Unique key: a second enqueue with the same key while a run is pending/active is a no-op. */
  dedupeKey?: string;
}

export interface EnqueueResult {
  job: Job;
  /** True when an existing pending/active job absorbed this enqueue. */
  deduplicated: boolean;
}

export interface FailOptions {
  retryable: boolean;
  /** Overrides exponential backoff (e.g. Meta rate-limit retry-after). */
  retryAfterSeconds?: number | undefined;
}

/**
 * Postgres-backed durable job queue. Scheduled work is rows, never timers:
 * a crash, deploy or restart loses nothing. Claims use FOR UPDATE SKIP LOCKED
 * so concurrent workers take disjoint batches without double-publishing.
 */
export interface IJobRepository {
  enqueue(type: string, payload: Prisma.InputJsonValue, options?: EnqueueOptions): Promise<EnqueueResult>;
  /** Atomically claim up to `limit` due jobs for `workerId`, bumping attempts and setting the lock. */
  claim(types: string[], limit: number, workerId: string, lockTtlMs: number): Promise<Job[]>;
  complete(id: string, result?: Prisma.InputJsonValue): Promise<void>;
  /** Retryable failure -> PENDING with backoff; exhausted/permanent -> DEAD. */
  fail(id: string, attempts: number, maxAttempts: number, errorMessage: string, options: FailOptions): Promise<void>;
  /** Cancel pending jobs whose dedupeKey starts with the prefix (unschedule). */
  cancelByDedupePrefix(prefix: string): Promise<number>;
  /** ACTIVE jobs whose lock expired (crashed worker) back to PENDING. */
  reclaimStale(): Promise<number>;
  countDue(types: string[]): Promise<number>;
  purgeFinished(olderThanDays: number): Promise<number>;
  /** Activity log for the admin UI, newest first, with post titles resolved. */
  findAll(filters?: SmmJobFilterParams): Promise<ListResponseDto<SmmJobDto>>;
}
