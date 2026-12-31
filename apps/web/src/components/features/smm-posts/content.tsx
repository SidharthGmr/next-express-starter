'use client';
import ListPageHeader from '@/components/common/list-page-header';
import ListPagination from '@/components/common/list-pagination';
import ListToolbar, { StatusOption } from '@/components/common/list-toolbar';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from '@/components/ui/use-toast';
import config from '@/config';
import { container } from '@/config/ioc';
import { TYPES } from '@/config/types';
import { useIngestSmmContent, useReprocessSmmContent, useSmmContent } from '@/hooks/service-hooks/useSmmService';
import { cn } from '@/lib/utils';
import IUnitOfService from '@/services/interfaces/IUnitOfService';
import { ContentFilterParams, ContentItemDto, ContentStatus, ContentStatusEnum } from '@pms/types';
import { ExternalLink, FileText, Globe, Loader2, Plus, RefreshCcw } from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { ContentStatusBadge, SmmPostStatusBadge } from './status-badge';

type StatusFilter = ContentStatus | null;

const STATUS_OPTIONS: StatusOption<StatusFilter>[] = [
  { label: 'All', value: null },
  { label: 'Pending', value: ContentStatusEnum.PENDING, dot: 'bg-blue-500' },
  { label: 'Processed', value: ContentStatusEnum.PROCESSED, dot: 'bg-emerald-500' },
  { label: 'Skipped', value: ContentStatusEnum.SKIPPED, dot: 'bg-zinc-400' },
  { label: 'Failed', value: ContentStatusEnum.FAILED, dot: 'bg-red-500' },
];

function formatDateTime(value: Date | string | null | undefined): string {
  if (!value) return '—';
  const date = new Date(value);
  return isNaN(date.getTime()) ? '—' : date.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
}

export default function SmmContent() {
  const unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService);

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<StatusFilter>(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(config.recordPerPage);
  const [ingestOpen, setIngestOpen] = useState(false);
  const [ingestUrl, setIngestUrl] = useState('');
  const [ingestType, setIngestType] = useState<'BLOG' | 'RESOURCE'>('BLOG');

  const params = useMemo<ContentFilterParams>(
    () => ({ search: search || undefined, status: status ?? undefined, page, recordPerPage: pageSize }),
    [search, status, page, pageSize]
  );

  const listQuery = useSmmContent(params, { refetchInterval: 10000 });
  const result = listQuery.data?.data?.data;
  const items: ContentItemDto[] = useMemo(() => result?.data ?? [], [result]);
  const total = result?.totalRecord ?? 0;

  const ingestMutation = useIngestSmmContent();
  const reprocessMutation = useReprocessSmmContent();

  const handleIngest = async () => {
    if (!/^https?:\/\/\S+$/.test(ingestUrl.trim())) {
      toast({ variant: 'destructive', title: 'Enter a valid URL (https://…)' });
      return;
    }
    const response = await ingestMutation.mutateAsync({ url: ingestUrl.trim(), type: ingestType });
    if (response && (response.status === 200 || response.status === 201)) {
      toast({ variant: 'success', title: 'Content ingested', description: 'Title, summary and image were extracted; rules will run shortly.' });
      setIngestOpen(false);
      setIngestUrl('');
    } else {
      toast({ variant: 'destructive', title: 'Error', description: <span>{unitOfService.ErrorHandlerService.getErrorMessage(response)}</span> });
    }
  };

  const handleReprocess = async (id: string) => {
    const response = await reprocessMutation.mutateAsync(id);
    if (response && response.status === 200) {
      toast({ variant: 'success', title: 'Queued for reprocessing' });
    } else {
      toast({ variant: 'destructive', title: 'Error', description: <span>{unitOfService.ErrorHandlerService.getErrorMessage(response)}</span> });
    }
  };

  const isFiltered = search !== '' || status !== null;

  return (
    <div className="space-y-4">
      <ListPageHeader
        icon={Globe}
        title="Website Content"
        description={listQuery.isPending ? 'Ingested blog posts and resources' : `${total} ${total === 1 ? 'item' : 'items'}`}
        backHref="/admin/smm-posts"
        actions={
          <Button size="sm" onClick={() => setIngestOpen(true)}>
            <Plus className="mr-1.5 h-4 w-4" /> Ingest URL
          </Button>
        }
      />

      <ListToolbar<StatusFilter>
        search={{ value: search, onChange: (value) => { setSearch(value); setPage(1); }, placeholder: 'Search title or URL' }}
        status={{ value: status, onChange: (value) => { setStatus(value); setPage(1); }, options: STATUS_OPTIONS, total: listQuery.isPending ? undefined : total, loading: listQuery.isFetching }}
        isFiltered={isFiltered}
        onReset={() => { setSearch(''); setStatus(null); setPage(1); }}
      />

      {listQuery.isPending ? (
        <Card className="py-16 text-center text-sm text-muted-foreground">Loading content…</Card>
      ) : listQuery.isError ? (
        <Card className="py-16 text-center">
          <p className="text-sm font-semibold text-destructive">Could not load content</p>
        </Card>
      ) : items.length === 0 ? (
        <Card className="flex flex-col items-center gap-3 py-16 text-center">
          <FileText className="h-8 w-8 text-muted-foreground/40" />
          <p className="max-w-md text-sm text-muted-foreground">
            {isFiltered
              ? 'No content matches these filters.'
              : 'No content yet. Ingest a URL manually, or point your website at POST /smm/content/webhook with the X-Webhook-Secret header.'}
          </p>
          {!isFiltered && (
            <Button size="sm" onClick={() => setIngestOpen(true)}>
              <Plus className="mr-1.5 h-4 w-4" /> Ingest a URL
            </Button>
          )}
        </Card>
      ) : (
        <div className={cn('space-y-3', listQuery.isFetching && 'opacity-80 transition-opacity')}>
          {items.map((item) => (
            <Card key={item.id} className="p-4">
              <div className="flex items-start gap-3">
                {item.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={item.imageUrl} alt="" className="h-16 w-16 shrink-0 rounded-md border object-cover" />
                ) : (
                  <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-md border bg-muted/40">
                    <FileText className="h-6 w-6 text-muted-foreground/50" />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-semibold">{item.title}</h3>
                    <ContentStatusBadge status={item.status} />
                    <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] text-muted-foreground">{item.type === 'BLOG' ? 'Blog' : 'Resource'}</span>
                    <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] text-muted-foreground">{item.source.toLowerCase()}</span>
                  </div>
                  {item.summary && <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{item.summary}</p>}
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                    <a href={item.url} target="_blank" rel="noopener noreferrer" className="inline-flex max-w-72 items-center gap-1 truncate text-primary hover:underline">
                      <ExternalLink className="h-3 w-3 shrink-0" />
                      <span className="truncate">{item.url}</span>
                    </a>
                    <span>Ingested {formatDateTime(item.createdAt)}</span>
                    {item.categories.length > 0 && <span>Categories: {item.categories.join(', ')}</span>}
                  </div>
                  {item.skipReason && <p className="mt-2 rounded-md bg-muted px-2.5 py-1.5 text-xs text-muted-foreground">{item.skipReason}</p>}
                  {item.posts.length > 0 && (
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <span className="text-xs text-muted-foreground">Created posts:</span>
                      {item.posts.map((post) => (
                        <Link key={post.id} href="/admin/smm-posts" className="inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs hover:bg-muted/50">
                          <span className="max-w-44 truncate">{post.title}</span>
                          <SmmPostStatusBadge status={post.status} className="px-1.5 text-[10px]" />
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  className="shrink-0"
                  onClick={() => handleReprocess(item.id)}
                  disabled={reprocessMutation.isPending || item.status === 'PENDING'}
                  title="Run the auto-post rules on this item again"
                >
                  <RefreshCcw className="mr-1.5 h-3.5 w-3.5" /> Reprocess
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {total > pageSize && (
        <Card size="sm">
          <ListPagination page={page} pageSize={pageSize} total={total} loading={listQuery.isFetching} onPageChange={setPage} onPageSizeChange={(size) => { setPageSize(size); setPage(1); }} />
        </Card>
      )}

      <Dialog open={ingestOpen} onOpenChange={(value) => !value && !ingestMutation.isPending && setIngestOpen(false)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Ingest a URL</DialogTitle>
            <DialogDescription>The page&apos;s title, summary and featured image are extracted automatically, then your rules run on it.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="ingest-url">Article URL</Label>
              <Input id="ingest-url" value={ingestUrl} onChange={(e) => setIngestUrl(e.target.value)} placeholder="https://example.com/blog/my-post" />
            </div>
            <div className="space-y-1.5">
              <Label>Content type</Label>
              <Select value={ingestType} onValueChange={(value) => setIngestType(value as 'BLOG' | 'RESOURCE')}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="BLOG">Blog post</SelectItem>
                  <SelectItem value="RESOURCE">Resource</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIngestOpen(false)} disabled={ingestMutation.isPending}>
              Cancel
            </Button>
            <Button onClick={handleIngest} disabled={ingestMutation.isPending}>
              {ingestMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Ingest
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
