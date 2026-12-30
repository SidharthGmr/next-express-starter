'use client';
import { useMemo } from 'react';
import { ColumnDef } from '@tanstack/react-table';
import RecordTimestamps from '@/components/common/record-timestamps';
import StatusBadge from '@/components/common/status-badge';
import ActionTooltip from '@/components/common/tooltip-action-button';

import { cn } from '@/lib/utils';
import { MasterEntryDto, StatusValues } from '@pms/types';

const HEADER = 'text-[11px] font-semibold uppercase tracking-wider text-muted-foreground';

// Table layout for the entry list. Sorting is driven by the page's Sort control, not the headers.
export const useMasterEntryColumns = (editRecord: (id: number) => void, deleteRecord: (id: number) => void) =>
  useMemo<ColumnDef<MasterEntryDto>[]>(
    () => [
      {
        id: 'name',
        accessorKey: 'name',
        enableSorting: false,
        header: () => <span className={HEADER}>Entry</span>,
        cell: ({ row }) => {
          const entry = row.original;
          const scope = entry.category?.name;
          const trashed = entry.status === StatusValues.Trash;
          return (
            <div className="flex items-center gap-3">
              <span
                className={cn(
                  'flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 font-mono text-[11px] font-bold uppercase tracking-wide text-primary',
                  trashed && 'grayscale'
                )}
              >
                {entry.slug.slice(0, 3)}
              </span>
              <div className="min-w-0">
                <button
                  type="button"
                  onClick={() => editRecord(+entry.id)}
                  className="block max-w-[260px] truncate text-left text-sm font-semibold hover:underline"
                  title={entry.name}
                >
                  {entry.name}
                </button>
                <p className="truncate text-[11px] text-muted-foreground" title={scope || undefined}>
                  {scope ? `Scoped to ${scope}` : 'Global'}
                </p>
              </div>
            </div>
          );
        },
        meta: { sortingKey: 'name', thClassName: 'pl-4', tdClassName: 'pl-4' },
      },
      {
        id: 'slug',
        accessorKey: 'slug',
        enableSorting: false,
        header: () => <span className={HEADER}>Slug</span>,
        cell: ({ row }) => (
          <span className="inline-flex items-center gap-2">
            <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs font-medium lowercase">{row.original.slug}</code>
          </span>
        ),
        meta: { sortingKey: 'slug' },
      },
      {
        id: 'status',
        accessorKey: 'status',
        enableSorting: false,
        header: () => <span className={HEADER}>Status</span>,
        cell: ({ row }) => {
          return <StatusBadge status={row.original.status} />;
        },
        meta: { sortingKey: 'status' },
      },
      {
        id: 'displayOrder',
        accessorKey: 'displayOrder',
        enableSorting: false,
        header: () => <span className={HEADER}>Order</span>,
        cell: ({ row }) => (
          <span className="inline-flex min-w-7 justify-center rounded-md bg-muted px-1.5 py-0.5 text-xs font-medium tabular-nums">
            {row.original.displayOrder ?? '—'}
          </span>
        ),
        meta: { sortingKey: 'displayOrder', thClassName: 'text-center', tdClassName: 'text-center' },
      },
      {
        id: 'createdAt',
        accessorKey: 'createdAt',
        enableSorting: false,
        header: () => <span className={HEADER}>Added / Updated</span>,
        cell: ({ row }) => <RecordTimestamps createdAt={row.original.createdAt} updatedAt={row.original.updatedAt} />,
        meta: { sortingKey: 'createdAt', thClassName: 'hidden md:table-cell', tdClassName: 'hidden md:table-cell' },
      },
      {
        id: 'actions',
        enableSorting: false,
        header: () => <span className="sr-only">Actions</span>,
        cell: ({ row }) => (
          <div className="flex items-center justify-end gap-1">
            <ActionTooltip variant="edit" tooltip="Edit" ariaLabel={`Edit ${row.original.name}`} onClick={() => editRecord(+row.original.id)} />
            <ActionTooltip variant="delete" tooltip="Delete" ariaLabel={`Delete ${row.original.name}`} onClick={() => deleteRecord(+row.original.id)} />
          </div>
        ),
        meta: { thClassName: 'w-24 pr-4', tdClassName: 'pr-4' },
      },
    ],
    [editRecord, deleteRecord]
  );
