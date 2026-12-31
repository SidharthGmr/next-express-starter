// Request bodies for the SMM endpoints. `pageIds` are internal SocialPage ids,
// never Meta's own Page ids - the API resolves credentials from its own rows.

export interface CreateSmmPostModel {
  title: string;
  caption: string;
  hashtags?: string[];
  linkUrl?: string | null;
  /** Public image URLs (Cloudinary). Meta fetches the bytes itself. Max 10. */
  images?: string[];
  /** Target SocialPage ids. */
  pageIds: string[];
  /** ISO datetime. Present = save as SCHEDULED; absent = save as DRAFT (or publish now via the action endpoint). */
  scheduledAt?: string | null;
  timezone?: string;
}

export type UpdateSmmPostModel = Partial<CreateSmmPostModel>;

export interface ScheduleSmmPostModel {
  scheduledAt: string;
  timezone?: string;
}

export interface RetrySmmPostModel {
  /** Limit the retry to these target ids; omitted = every failed target. */
  targetIds?: string[];
}

export interface UpdateSocialPageActiveModel {
  isActive: boolean;
}

export interface CreateAutoPostRuleModel {
  name: string;
  description?: string | null;
  enabled?: boolean;
  priority?: number;
  contentTypes?: ('BLOG' | 'RESOURCE')[];
  categories?: string[];
  keywordInclude?: string[];
  keywordExclude?: string[];
  matchMode?: 'ANY' | 'ALL';
  captionTemplate?: string;
  hashtags?: string[];
  includeLink?: boolean;
  useFeaturedImage?: boolean;
  scheduleStrategy?: 'IMMEDIATE' | 'DELAY' | 'FIXED_TIME';
  delayMinutes?: number | null;
  fixedTimeOfDay?: string | null;
  timezone?: string;
  requireApproval?: boolean;
  pageIds: string[];
}

export type UpdateAutoPostRuleModel = Partial<CreateAutoPostRuleModel>;

export interface IngestContentModel {
  type?: 'BLOG' | 'RESOURCE';
  url: string;
  title?: string;
  summary?: string;
  imageUrl?: string;
  author?: string;
  categories?: string[];
  tags?: string[];
  publishedAt?: string;
  externalId?: string;
  /** When true (default), missing fields are filled by fetching the page. */
  enrich?: boolean;
}
