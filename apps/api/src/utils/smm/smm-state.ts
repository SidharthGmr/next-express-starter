import { SmmPostStatus, SmmTargetStatus } from '@prisma/client';
import CustomError from '../../exceptions/custom-error';

// The single authority on status transitions. PUBLISHED is terminal.

const POST_TRANSITIONS: Record<SmmPostStatus, SmmPostStatus[]> = {
  DRAFT: ['SCHEDULED', 'PROCESSING', 'CANCELLED'],
  SCHEDULED: ['PROCESSING', 'DRAFT', 'CANCELLED'],
  PROCESSING: ['PUBLISHED', 'PARTIALLY_PUBLISHED', 'FAILED'],
  PUBLISHED: [],
  PARTIALLY_PUBLISHED: ['PROCESSING', 'SCHEDULED', 'PUBLISHED', 'CANCELLED'],
  FAILED: ['PROCESSING', 'SCHEDULED', 'DRAFT', 'CANCELLED'],
  CANCELLED: ['DRAFT'],
};

const TARGET_TRANSITIONS: Record<SmmTargetStatus, SmmTargetStatus[]> = {
  PENDING: ['PROCESSING', 'CANCELLED', 'SKIPPED'],
  PROCESSING: ['PUBLISHED', 'FAILED'],
  PUBLISHED: [],
  FAILED: ['PENDING', 'PROCESSING', 'CANCELLED'],
  CANCELLED: ['PENDING'],
  SKIPPED: ['PENDING'],
};

export const SmmPostState = {
  canTransition(from: SmmPostStatus, to: SmmPostStatus): boolean {
    return (POST_TRANSITIONS[from] ?? []).includes(to);
  },

  assertTransition(from: SmmPostStatus, to: SmmPostStatus): void {
    if (!this.canTransition(from, to)) {
      throw new CustomError(`A ${from.toLowerCase().replace(/_/g, ' ')} post cannot move to ${to.toLowerCase().replace(/_/g, ' ')}`, 409, undefined, 'ILLEGAL_TRANSITION');
    }
  },

  isTerminal(status: SmmPostStatus): boolean {
    return POST_TRANSITIONS[status].length === 0;
  },

  isEditable(status: SmmPostStatus): boolean {
    return status === 'DRAFT' || status === 'SCHEDULED' || status === 'FAILED';
  },

  isRetryable(status: SmmPostStatus): boolean {
    return status === 'FAILED' || status === 'PARTIALLY_PUBLISHED';
  },

  isInFlight(status: SmmPostStatus): boolean {
    return status === 'PROCESSING';
  },

  /** The user may have cancelled/unscheduled the post since the job was enqueued. */
  shouldHonourScheduledJob(status: SmmPostStatus): boolean {
    return status === 'SCHEDULED' || status === 'PROCESSING' || status === 'PARTIALLY_PUBLISHED' || status === 'FAILED';
  },

  /** The post's status is purely a function of its targets' outcomes. */
  deriveStatusFromTargets(targetStatuses: SmmTargetStatus[]): SmmPostStatus {
    const relevant = targetStatuses.filter((status) => status !== 'CANCELLED' && status !== 'SKIPPED');
    if (relevant.length === 0) return 'FAILED';

    const published = relevant.filter((status) => status === 'PUBLISHED').length;
    const failed = relevant.filter((status) => status === 'FAILED').length;

    if (published === relevant.length) return 'PUBLISHED';
    if (published > 0 && published + failed === relevant.length) return 'PARTIALLY_PUBLISHED';
    if (failed === relevant.length) return 'FAILED';
    return 'PROCESSING';
  },
};

export const SmmTargetState = {
  canTransition(from: SmmTargetStatus, to: SmmTargetStatus): boolean {
    return (TARGET_TRANSITIONS[from] ?? []).includes(to);
  },

  /** A target is worth a publish attempt when it has never succeeded. */
  isPublishable(status: SmmTargetStatus): boolean {
    return status === 'PENDING' || status === 'FAILED';
  },
};

/** The exact text sent to Facebook: caption, hashtags on their own line. */
export function buildSmmMessage(caption: string, hashtags: string[]): string {
  const trimmed = caption.trim();
  const tags = hashtags
    .map((tag) => tag.trim())
    .filter(Boolean)
    .map((tag) => (tag.startsWith('#') ? tag : `#${tag}`))
    .join(' ');
  if (!tags) return trimmed;
  return trimmed ? `${trimmed}\n\n${tags}` : tags;
}
