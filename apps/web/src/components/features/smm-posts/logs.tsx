'use client';
import ListPageHeader from '@/components/common/list-page-header';
import ListPagination from '@/components/common/list-pagination';
import ListToolbar, { StatusOption } from '@/components/common/list-toolbar';
import { Card } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import config from '@/config';
import { useSmmJobs } from '@/hooks/service-hooks/useSmmService';
import { cn } from '@/lib/utils';
import { SmmJobDto, SmmJobFilterParams, SmmJobStatus, SmmJobStatusEnum } from '@pms/types';
import { ListChecks } from 'lucide-react';
import { useMemo, useState } from 'react';
import { SmmJobStatusBadge } from './status-badge';

type StatusFilter = SmmJobStatus | null;

const STATUS_OPTIONS: StatusOption<StatusFilter>[] = [
  { label: 'All', value: null },
  { label: 'Queued', value: SmmJobStatusEnum.PENDING, dot: 'bg-blue-500' },
  { label: 'Running', value: SmmJobStatusEnum.ACTIVE, dot: 'bg-blue-500' },
  { label: 'Completed', value: SmmJobStatusEnum.COMPLETED, dot: 'bg-emerald-500' },
  { label: 'Failed', value: SmmJobStatusEnum.FAILED, dot: 'bg-red-500' },
  { label: 'Dead', value: SmmJobStatusEnum.DEAD, dot: 'bg-red-500' },
];

const JOB_TYPE_LABELS: Record<string, string> = {
  'smm.publish': 'Publish post',
  'smm.content.process': 'Process content',
};

function formatDateTime(value: Date | string | null | undefined): string {
  if (!value) return '—';
  const date = new Date(value);
  return isNaN(date.getTime()) ? '—' : date.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
}

export default function SmmLogs() {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<StatusFilter>(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(config.recordPerPage);

  const params = useMemo<SmmJobFilterParams>(
    () => ({ search: search || undefined, status: status ?? undefined, page, recordPerPage: pageSize }),
    [search, status, page, pageSize]
  );

  const listQuery = useSmmJobs(params, { refetchInterval: 10000 });
  const result = listQuery.data?.data?.data;
  const jobs: SmmJobDto[] = useMemo(() => result?.data ?? [], [result]);
  const total = result?.totalRecord ?? 0;

  const isFiltered = search !== '' || status !== null;

  return (
    <div className="space-y-4">
      <ListPageHeader
        icon={ListChecks}
        title="Activity Logs"
        description={listQuery.isPending ? 'Background publishing jobs' : `${total} ${total === 1 ? 'job' : 'jobs'}`}
        backHref="/admin/smm-posts"
      />

      <ListToolbar<StatusFilter>
        search={{ value: search, onChange: (value) => { setSearch(value); setPage(1); }, placeholder: 'Search error text' }}
        status={{ value: status, onChange: (value) => { setStatus(value); setPage(1); }, options: STATUS_OPTIONS, total: listQuery.isPending ? undefined : total, loading: listQuery.isFetching }}
        isFiltered={isFiltered}
        onReset={() => { setSearch(''); setStatus(null); setPage(1); }}
      />

      {listQuery.isPending ? (
        <Card className="py-16 text-center text-sm text-muted-foreground">Loading jobs…</Card>
      ) : listQuery.isError ? (
        <Card className="py-16 text-center">
          <p className="text-sm font-semibold text-destructive">Could not load jobs</p>
        </Card>
      ) : jobs.length === 0 ? (
        <Card className="flex flex-col items-center gap-3 py-16 text-center">
          <ListChecks className="h-8 w-8 text-muted-foreground/40" />
          <p className="text-sm text-muted-foreground">{isFiltered ? 'No jobs match these filters.' : 'No background jobs yet.'}</p>
        </Card>
      ) : (
        <Card className={cn('overflow-hidden', listQuery.isFetching && 'opacity-80 transition-opacity')}>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Job</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="hidden md:table-cell">Attempts</TableHead>
                <TableHead className="hidden lg:table-cell">Run at</TableHead>
                <TableHead className="hidden lg:table-cell">Updated</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {jobs.map((job) => (
                <TableRow key={job.id}>
                  <TableCell>
                    <p className="text-sm font-medium">{JOB_TYPE_LABELS[job.type] ?? job.type}</p>
                    {job.postTitle && <p className="max-w-72 truncate text-xs text-muted-foreground">{job.postTitle}</p>}
                    {job.lastError && <p className="mt-0.5 max-w-96 truncate text-xs text-destructive" title={job.lastError}>{job.lastError}</p>}
                  </TableCell>
                  <TableCell>
                    <SmmJobStatusBadge status={job.status} />
                  </TableCell>
                  <TableCell className="hidden text-sm text-muted-foreground md:table-cell">
                    {job.attempts}/{job.maxAttempts}
                  </TableCell>
                  <TableCell className="hidden text-sm text-muted-foreground lg:table-cell">{formatDateTime(job.runAt)}</TableCell>
                  <TableCell className="hidden text-sm text-muted-foreground lg:table-cell">{formatDateTime(job.updatedAt)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}

      {total > pageSize && (
        <Card size="sm">
          <ListPagination page={page} pageSize={pageSize} total={total} loading={listQuery.isFetching} onPageChange={setPage} onPageSizeChange={(size) => { setPageSize(size); setPage(1); }} />
        </Card>
      )}
    </div>
  );
}
