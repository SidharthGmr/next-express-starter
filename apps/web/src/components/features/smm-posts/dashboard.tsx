'use client';
import ListPageHeader from '@/components/common/list-page-header';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useSmmDashboard } from '@/hooks/service-hooks/useSmmService';
import { cn } from '@/lib/utils';
import { SmmPostStatusEnum } from '@pms/types';
import { AlertTriangle, CalendarClock, CheckCircle2, FileText, Gauge, Layers, Link2, ListChecks, Plus, Share2, Workflow } from 'lucide-react';
import Link from 'next/link';
import { SmmPostStatusBadge } from './status-badge';

function formatDateTime(value: Date | string | null | undefined): string {
  if (!value) return '—';
  const date = new Date(value);
  return isNaN(date.getTime()) ? '—' : date.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
}

function StatCard({ label, value, icon: Icon, tone, href }: { label: string; value: number | string; icon: React.ElementType; tone?: 'danger' | 'primary'; href?: string }) {
  const body = (
    <Card className={cn('flex items-center gap-3 p-4 transition-colors', href && 'hover:bg-muted/50')}>
      <div className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-lg', tone === 'danger' ? 'bg-destructive/10 text-destructive' : 'bg-primary/10 text-primary')}>
        <Icon className="h-5 w-5" />
      </div>
      <div className="min-w-0">
        <p className="text-xl font-bold leading-tight">{value}</p>
        <p className="truncate text-xs text-muted-foreground">{label}</p>
      </div>
    </Card>
  );
  return href ? <Link href={href}>{body}</Link> : body;
}

export default function SmmDashboard() {
  const query = useSmmDashboard({ refetchInterval: 15000 });
  const data = query.data?.data?.data;

  return (
    <div className="space-y-4">
      <ListPageHeader
        icon={Gauge}
        title="Social Media Dashboard"
        description="Publishing activity across your connected Facebook Pages"
        actions={
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" asChild>
              <Link href="/admin/smm-posts/connections">
                <Link2 className="mr-1.5 h-4 w-4" /> Connections
              </Link>
            </Button>
            <Button size="sm" asChild>
              <Link href="/admin/smm-posts">
                <Plus className="mr-1.5 h-4 w-4" /> Compose
              </Link>
            </Button>
          </div>
        }
      />

      {query.isPending ? (
        <Card className="py-16 text-center text-sm text-muted-foreground">Loading dashboard…</Card>
      ) : query.isError || !data ? (
        <Card className="py-16 text-center">
          <p className="text-sm font-semibold text-destructive">Could not load the dashboard</p>
        </Card>
      ) : (
        <>
          {!data.configured && (
            <Card className="border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-200">
              Facebook publishing is not configured on the API yet. Set the FACEBOOK_* and SMM_* environment variables, then connect an account.
            </Card>
          )}

          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
            <StatCard label="Published (7 days)" value={data.publishedLast7Days} icon={CheckCircle2} href="/admin/smm-posts" />
            <StatCard label="Scheduled" value={data.postsByStatus[SmmPostStatusEnum.SCHEDULED]} icon={CalendarClock} href="/admin/smm-posts/calendar" />
            <StatCard label="Drafts" value={data.postsByStatus[SmmPostStatusEnum.DRAFT]} icon={FileText} href="/admin/smm-posts" />
            <StatCard
              label="Needs attention"
              value={data.postsByStatus[SmmPostStatusEnum.FAILED] + data.postsByStatus[SmmPostStatusEnum.PARTIALLY_PUBLISHED] + data.pagesNeedingReconnect}
              icon={AlertTriangle}
              tone="danger"
              href="/admin/smm-posts"
            />
            <StatCard label={`Active Pages (of ${data.pages})`} value={data.activePages} icon={Share2} href="/admin/smm-posts/connections" />
            <StatCard label="Jobs in queue" value={data.queueDue} icon={Layers} href="/admin/smm-posts/logs" />
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card className="p-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold">Upcoming posts</h3>
                <Button variant="ghost" size="sm" asChild>
                  <Link href="/admin/smm-posts/calendar">Calendar</Link>
                </Button>
              </div>
              {data.upcoming.length === 0 ? (
                <p className="py-6 text-center text-sm text-muted-foreground">Nothing scheduled.</p>
              ) : (
                <ul className="mt-2 divide-y">
                  {data.upcoming.map((post) => (
                    <li key={post.id} className="flex items-center justify-between gap-3 py-2.5">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">{post.title}</p>
                        <p className="text-xs text-muted-foreground">{formatDateTime(post.scheduledAt)}</p>
                      </div>
                      <SmmPostStatusBadge status={post.status} />
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            <Card className="p-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold">Recent failures</h3>
                <Button variant="ghost" size="sm" asChild>
                  <Link href="/admin/smm-posts/logs">Logs</Link>
                </Button>
              </div>
              {data.recentFailures.length === 0 ? (
                <p className="py-6 text-center text-sm text-muted-foreground">No failures. 🎉</p>
              ) : (
                <ul className="mt-2 divide-y">
                  {data.recentFailures.map((post) => (
                    <li key={post.id} className="py-2.5">
                      <div className="flex items-center justify-between gap-3">
                        <p className="min-w-0 truncate text-sm font-medium">{post.title}</p>
                        <SmmPostStatusBadge status={post.status} />
                      </div>
                      {post.lastError && <p className="mt-1 line-clamp-2 text-xs text-destructive">{post.lastError}</p>}
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>

          <div className="grid grid-cols-2 gap-3 md:grid-cols-2">
            <Link href="/admin/smm-posts/rules">
              <Card className="flex items-center gap-3 p-4 transition-colors hover:bg-muted/50">
                <Workflow className="h-5 w-5 text-primary" />
                <div>
                  <p className="text-sm font-semibold">
                    {data.rules.enabled} of {data.rules.total} auto-post rules enabled
                  </p>
                  <p className="text-xs text-muted-foreground">Rules turn new website content into posts automatically</p>
                </div>
              </Card>
            </Link>
            <Link href="/admin/smm-posts/content">
              <Card className="flex items-center gap-3 p-4 transition-colors hover:bg-muted/50">
                <ListChecks className="h-5 w-5 text-primary" />
                <div>
                  <p className="text-sm font-semibold">
                    {data.content.total} content items ({data.content.pending} pending)
                  </p>
                  <p className="text-xs text-muted-foreground">Blog posts and resources ingested from your website</p>
                </div>
              </Card>
            </Link>
          </div>
        </>
      )}
    </div>
  );
}
