import { Prisma, SmmPost, SmmPostStatus, SmmPostTarget, SmmTargetStatus } from '@prisma/client';
import { ListResponseDto, SmmPostDto, SmmPostFilterParams } from '@pms/types';

export type SmmPostRow = SmmPost & {
  targets: (SmmPostTarget & { page: { id: string; name: string; pictureUrl: string | null; status: string; isActive: boolean } })[];
  createdBy?: { name: string } | null;
};

export interface SmmPostStats {
  byStatus: Record<SmmPostStatus, number>;
  publishedLast7Days: number;
  upcoming: { id: string; title: string; status: SmmPostStatus; scheduledAt: Date | null }[];
  recentFailures: { id: string; title: string; status: SmmPostStatus; lastError: string | null; lastAttemptAt: Date | null }[];
}

export interface ISmmPostRepository {
  findAll(filters?: SmmPostFilterParams): Promise<ListResponseDto<SmmPostDto>>;
  findById(id: string, tx?: Prisma.TransactionClient): Promise<SmmPostDto | null>;
  /** Internal row (with target rows) for the worker and the lifecycle service. */
  getRow(id: string, tx?: Prisma.TransactionClient): Promise<SmmPostRow | null>;

  create(data: {
    title: string;
    caption: string;
    hashtags: string[];
    linkUrl: string | null;
    images: string[];
    status: SmmPostStatus;
    scheduledAt: Date | null;
    timezone: string;
    createdById: string;
    pageIds: string[];
    source?: 'MANUAL' | 'AUTO_RULE';
    idempotencyKey?: string;
    contentItemId?: string;
    ruleId?: string;
  }): Promise<string>;

  findIdByIdempotencyKey(key: string): Promise<string | null>;
  stats(): Promise<SmmPostStats>;

  update(
    id: string,
    data: Prisma.SmmPostUpdateInput,
    options?: { pageIds?: string[] | undefined; tx?: Prisma.TransactionClient }
  ): Promise<void>;

  updateTarget(targetId: string, data: Prisma.SmmPostTargetUpdateInput, tx?: Prisma.TransactionClient): Promise<void>;
  /** Reset targets (by id, or every failed one) back to PENDING for a retry. */
  resetTargets(postId: string, targetIds?: string[]): Promise<number>;
  cancelPendingTargets(postId: string): Promise<void>;

  /** SCHEDULED posts whose time has come (within `horizonMs`), for the sweep. */
  findDueScheduled(horizonMs: number, take: number): Promise<{ id: string; scheduledAt: Date | null }[]>;
  /** PROCESSING posts untouched for longer than `staleMs` - interrupted runs. */
  findInterrupted(staleMs: number, take: number): Promise<{ id: string }[]>;

  targetStatuses(postId: string, tx?: Prisma.TransactionClient): Promise<SmmTargetStatus[]>;
}
