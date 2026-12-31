// SMM (social media marketing) enums. Each is a string-union type (what DTO
// fields are typed as, so Prisma enum values assign straight into them) plus a
// matching runtime enum (what components compare against).

export type SocialProvider = 'FACEBOOK';

export enum SocialProviderEnum {
  FACEBOOK = 'FACEBOOK',
}

export type ConnectionStatus = 'CONNECTED' | 'TOKEN_EXPIRED' | 'REVOKED' | 'DISCONNECTED' | 'ERROR';

export enum ConnectionStatusEnum {
  CONNECTED = 'CONNECTED',
  TOKEN_EXPIRED = 'TOKEN_EXPIRED',
  REVOKED = 'REVOKED',
  DISCONNECTED = 'DISCONNECTED',
  ERROR = 'ERROR',
}

export type SmmPostStatus = 'DRAFT' | 'SCHEDULED' | 'PROCESSING' | 'PUBLISHED' | 'PARTIALLY_PUBLISHED' | 'FAILED' | 'CANCELLED';

export enum SmmPostStatusEnum {
  DRAFT = 'DRAFT',
  SCHEDULED = 'SCHEDULED',
  PROCESSING = 'PROCESSING',
  PUBLISHED = 'PUBLISHED',
  PARTIALLY_PUBLISHED = 'PARTIALLY_PUBLISHED',
  FAILED = 'FAILED',
  CANCELLED = 'CANCELLED',
}

export type SmmTargetStatus = 'PENDING' | 'PROCESSING' | 'PUBLISHED' | 'FAILED' | 'CANCELLED' | 'SKIPPED';

export enum SmmTargetStatusEnum {
  PENDING = 'PENDING',
  PROCESSING = 'PROCESSING',
  PUBLISHED = 'PUBLISHED',
  FAILED = 'FAILED',
  CANCELLED = 'CANCELLED',
  SKIPPED = 'SKIPPED',
}

export type SmmStatusTone = 'neutral' | 'info' | 'success' | 'warning' | 'danger';

/** Human labels and badge tones shared by the API and the admin UI. */
export const SMM_POST_STATUS_META: Readonly<Record<SmmPostStatus, { label: string; tone: SmmStatusTone; description: string }>> = Object.freeze({
  DRAFT: { label: 'Draft', tone: 'neutral', description: 'Saved but not scheduled or published' },
  SCHEDULED: { label: 'Scheduled', tone: 'info', description: 'Queued to publish at a future time' },
  PROCESSING: { label: 'Publishing', tone: 'info', description: 'Currently being sent to Facebook' },
  PUBLISHED: { label: 'Published', tone: 'success', description: 'Live on every selected Page' },
  PARTIALLY_PUBLISHED: { label: 'Partially published', tone: 'warning', description: 'Published to some Pages; others failed' },
  FAILED: { label: 'Failed', tone: 'danger', description: 'Could not be published to any Page' },
  CANCELLED: { label: 'Cancelled', tone: 'neutral', description: 'Cancelled before publishing' },
});

export const SMM_TARGET_STATUS_META: Readonly<Record<SmmTargetStatus, { label: string; tone: SmmStatusTone }>> = Object.freeze({
  PENDING: { label: 'Pending', tone: 'neutral' },
  PROCESSING: { label: 'Publishing', tone: 'info' },
  PUBLISHED: { label: 'Published', tone: 'success' },
  FAILED: { label: 'Failed', tone: 'danger' },
  CANCELLED: { label: 'Cancelled', tone: 'neutral' },
  SKIPPED: { label: 'Skipped', tone: 'neutral' },
});

export const CONNECTION_STATUS_META: Readonly<Record<ConnectionStatus, { label: string; tone: SmmStatusTone }>> = Object.freeze({
  CONNECTED: { label: 'Connected', tone: 'success' },
  TOKEN_EXPIRED: { label: 'Needs reconnection', tone: 'danger' },
  REVOKED: { label: 'Revoked', tone: 'neutral' },
  DISCONNECTED: { label: 'Disconnected', tone: 'neutral' },
  ERROR: { label: 'Error', tone: 'danger' },
});

export type SmmPostSource = 'MANUAL' | 'AUTO_RULE';

export enum SmmPostSourceEnum {
  MANUAL = 'MANUAL',
  AUTO_RULE = 'AUTO_RULE',
}

export type ContentType = 'BLOG' | 'RESOURCE';

export enum ContentTypeEnum {
  BLOG = 'BLOG',
  RESOURCE = 'RESOURCE',
}

export type ContentSource = 'WEBHOOK' | 'MANUAL';

export enum ContentSourceEnum {
  WEBHOOK = 'WEBHOOK',
  MANUAL = 'MANUAL',
}

export type ContentStatus = 'PENDING' | 'PROCESSED' | 'SKIPPED' | 'FAILED';

export enum ContentStatusEnum {
  PENDING = 'PENDING',
  PROCESSED = 'PROCESSED',
  SKIPPED = 'SKIPPED',
  FAILED = 'FAILED',
}

export type RuleMatchMode = 'ANY' | 'ALL';

export enum RuleMatchModeEnum {
  ANY = 'ANY',
  ALL = 'ALL',
}

export type ScheduleStrategy = 'IMMEDIATE' | 'DELAY' | 'FIXED_TIME';

export enum ScheduleStrategyEnum {
  IMMEDIATE = 'IMMEDIATE',
  DELAY = 'DELAY',
  FIXED_TIME = 'FIXED_TIME',
}

export type SmmJobStatus = 'PENDING' | 'ACTIVE' | 'COMPLETED' | 'FAILED' | 'DEAD' | 'CANCELLED';

export enum SmmJobStatusEnum {
  PENDING = 'PENDING',
  ACTIVE = 'ACTIVE',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED',
  DEAD = 'DEAD',
  CANCELLED = 'CANCELLED',
}

export const CONTENT_STATUS_META: Readonly<Record<ContentStatus, { label: string; tone: SmmStatusTone }>> = Object.freeze({
  PENDING: { label: 'Pending', tone: 'info' },
  PROCESSED: { label: 'Processed', tone: 'success' },
  SKIPPED: { label: 'Skipped', tone: 'neutral' },
  FAILED: { label: 'Failed', tone: 'danger' },
});

export const SMM_JOB_STATUS_META: Readonly<Record<SmmJobStatus, { label: string; tone: SmmStatusTone }>> = Object.freeze({
  PENDING: { label: 'Queued', tone: 'info' },
  ACTIVE: { label: 'Running', tone: 'info' },
  COMPLETED: { label: 'Completed', tone: 'success' },
  FAILED: { label: 'Failed', tone: 'danger' },
  DEAD: { label: 'Dead letter', tone: 'danger' },
  CANCELLED: { label: 'Cancelled', tone: 'neutral' },
});

export const SCHEDULE_STRATEGY_META: Readonly<Record<ScheduleStrategy, { label: string; description: string }>> = Object.freeze({
  IMMEDIATE: { label: 'Immediately', description: 'Publish about a minute after the content arrives' },
  DELAY: { label: 'After a delay', description: 'Publish a fixed number of minutes after the content arrives' },
  FIXED_TIME: { label: 'At a fixed time', description: 'Publish at the next occurrence of a time of day' },
});
