import { ContentItem, Prisma } from '@prisma/client';
import { ContentFilterParams, ContentItemDto, ListResponseDto } from '@pms/types';

export interface ISmmContentRepository {
  findAll(filters?: ContentFilterParams): Promise<ListResponseDto<ContentItemDto>>;
  findById(id: string): Promise<ContentItemDto | null>;
  getRow(id: string): Promise<ContentItem | null>;
  findByUrl(url: string): Promise<ContentItem | null>;
  create(data: Prisma.ContentItemUncheckedCreateInput): Promise<ContentItem>;
  update(id: string, data: Prisma.ContentItemUncheckedUpdateInput): Promise<void>;
  count(): Promise<{ total: number; pending: number }>;
}
