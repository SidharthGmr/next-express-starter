'use client';
import ConfirmBox from '@/components/common/confirm-box';
import ListPageHeader from '@/components/common/list-page-header';
import ListPagination from '@/components/common/list-pagination';
import ListToolbar, { SortDirection, SortOption, StatusOption } from '@/components/common/list-toolbar';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { toast } from '@/components/ui/use-toast';
import config from '@/config';
import { container } from '@/config/ioc';
import { TYPES } from '@/config/types';
import {
  useCancelSmmPost,
  useDeleteSmmPost,
  useGetAllSmmPosts,
  usePublishSmmPostNow,
  useRetrySmmPost,
  useSmmStatus,
} from '@/hooks/service-hooks/useSmmService';
import useModalShowHide from '@/hooks/use-modal-show-hide';
import { cn } from '@/lib/utils';
import IUnitOfService from '@/services/interfaces/IUnitOfService';
import { SmmPostDto, SmmPostFilterParams, SmmPostStatus, SmmPostStatusEnum } from '@pms/types';
import { AxiosResponse } from 'axios';
import { CalendarClock, ExternalLink, Facebook, Link2, MoreVertical, PencilLine, Plus, RotateCcw, Send, Share2, Trash2, XCircle } from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import ComposerDialog from './composer-dialog';
import { SmmPostStatusBadge, SmmTargetStatusBadge } from './status-badge';

type StatusFilter = SmmPostStatus | null;

const STATUS_OPTIONS: StatusOption<StatusFilter>[] = [
  { label: 'All', value: null },
  { label: 'Drafts', value: SmmPostStatusEnum.DRAFT, dot: 'bg-zinc-400' },
  { label: 'Scheduled', value: SmmPostStatusEnum.SCHEDULED, dot: 'bg-blue-500' },
  { label: 'Published', value: SmmPostStatusEnum.PUBLISHED, dot: 'bg-emerald-500' },
  { label: 'Needs attention', value: SmmPostStatusEnum.FAILED, dot: 'bg-red-500' },
];

const SORT_OPTIONS: SortOption[] = [
  { value: 'createdAt', label: 'Created' },
  { value: 'scheduledAt', label: 'Scheduled time' },
  { value: 'publishedAt', label: 'Published time' },
  { value: 'title', label: 'Title' },
];

function formatDateTime(value: Date | string | null | undefined): string {
  if (!value) return '—';
  const date = new Date(value);
  return isNaN(date.getTime()) ? '—' : date.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
}

export default function SmmPostList() {
  const unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService);

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<StatusFilter>(null);
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortDirection, setSortDirection] = useState<SortDirection>('DESC');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(config.recordPerPage);
  const [composerOpen, setComposerOpen] = useState(false);
  const [editPost, setEditPost] = useState<SmmPostDto | null>(null);

  const params = useMemo<SmmPostFilterParams>(
    () => ({
      search: search || undefined,
      status: status ?? undefined,
      sortBy,
      sortOrder: sortDirection === 'ASC' ? 'asc' : 'desc',
      page,
      recordPerPage: pageSize,
    }),
    [search, status, sortBy, sortDirection, page, pageSize]
  );

  const statusQuery = useSmmStatus();
  const smmStatus = statusQuery.data?.data?.data;

  const listQuery = useGetAllSmmPosts(params, { refetchInterval: 5000 });
  const result = listQuery.data?.data?.data;
  const posts: SmmPostDto[] = useMemo(() => result?.data ?? [], [result]);
  const total = result?.totalRecord ?? 0;

  const publishMutation = usePublishSmmPostNow();
  const cancelMutation = useCancelSmmPost();
  const retryMutation = useRetrySmmPost();
  const deleteMutation = useDeleteSmmPost();

  const { showModal: showDeleteModal, openModal: openDeleteModal, closeModal: closeDeleteModal, uniqueId: deleteId } = useModalShowHide();
  const { showModal: showCancelModal, openModal: openCancelModal, closeModal: closeCancelModal, uniqueId: cancelId } = useModalShowHide();

  const handleAction = async (action: () => Promise<AxiosResponse>, successTitle: string) => {
    const response = await action();
    if (response && response.status === 200) {
      toast({ variant: 'success', title: successTitle });
    } else {
      const error = unitOfService.ErrorHandlerService.getErrorMessage(response);
      toast({ variant: 'destructive', title: 'Error', description: <span>{error}</span> });
    }
  };

  const isFiltered = search !== '' || status !== null;

  return (
    <div className="space-y-4">
      <ListPageHeader
        icon={Share2}
        title="Social Posts"
        description={listQuery.isPending ? 'Publish to your Facebook Pages' : `${total} ${total === 1 ? 'post' : 'posts'}`}
        actions={
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" asChild>
              <Link href="/admin/smm-posts/connections">
                <Link2 className="mr-1.5 h-4 w-4" /> Connections
              </Link>
            </Button>
            <Button size="sm" onClick={() => { setEditPost(null); setComposerOpen(true); }}>
              <Plus className="mr-1.5 h-4 w-4" /> Compose
            </Button>
          </div>
        }
      />

      {smmStatus && !smmStatus.configured && (
        <Card className="border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-200">
          Facebook publishing is not configured on the API yet. Set FACEBOOK_APP_ID, FACEBOOK_APP_SECRET, FACEBOOK_REDIRECT_URI and SMM_ENCRYPTION_KEY in
          apps/api, then connect a Facebook account under Connections.
        </Card>
      )}
      {smmStatus && smmStatus.configured && smmStatus.pagesNeedingReconnect > 0 && (
        <Card className="border-red-200 bg-red-50 p-4 text-sm text-red-900 dark:border-red-900 dark:bg-red-950 dark:text-red-200">
          {smmStatus.pagesNeedingReconnect} {smmStatus.pagesNeedingReconnect === 1 ? 'Page needs' : 'Pages need'} to be reconnected.{' '}
          <Link href="/admin/smm-posts/connections" className="font-semibold underline underline-offset-2">
            Fix connections
          </Link>
        </Card>
      )}

      <ListToolbar<StatusFilter>
        search={{ value: search, onChange: (value) => { setSearch(value); setPage(1); }, placeholder: 'Search title or caption' }}
        status={{ value: status, onChange: (value) => { setStatus(value); setPage(1); }, options: STATUS_OPTIONS, total: listQuery.isPending ? undefined : total, loading: listQuery.isFetching }}
        sort={{ value: sortBy, onChange: setSortBy, options: SORT_OPTIONS, direction: sortDirection, onDirectionChange: setSortDirection }}
        isFiltered={isFiltered}
        onReset={() => { setSearch(''); setStatus(null); setSortBy('createdAt'); setSortDirection('DESC'); setPage(1); }}
      />

      {listQuery.isError ? (
        <Card className="py-16 text-center">
          <p className="text-sm font-semibold text-destructive">Could not load posts</p>
          <p className="mt-1 text-xs text-muted-foreground">Check your connection and try again.</p>
        </Card>
      ) : listQuery.isPending ? (
        <Card className="py-16 text-center text-sm text-muted-foreground">Loading posts…</Card>
      ) : posts.length === 0 ? (
        <Card className="flex flex-col items-center gap-3 py-16 text-center">
          <Share2 className="h-8 w-8 text-muted-foreground/40" />
          <p className="text-sm text-muted-foreground">{isFiltered ? 'No posts match these filters.' : 'No posts yet. Compose your first one.'}</p>
          {!isFiltered && (
            <Button size="sm" onClick={() => { setEditPost(null); setComposerOpen(true); }}>
              <Plus className="mr-1.5 h-4 w-4" /> Compose post
            </Button>
          )}
        </Card>
      ) : (
        <div className={cn('space-y-3', listQuery.isFetching && 'opacity-80 transition-opacity')}>
          {posts.map((post) => {
            const canPublishNow = post.status === 'DRAFT' || post.status === 'SCHEDULED';
            const canEdit = post.status === 'DRAFT' || post.status === 'SCHEDULED' || post.status === 'FAILED';
            const canRetry = post.status === 'FAILED' || post.status === 'PARTIALLY_PUBLISHED';
            const canCancel = post.status === 'DRAFT' || post.status === 'SCHEDULED' || post.status === 'FAILED' || post.status === 'PARTIALLY_PUBLISHED';
            const canDelete = post.status === 'DRAFT' || post.status === 'CANCELLED';

            return (
              <Card key={post.id} className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="truncate text-sm font-semibold">{post.title}</h3>
                      <SmmPostStatusBadge status={post.status} />
                    </div>
                    {post.caption && <p className="mt-1 line-clamp-2 whitespace-pre-wrap text-sm text-muted-foreground">{post.caption}</p>}
                    {post.hashtags.length > 0 && <p className="mt-0.5 truncate text-xs text-primary">{post.hashtags.join(' ')}</p>}
                  </div>

                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0">
                        <MoreVertical className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      {canPublishNow && (
                        <DropdownMenuItem onClick={() => handleAction(() => publishMutation.mutateAsync(post.id), 'Post queued for publishing')}>
                          <Send className="mr-2 h-4 w-4" /> Publish now
                        </DropdownMenuItem>
                      )}
                      {canEdit && (
                        <DropdownMenuItem onClick={() => { setEditPost(post); setComposerOpen(true); }}>
                          <PencilLine className="mr-2 h-4 w-4" /> Edit
                        </DropdownMenuItem>
                      )}
                      {canRetry && (
                        <DropdownMenuItem onClick={() => handleAction(() => retryMutation.mutateAsync({ id: post.id }), 'Retry queued')}>
                          <RotateCcw className="mr-2 h-4 w-4" /> Retry failed Pages
                        </DropdownMenuItem>
                      )}
                      {canCancel && (
                        <DropdownMenuItem onClick={() => openCancelModal(post.id)}>
                          <XCircle className="mr-2 h-4 w-4" /> Cancel
                        </DropdownMenuItem>
                      )}
                      {canDelete && (
                        <>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem className="text-destructive focus:text-destructive" onClick={() => openDeleteModal(post.id)}>
                            <Trash2 className="mr-2 h-4 w-4" /> Delete
                          </DropdownMenuItem>
                        </>
                      )}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>

                {post.images.length > 0 && (
                  <div className="mt-3 flex gap-1.5 overflow-x-auto">
                    {post.images.map((url) => (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img key={url} src={url} alt="" className="h-14 w-14 shrink-0 rounded-md border object-cover" />
                    ))}
                  </div>
                )}

                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                  {post.scheduledAt && post.status === 'SCHEDULED' && (
                    <span className="inline-flex items-center gap-1">
                      <CalendarClock className="h-3.5 w-3.5" /> Scheduled {formatDateTime(post.scheduledAt)}
                    </span>
                  )}
                  {post.publishedAt && (
                    <span className="inline-flex items-center gap-1">
                      <Send className="h-3.5 w-3.5" /> Published {formatDateTime(post.publishedAt)}
                    </span>
                  )}
                  <span>Created {formatDateTime(post.createdAt)}</span>
                  {post.createdByName && <span>by {post.createdByName}</span>}
                </div>

                {post.targets.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2 border-t pt-3">
                    {post.targets.map((target) => (
                      <div key={target.id} className="inline-flex items-center gap-1.5 rounded-md border bg-muted/30 px-2 py-1" title={target.lastError ?? undefined}>
                        <Facebook className="h-3.5 w-3.5 text-muted-foreground" />
                        <span className="max-w-36 truncate text-xs">{target.page?.name ?? 'Page'}</span>
                        <SmmTargetStatusBadge status={target.status} />
                        {target.permalinkUrl && (
                          <a href={target.permalinkUrl} target="_blank" rel="noopener noreferrer" className="text-primary hover:opacity-80" title="View on Facebook">
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {post.lastError && (post.status === 'FAILED' || post.status === 'PARTIALLY_PUBLISHED') && (
                  <p className="mt-2 rounded-md bg-destructive/10 px-2.5 py-1.5 text-xs text-destructive">{post.lastError}</p>
                )}
              </Card>
            );
          })}
        </div>
      )}

      {total > pageSize && (
        <Card size="sm">
          <ListPagination page={page} pageSize={pageSize} total={total} loading={listQuery.isFetching} onPageChange={setPage} onPageSizeChange={(size) => { setPageSize(size); setPage(1); }} />
        </Card>
      )}

      <ComposerDialog open={composerOpen} onClose={() => { setComposerOpen(false); setEditPost(null); }} post={editPost} />

      {showDeleteModal && deleteId && (
        <ConfirmBox
          isOpen={showDeleteModal}
          onClose={() => closeDeleteModal(false)}
          onSubmit={async () => {
            await handleAction(() => deleteMutation.mutateAsync(String(deleteId)), 'Post deleted');
            closeDeleteModal(true);
          }}
          heading="Delete post"
          loading={deleteMutation.isPending}
          bodyText="Delete this post? This cannot be undone."
        />
      )}

      {showCancelModal && cancelId && (
        <ConfirmBox
          isOpen={showCancelModal}
          onClose={() => closeCancelModal(false)}
          onSubmit={async () => {
            await handleAction(() => cancelMutation.mutateAsync(String(cancelId)), 'Post cancelled');
            closeCancelModal(true);
          }}
          heading="Cancel post"
          loading={cancelMutation.isPending}
          bodyText="Cancel this post? It will not be published. You can move it back to draft later."
        />
      )}
    </div>
  );
}
