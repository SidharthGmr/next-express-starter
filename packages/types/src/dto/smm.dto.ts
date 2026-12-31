import { JsonValue } from './json.dto';
import {
  ConnectionStatus,
  ContentSource,
  ContentStatus,
  ContentType,
  RuleMatchMode,
  ScheduleStrategy,
  SmmJobStatus,
  SmmPostSource,
  SmmPostStatus,
  SmmTargetStatus,
  SocialProvider,
} from '../enum/smm.enum';

// Timestamps are `Date | string` because the API builds DTOs from Prisma Dates
// and the browser receives ISO strings. No DTO ever carries a token: the
// `accessTokenCipher` columns stay inside the API.

export interface SocialAccountDto {
  id: string;
  provider: SocialProvider;
  providerUserId: string;
  displayName: string;
  email: string | null;
  avatarUrl: string | null;
  tokenExpiresAt: Date | string | null;
  scopes: string[];
  status: ConnectionStatus;
  lastValidatedAt: Date | string | null;
  lastErrorMessage: string | null;
  connectedById: string | null;
  createdAt: Date | string;
  updatedAt: Date | string;
  pages?: SocialPageDto[];
}

export interface SocialPageDto {
  id: string;
  accountId: string;
  provider: SocialProvider;
  providerPageId: string;
  name: string;
  username: string | null;
  category: string | null;
  pictureUrl: string | null;
  tasks: string[];
  /** Derived server-side: CONNECTED + isActive + CREATE_CONTENT task. */
  canPublish: boolean;
  status: ConnectionStatus;
  isActive: boolean;
  lastValidatedAt: Date | string | null;
  lastPublishedAt: Date | string | null;
  lastErrorMessage: string | null;
  createdAt: Date | string;
  updatedAt: Date | string;
}

export interface SmmPostTargetDto {
  id: string;
  postId: string;
  pageId: string;
  status: SmmTargetStatus;
  remotePostId: string | null;
  permalinkUrl: string | null;
  publishedAt: Date | string | null;
  attempts: number;
  lastAttemptAt: Date | string | null;
  lastError: string | null;
  lastErrorCode: number | null;
  lastErrorSubcode: number | null;
  fbTraceId: string | null;
  page?: Pick<SocialPageDto, 'id' | 'name' | 'pictureUrl' | 'status' | 'isActive'>;
}

export interface SmmPostDto {
  id: string;
  title: string;
  caption: string;
  hashtags: string[];
  linkUrl: string | null;
  images: string[];
  status: SmmPostStatus;
  source: SmmPostSource;
  ruleId: string | null;
  ruleName?: string | null;
  contentItemId: string | null;
  scheduledAt: Date | string | null;
  timezone: string;
  publishedAt: Date | string | null;
  attemptCount: number;
  maxAttempts: number;
  lastError: string | null;
  lastAttemptAt: Date | string | null;
  createdById: string;
  createdByName?: string | null;
  createdAt: Date | string;
  updatedAt: Date | string;
  metadata?: JsonValue | null;
  targets: SmmPostTargetDto[];
}

/** GET /smm/facebook/status - is the integration configured and connected. */
export interface SmmStatusDto {
  configured: boolean;
  accounts: number;
  pages: number;
  activePages: number;
  pagesNeedingReconnect: number;
}

/** POST /smm/facebook/oauth/start - the dialog URL the browser must navigate to. */
export interface SmmOauthStartDto {
  authorizationUrl: string;
}

export interface AutoPostRuleDto {
  id: string;
  name: string;
  description: string | null;
  enabled: boolean;
  priority: number;
  contentTypes: ContentType[];
  categories: string[];
  keywordInclude: string[];
  keywordExclude: string[];
  matchMode: RuleMatchMode;
  captionTemplate: string;
  hashtags: string[];
  includeLink: boolean;
  useFeaturedImage: boolean;
  scheduleStrategy: ScheduleStrategy;
  delayMinutes: number | null;
  fixedTimeOfDay: string | null;
  timezone: string;
  requireApproval: boolean;
  lastTriggeredAt: Date | string | null;
  triggerCount: number;
  createdById: string | null;
  createdAt: Date | string;
  updatedAt: Date | string;
  /** Target SocialPage ids plus display info. */
  targets: Pick<SocialPageDto, 'id' | 'name' | 'pictureUrl' | 'status' | 'isActive'>[];
}

export interface ContentItemPostSummaryDto {
  id: string;
  title: string;
  status: SmmPostStatus;
}

export interface ContentItemDto {
  id: string;
  externalId: string | null;
  type: ContentType;
  title: string;
  url: string;
  summary: string | null;
  imageUrl: string | null;
  author: string | null;
  categories: string[];
  tags: string[];
  publishedAt: Date | string;
  source: ContentSource;
  status: ContentStatus;
  skipReason: string | null;
  processedAt: Date | string | null;
  createdAt: Date | string;
  updatedAt: Date | string;
  posts: ContentItemPostSummaryDto[];
}

export interface SmmJobDto {
  id: string;
  type: string;
  status: SmmJobStatus;
  priority: number;
  runAt: Date | string;
  attempts: number;
  maxAttempts: number;
  startedAt: Date | string | null;
  completedAt: Date | string | null;
  lastError: string | null;
  dedupeKey: string | null;
  createdAt: Date | string;
  updatedAt: Date | string;
  /** Resolved from the payload when it references a post. */
  postId?: string | null;
  postTitle?: string | null;
}

export interface SmmDashboardDto {
  configured: boolean;
  accounts: number;
  pages: number;
  activePages: number;
  pagesNeedingReconnect: number;
  postsByStatus: Record<SmmPostStatus, number>;
  publishedLast7Days: number;
  queueDue: number;
  upcoming: Pick<SmmPostDto, 'id' | 'title' | 'status' | 'scheduledAt'>[];
  recentFailures: Pick<SmmPostDto, 'id' | 'title' | 'status' | 'lastError' | 'lastAttemptAt'>[];
  rules: { total: number; enabled: number };
  content: { total: number; pending: number };
}
