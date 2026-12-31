import { ContentFilterParams, ContentItemDto, IngestContentModel, ListResponseDto } from '@pms/types';

export interface ISmmContentService {
  getAll(filters?: ContentFilterParams): Promise<ListResponseDto<ContentItemDto>>;
  getById(id: string): Promise<ContentItemDto>;
  /** Store (or refresh) a content item and queue it for rule processing. Idempotent on URL. */
  ingest(model: IngestContentModel, source: 'WEBHOOK' | 'MANUAL'): Promise<ContentItemDto>;
  /** Reset to PENDING and queue again. */
  reprocess(id: string): Promise<ContentItemDto>;
  /** Worker-only: match rules and create posts for one content item. */
  processContent(contentItemId: string): Promise<void>;
}
