'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import { useGetDashboardSummary } from '@/hooks/service-hooks/useDashboardService';
import { DashboardSummaryDto } from '@pms/types';
import { Boxes, FolderTree, Package, Tags, Users } from 'lucide-react';
import Link from 'next/link';

const TILES = [
  { key: 'productTotal', label: 'Products', icon: Package, href: '/admin/products/' },
  { key: 'categoryTotal', label: 'Categories', icon: FolderTree, href: '/admin/categories/' },
  { key: 'brandTotal', label: 'Brands', icon: Tags, href: '/admin/brand-names/' },
  { key: 'entryTotal', label: 'Master entries', icon: Boxes, href: '/admin/master-entries/' },
  { key: 'customerTotal', label: 'Customers', icon: Users, href: '/admin/users/' },
] as const satisfies readonly { key: keyof DashboardSummaryDto; label: string; icon: React.ElementType; href: string }[];

function formatDate(value: Date | string): string {
  const date = value instanceof Date ? value : new Date(value);
  return isNaN(date.getTime()) ? '' : date.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
}

/**
 * The admin landing page: catalog counts at a glance, the category distribution of the
 * catalog, and the most recent products and customers.
 */
export default function Dashboard() {
  const { data: response, isLoading } = useGetDashboardSummary();
  const data = response?.data?.data;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-5">
        {TILES.map(({ key, label, icon: Icon, href }) => (
          <Link key={label} href={href} className="group">
            <Card className="transition-colors group-hover:border-primary/40">
              <CardContent className="flex items-center gap-3 p-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Icon className="h-5 w-5" />
                </span>
                <span className="min-w-0">
                  {isLoading || !data ? (
                    <Skeleton className="mb-1 h-6 w-10" />
                  ) : (
                    <span className="block text-xl font-semibold leading-tight tabular-nums">{data[key] as number}</span>
                  )}
                  <span className="block truncate text-xs text-muted-foreground">{label}</span>
                </span>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Catalog by category</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {isLoading || !data ? (
              Array.from({ length: 4 }).map((_, index) => <Skeleton key={index} className="h-6 w-full" />)
            ) : data.productDistribution.length === 0 ? (
              <p className="text-sm text-muted-foreground">No products yet.</p>
            ) : (
              data.productDistribution.map((row) => (
                <div key={row.name} className="space-y-1">
                  <div className="flex items-center justify-between gap-2 text-sm">
                    <span className="truncate">{row.name}</span>
                    <span className="shrink-0 tabular-nums text-muted-foreground">
                      {row.count} · {row.percentage}%
                    </span>
                  </div>
                  <Progress value={row.percentage} className="h-1.5" />
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Recent products</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {isLoading || !data ? (
              Array.from({ length: 5 }).map((_, index) => <Skeleton key={index} className="h-6 w-full" />)
            ) : data.products.length === 0 ? (
              <p className="text-sm text-muted-foreground">No products yet.</p>
            ) : (
              data.products.map((product) => (
                <div key={product.id} className="flex items-center justify-between gap-2 text-sm">
                  <span className="truncate">{product.name}</span>
                  <span className="shrink-0 text-xs text-muted-foreground">{formatDate(product.createdAt)}</span>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">New customers</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {isLoading || !data ? (
              Array.from({ length: 5 }).map((_, index) => <Skeleton key={index} className="h-6 w-full" />)
            ) : data.customers.length === 0 ? (
              <p className="text-sm text-muted-foreground">No customers yet.</p>
            ) : (
              data.customers.map((customer) => (
                <div key={customer.id} className="flex items-center justify-between gap-2 text-sm">
                  <span className="min-w-0">
                    <span className="block truncate">{customer.name}</span>
                    <span className="block truncate text-xs text-muted-foreground">{customer.email}</span>
                  </span>
                  <span className="shrink-0 text-xs text-muted-foreground">{formatDate(customer.createdAt)}</span>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
