import { Prisma, SmmPostStatus, SmmTargetStatus } from '@prisma/client';
import prisma from '../config/prisma';
import { JsonValue, ListResponseDto, SmmPostDto, SmmPostFilterParams, SmmPostTargetDto } from '@pms/types';
import { ISmmPostRepository, SmmPostRow, SmmPostStats } from './interfaces/ismm-post.repository';

const postInclude = {
  targets: {
    include: { page: { select: { id: true, name: true, pictureUrl: true, status: true, isActive: true } } },
    orderBy: { createdAt: 'asc' as const },
  },
  createdBy: { select: { name: true } },
  rule: { select: { name: true } },
};

type PostWithRelations = Prisma.SmmPostGetPayload<{ include: typeof postInclude }>;

const SORTABLE_COLUMNS = new Set(['title', 'status', 'scheduledAt', 'publishedAt', 'createdAt', 'updatedAt']);

function toTargetDto(row: PostWithRelations['targets'][number]): SmmPostTargetDto {
  return {
    id: row.id,
    postId: row.postId,
    pageId: row.pageId,
    status: row.status,
    remotePostId: row.remotePostId,
    permalinkUrl: row.permalinkUrl,
    publishedAt: row.publishedAt,
    attempts: row.attempts,
    lastAttemptAt: row.lastAttemptAt,
    lastError: row.lastError,
    lastErrorCode: row.lastErrorCode,
    lastErrorSubcode: row.lastErrorSubcode,
    fbTraceId: row.fbTraceId,
    page: {
      id: row.page.id,
      name: row.page.name,
      pictureUrl: row.page.pictureUrl,
      status: row.page.status,
      isActive: row.page.isActive,
    },
  };
}

function toDto(row: PostWithRelations): SmmPostDto {
  return {
    id: row.id,
    title: row.title,
    caption: row.caption,
    hashtags: row.hashtags,
    linkUrl: row.linkUrl,
    images: row.images,
    status: row.status,
    source: row.source,
    ruleId: row.ruleId,
    ruleName: row.rule?.name ?? null,
    contentItemId: row.contentItemId,
    scheduledAt: row.scheduledAt,
    timezone: row.timezone,
    publishedAt: row.publishedAt,
    attemptCount: row.attemptCount,
    maxAttempts: row.maxAttempts,
    lastError: row.lastError,
    lastAttemptAt: row.lastAttemptAt,
    createdById: row.createdById,
    createdByName: row.createdBy?.name ?? null,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    metadata: (row.metadata ?? null) as JsonValue | null,
    targets: row.targets.map(toTargetDto),
  };
}

export class SmmPostRepository implements ISmmPostRepository {
  async findAll(filters?: SmmPostFilterParams): Promise<ListResponseDto<SmmPostDto>> {
    let page = 1;
    let limit = 10;
    const where: Prisma.SmmPostWhereInput = {};

    if (filters) {
      page = filters.page ?? page;
      limit = filters.recordPerPage ?? limit;

      if (filters.search) {
        where.OR = [
          { title: { contains: filters.search, mode: 'insensitive' } },
          { caption: { contains: filters.search, mode: 'insensitive' } },
        ];
      }
      if (filters.status !== undefined) where.status = filters.status;
      if (filters.pageId !== undefined) where.targets = { some: { pageId: filters.pageId } };
      if (filters.scheduledFrom != null || filters.scheduledTo != null) {
        const range = {
          ...(filters.scheduledFrom != null && { gte: new Date(filters.scheduledFrom) }),
          ...(filters.scheduledTo != null && { lte: new Date(filters.scheduledTo) }),
        };
        where.AND = [{ OR: [{ scheduledAt: range }, { publishedAt: range }] }];
      }
      if (filters.startDate != null || filters.endDate != null) {
        where.createdAt = {
          ...(filters.startDate != null && { gte: filters.startDate }),
          ...(filters.endDate != null && { lte: filters.endDate }),
        };
      }
    }

    const column = filters?.sortBy && SORTABLE_COLUMNS.has(filters.sortBy) ? filters.sortBy : 'createdAt';
    const direction: Prisma.SortOrder = filters?.sortOrder === 'asc' ? 'asc' : 'desc';
    const orderBy: Prisma.SmmPostOrderByWithRelationInput[] = [{ [column]: direction }, { id: 'desc' }];

    const showAll = filters?.showAllRecords === true;
    const skip = showAll ? undefined : (page - 1) * limit;
    const take = showAll ? undefined : limit;

    const [data, total] = await Promise.all([
      prisma.smmPost.findMany({
        where,
        include: postInclude,
        orderBy,
        ...(skip !== undefined && { skip }),
        ...(take !== undefined && { take }),
      }),
      prisma.smmPost.count({ where }),
    ]);

    return { totalRecord: total, data: data.map(toDto) };
  }

  async findById(id: string, tx: Prisma.TransactionClient = prisma): Promise<SmmPostDto | null> {
    const row = await tx.smmPost.findUnique({ where: { id }, include: postInclude });
    return row ? toDto(row) : null;
  }

  async getRow(id: string, tx: Prisma.TransactionClient = prisma): Promise<SmmPostRow | null> {
    return tx.smmPost.findUnique({ where: { id }, include: postInclude });
  }

  async create(data: {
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
  }): Promise<string> {
    const created = await prisma.smmPost.create({
      data: {
        title: data.title,
        caption: data.caption,
        hashtags: data.hashtags,
        linkUrl: data.linkUrl,
        images: data.images,
        status: data.status,
        scheduledAt: data.scheduledAt,
        timezone: data.timezone,
        createdById: data.createdById,
        ...(data.source !== undefined && { source: data.source }),
        ...(data.idempotencyKey !== undefined && { idempotencyKey: data.idempotencyKey }),
        ...(data.contentItemId !== undefined && { contentItemId: data.contentItemId }),
        ...(data.ruleId !== undefined && { ruleId: data.ruleId }),
        targets: { create: data.pageIds.map((pageId) => ({ pageId })) },
      },
      select: { id: true },
    });
    return created.id;
  }

  async findIdByIdempotencyKey(key: string): Promise<string | null> {
    const row = await prisma.smmPost.findUnique({ where: { idempotencyKey: key }, select: { id: true } });
    return row?.id ?? null;
  }

  async stats(): Promise<SmmPostStats> {
    const [grouped, publishedLast7Days, upcoming, recentFailures] = await Promise.all([
      prisma.smmPost.groupBy({ by: ['status'], _count: { _all: true } }),
      prisma.smmPost.count({ where: { status: SmmPostStatus.PUBLISHED, publishedAt: { gte: new Date(Date.now() - 7 * 86_400_000) } } }),
      prisma.smmPost.findMany({
        where: { status: SmmPostStatus.SCHEDULED, scheduledAt: { gte: new Date() } },
        select: { id: true, title: true, status: true, scheduledAt: true },
        orderBy: { scheduledAt: 'asc' },
        take: 5,
      }),
      prisma.smmPost.findMany({
        where: { status: { in: [SmmPostStatus.FAILED, SmmPostStatus.PARTIALLY_PUBLISHED] } },
        select: { id: true, title: true, status: true, lastError: true, lastAttemptAt: true },
        orderBy: { updatedAt: 'desc' },
        take: 5,
      }),
    ]);

    const byStatus = Object.fromEntries(Object.values(SmmPostStatus).map((status) => [status, 0])) as Record<SmmPostStatus, number>;
    for (const group of grouped) byStatus[group.status] = group._count._all;

    return { byStatus, publishedLast7Days, upcoming, recentFailures };
  }

  async update(id: string, data: Prisma.SmmPostUpdateInput, options?: { pageIds?: string[] | undefined; tx?: Prisma.TransactionClient }): Promise<void> {
    const run = async (tx: Prisma.TransactionClient) => {
      await tx.smmPost.update({ where: { id }, data });

      // Retargeting: add missing targets, drop the ones (never published) that
      // were deselected. A published target is history and is kept.
      if (options?.pageIds) {
        const wanted = new Set(options.pageIds);
        const existing = await tx.smmPostTarget.findMany({ where: { postId: id }, select: { id: true, pageId: true, status: true } });
        const existingPageIds = new Set(existing.map((target) => target.pageId));

        const removable = existing.filter((target) => !wanted.has(target.pageId) && target.status !== SmmTargetStatus.PUBLISHED);
        if (removable.length > 0) {
          await tx.smmPostTarget.deleteMany({ where: { id: { in: removable.map((target) => target.id) } } });
        }

        const toAdd = options.pageIds.filter((pageId) => !existingPageIds.has(pageId));
        if (toAdd.length > 0) {
          await tx.smmPostTarget.createMany({ data: toAdd.map((pageId) => ({ postId: id, pageId })) });
        }
      }
    };

    if (options?.tx) return run(options.tx);
    return prisma.$transaction(run);
  }

  async updateTarget(targetId: string, data: Prisma.SmmPostTargetUpdateInput, tx: Prisma.TransactionClient = prisma): Promise<void> {
    await tx.smmPostTarget.update({ where: { id: targetId }, data });
  }

  async resetTargets(postId: string, targetIds?: string[]): Promise<number> {
    const result = await prisma.smmPostTarget.updateMany({
      where: {
        postId,
        status: { in: [SmmTargetStatus.FAILED, SmmTargetStatus.CANCELLED, SmmTargetStatus.SKIPPED] },
        ...(targetIds !== undefined && targetIds.length > 0 && { id: { in: targetIds } }),
      },
      data: { status: SmmTargetStatus.PENDING, lastError: null, lastErrorCode: null, lastErrorSubcode: null, fbTraceId: null },
    });
    return result.count;
  }

  async cancelPendingTargets(postId: string): Promise<void> {
    await prisma.smmPostTarget.updateMany({
      where: { postId, status: { in: [SmmTargetStatus.PENDING, SmmTargetStatus.FAILED] } },
      data: { status: SmmTargetStatus.CANCELLED },
    });
  }

  async findDueScheduled(horizonMs: number, take: number): Promise<{ id: string; scheduledAt: Date | null }[]> {
    return prisma.smmPost.findMany({
      where: { status: SmmPostStatus.SCHEDULED, scheduledAt: { lte: new Date(Date.now() + horizonMs) } },
      select: { id: true, scheduledAt: true },
      orderBy: { scheduledAt: 'asc' },
      take,
    });
  }

  async findInterrupted(staleMs: number, take: number): Promise<{ id: string }[]> {
    return prisma.smmPost.findMany({
      where: { status: SmmPostStatus.PROCESSING, updatedAt: { lt: new Date(Date.now() - staleMs) } },
      select: { id: true },
      take,
    });
  }

  async targetStatuses(postId: string, tx: Prisma.TransactionClient = prisma): Promise<SmmTargetStatus[]> {
    const rows = await tx.smmPostTarget.findMany({ where: { postId }, select: { status: true } });
    return rows.map((row) => row.status);
  }
}
