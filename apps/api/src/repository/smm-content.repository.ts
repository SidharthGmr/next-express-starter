import { ContentItem, ContentStatus, Prisma } from '@prisma/client';
import prisma from '../config/prisma';
import { ContentFilterParams, ContentItemDto, ListResponseDto } from '@pms/types';
import { ISmmContentRepository } from './interfaces/ismm-content.repository';

const contentInclude = {
  posts: { select: { id: true, title: true, status: true }, orderBy: { createdAt: 'desc' as const } },
};

type ContentWithPosts = Prisma.ContentItemGetPayload<{ include: typeof contentInclude }>;

function toDto(row: ContentWithPosts): ContentItemDto {
  return {
    id: row.id,
    externalId: row.externalId,
    type: row.type,
    title: row.title,
    url: row.url,
    summary: row.summary,
    imageUrl: row.imageUrl,
    author: row.author,
    categories: row.categories,
    tags: row.tags,
    publishedAt: row.publishedAt,
    source: row.source,
    status: row.status,
    skipReason: row.skipReason,
    processedAt: row.processedAt,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    posts: row.posts,
  };
}

export class SmmContentRepository implements ISmmContentRepository {
  async findAll(filters?: ContentFilterParams): Promise<ListResponseDto<ContentItemDto>> {
    const page = filters?.page ?? 1;
    const limit = filters?.recordPerPage ?? 10;
    const where: Prisma.ContentItemWhereInput = {};

    if (filters?.search) {
      where.OR = [
        { title: { contains: filters.search, mode: 'insensitive' } },
        { url: { contains: filters.search, mode: 'insensitive' } },
        { summary: { contains: filters.search, mode: 'insensitive' } },
      ];
    }
    if (filters?.status !== undefined) where.status = filters.status;
    if (filters?.type !== undefined) where.type = filters.type;

    const showAll = filters?.showAllRecords === true;
    const [data, total] = await Promise.all([
      prisma.contentItem.findMany({
        where,
        include: contentInclude,
        orderBy: { createdAt: 'desc' },
        ...(!showAll && { skip: (page - 1) * limit, take: limit }),
      }),
      prisma.contentItem.count({ where }),
    ]);

    return { totalRecord: total, data: data.map(toDto) };
  }

  async findById(id: string): Promise<ContentItemDto | null> {
    const row = await prisma.contentItem.findUnique({ where: { id }, include: contentInclude });
    return row ? toDto(row) : null;
  }

  async getRow(id: string): Promise<ContentItem | null> {
    return prisma.contentItem.findUnique({ where: { id } });
  }

  async findByUrl(url: string): Promise<ContentItem | null> {
    return prisma.contentItem.findUnique({ where: { url } });
  }

  async create(data: Prisma.ContentItemUncheckedCreateInput): Promise<ContentItem> {
    return prisma.contentItem.create({ data });
  }

  async update(id: string, data: Prisma.ContentItemUncheckedUpdateInput): Promise<void> {
    await prisma.contentItem.update({ where: { id }, data });
  }

  async count(): Promise<{ total: number; pending: number }> {
    const [total, pending] = await Promise.all([prisma.contentItem.count(), prisma.contentItem.count({ where: { status: ContentStatus.PENDING } })]);
    return { total, pending };
  }
}
