'use client';
import { cn } from '@/lib/utils';
import {
  CONTENT_STATUS_META,
  ContentStatus,
  SMM_JOB_STATUS_META,
  SMM_POST_STATUS_META,
  SMM_TARGET_STATUS_META,
  SmmJobStatus,
  SmmPostStatus,
  SmmStatusTone,
  SmmTargetStatus,
} from '@pms/types';
import { Loader2 } from 'lucide-react';

export const TONE_CLASSES: Record<SmmStatusTone, string> = {
  neutral: 'bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300',
  info: 'bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300',
  success: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300',
  warning: 'bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300',
  danger: 'bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300',
};

export function SmmPostStatusBadge({ status, className }: { status: SmmPostStatus; className?: string }) {
  const meta = SMM_POST_STATUS_META[status];
  return (
    <span
      title={meta.description}
      className={cn('inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium', TONE_CLASSES[meta.tone], className)}
    >
      {status === 'PROCESSING' && <Loader2 className="h-3 w-3 animate-spin" />}
      {meta.label}
    </span>
  );
}

export function SmmTargetStatusBadge({ status, className }: { status: SmmTargetStatus; className?: string }) {
  const meta = SMM_TARGET_STATUS_META[status];
  return (
    <span className={cn('inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium', TONE_CLASSES[meta.tone], className)}>
      {status === 'PROCESSING' && <Loader2 className="h-3 w-3 animate-spin" />}
      {meta.label}
    </span>
  );
}

export function ContentStatusBadge({ status, className }: { status: ContentStatus; className?: string }) {
  const meta = CONTENT_STATUS_META[status];
  return (
    <span className={cn('inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium', TONE_CLASSES[meta.tone], className)}>{meta.label}</span>
  );
}

export function SmmJobStatusBadge({ status, className }: { status: SmmJobStatus; className?: string }) {
  const meta = SMM_JOB_STATUS_META[status];
  return (
    <span className={cn('inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium', TONE_CLASSES[meta.tone], className)}>
      {status === 'ACTIVE' && <Loader2 className="h-3 w-3 animate-spin" />}
      {meta.label}
    </span>
  );
}
