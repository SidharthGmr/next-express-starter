'use client';
import ListPageHeader from '@/components/common/list-page-header';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useGetAllSmmPosts } from '@/hooks/service-hooks/useSmmService';
import { cn } from '@/lib/utils';
import { SmmPostDto, SmmPostStatus } from '@pms/types';
import { CalendarDays, ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const STATUS_DOT: Partial<Record<SmmPostStatus, string>> = {
  DRAFT: 'bg-zinc-400',
  SCHEDULED: 'bg-blue-500',
  PROCESSING: 'bg-blue-500',
  PUBLISHED: 'bg-emerald-500',
  PARTIALLY_PUBLISHED: 'bg-amber-500',
  FAILED: 'bg-red-500',
  CANCELLED: 'bg-zinc-300',
};

function postDate(post: SmmPostDto): Date | null {
  const raw = post.publishedAt ?? post.scheduledAt;
  if (!raw) return null;
  const date = new Date(raw);
  return isNaN(date.getTime()) ? null : date;
}

export default function SmmCalendar() {
  const today = new Date();
  const [cursor, setCursor] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1));

  const monthStart = useMemo(() => new Date(cursor.getFullYear(), cursor.getMonth(), 1), [cursor]);
  const monthEnd = useMemo(() => new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0, 23, 59, 59), [cursor]);

  const query = useGetAllSmmPosts(
    { scheduledFrom: monthStart.toISOString(), scheduledTo: monthEnd.toISOString(), showAllRecords: true },
    { refetchInterval: 15000 }
  );
  const posts = useMemo(() => query.data?.data?.data?.data ?? [], [query.data]);

  const byDay = useMemo(() => {
    const map = new Map<number, SmmPostDto[]>();
    for (const post of posts) {
      const date = postDate(post);
      if (!date || date.getMonth() !== cursor.getMonth() || date.getFullYear() !== cursor.getFullYear()) continue;
      const day = date.getDate();
      map.set(day, [...(map.get(day) ?? []), post]);
    }
    return map;
  }, [posts, cursor]);

  // Monday-first grid.
  const leadingBlanks = (monthStart.getDay() + 6) % 7;
  const daysInMonth = monthEnd.getDate();
  const cells: (number | null)[] = [...Array(leadingBlanks).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => i + 1)];
  while (cells.length % 7 !== 0) cells.push(null);

  const monthLabel = cursor.toLocaleString(undefined, { month: 'long', year: 'numeric' });
  const isCurrentMonth = today.getMonth() === cursor.getMonth() && today.getFullYear() === cursor.getFullYear();

  return (
    <div className="space-y-4">
      <ListPageHeader
        icon={CalendarDays}
        title="Content Calendar"
        description="Scheduled and published posts by day"
        backHref="/admin/smm-posts"
        actions={
          <Button size="sm" asChild>
            <Link href="/admin/smm-posts">
              <Plus className="mr-1.5 h-4 w-4" /> Compose
            </Link>
          </Button>
        }
      />

      <Card className="p-4">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-sm font-semibold">{monthLabel}</h3>
          <div className="flex items-center gap-1">
            <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1))}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button variant="outline" size="sm" className="h-8" onClick={() => setCursor(new Date(today.getFullYear(), today.getMonth(), 1))} disabled={isCurrentMonth}>
              Today
            </Button>
            <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1))}>
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-7 gap-px overflow-hidden rounded-lg border bg-border">
          {WEEKDAYS.map((day) => (
            <div key={day} className="bg-muted/60 px-2 py-1.5 text-center text-xs font-medium text-muted-foreground">
              {day}
            </div>
          ))}
          {cells.map((day, index) => {
            const isToday = isCurrentMonth && day === today.getDate();
            const dayPosts = day ? (byDay.get(day) ?? []) : [];
            return (
              <div key={index} className={cn('min-h-24 bg-background p-1.5', day === null && 'bg-muted/30')}>
                {day !== null && (
                  <>
                    <span
                      className={cn(
                        'inline-flex h-6 w-6 items-center justify-center rounded-full text-xs',
                        isToday ? 'bg-primary font-semibold text-primary-foreground' : 'text-muted-foreground'
                      )}
                    >
                      {day}
                    </span>
                    <div className="mt-1 space-y-1">
                      {dayPosts.slice(0, 3).map((post) => {
                        const date = postDate(post);
                        const time = date ? date.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' }) : '';
                        return (
                          <div
                            key={post.id}
                            className="flex items-center gap-1 rounded bg-muted/60 px-1.5 py-0.5"
                            title={`${post.title} — ${post.status.toLowerCase().replace(/_/g, ' ')}${time ? ` at ${time}` : ''}`}
                          >
                            <span className={cn('h-1.5 w-1.5 shrink-0 rounded-full', STATUS_DOT[post.status] ?? 'bg-zinc-400')} />
                            <span className="truncate text-[11px] leading-4">{post.title}</span>
                          </div>
                        );
                      })}
                      {dayPosts.length > 3 && <p className="px-1 text-[10px] text-muted-foreground">+{dayPosts.length - 3} more</p>}
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
          {(['SCHEDULED', 'PUBLISHED', 'PARTIALLY_PUBLISHED', 'FAILED', 'DRAFT'] as SmmPostStatus[]).map((status) => (
            <span key={status} className="inline-flex items-center gap-1.5">
              <span className={cn('h-2 w-2 rounded-full', STATUS_DOT[status])} />
              {status.charAt(0) + status.slice(1).toLowerCase().replace(/_/g, ' ')}
            </span>
          ))}
        </div>
      </Card>
    </div>
  );
}
