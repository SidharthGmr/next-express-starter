'use client';

import StatusBadge from '@/components/common/status-badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { container } from '@/config/ioc';
import { TYPES } from '@/config/types';

import { useGetProductById } from '@/hooks/service-hooks/useProductService';
import { cn } from '@/lib/utils';
import IUnitOfService from '@/services/interfaces/IUnitOfService';
import { AlertTriangle, ChevronLeft, ImageOff, Pencil, X } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import ProductViewSkeleton from '@/components/skelton/productView-Skeleton';
import { FiEdit } from 'react-icons/fi';
import ManageProduct from './add-edit';

const unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService);

interface ProductViewProps {
  id: number;
  onEdit?: () => void;
}
export default function ProductView({ id, onEdit }: ProductViewProps) {
  const { data, isPending, isError } = useGetProductById(id, id > 0);
  const product = data?.data?.data;

  const [activeImage, setActiveImage] = useState(0);
  const [showEditProduct, setShowEditProduct] = useState(false);

  if (isPending) return <ProductViewSkeleton />;

  if (isError || !product) {
    return (
      <Card className="py-16 text-center">
        <AlertTriangle className="mx-auto h-7 w-7 text-destructive/70" />
        <p className="mt-3 text-sm font-semibold">{isError ? 'Could not load this product' : 'Product not found'}</p>
        <p className="mt-1 text-xs text-muted-foreground">{isError ? 'Check your connection and try again.' : 'It may have been removed.'}</p>
        <Button asChild variant="outline" size="sm" className="mt-5">
          <Link href="/admin/products">Back to products</Link>
        </Button>
      </Card>
    );
  }

  const images = product.images ?? [];

  const date = (value?: Date | string | null) => (value ? unitOfService.DateTimeService.convertToLocalDate(value as Date, true) : '—');

  return (
    <>
      <div className="space-y-4">
        <Card className="!p-0 overflow-hidden">
          <div className="flex flex-col gap-3 border-b bg-muted/40 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <div className="min-w-0">
              <h1 className="truncate text-xl font-bold tracking-tight sm:text-2xl">{product.name}</h1>
              <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
                <span className="truncate">{product.category?.name ?? '—'}</span>
                {product.brandName?.name && <span className="truncate">· {product.brandName.name}</span>}
                <code className="font-mono text-xs">/{product.slug}</code>
                <StatusBadge status={product.status} />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {showEditProduct ? (
                <Button type="button" variant="outlineDestructive" onClick={() => setShowEditProduct(false)}>
                  <X className="h-4 w-4" />
                  Cancel
                </Button>
              ) : (
                <Button type="button" variant="outline" size="sm" className="h-8 gap-1.5" onClick={() => setShowEditProduct(true)}>
                  <FiEdit className="h-3.5 w-3.5" />
                  Edit product
                </Button>
              )}
            </div>
          </div>

          {showEditProduct ? (
            <ManageProduct id={product.id} onCancel={() => setShowEditProduct(false)} onSaved={() => setShowEditProduct(false)} backLabel="Close" />
          ) : (
            <>
              <div className="grid gap-6 p-4 sm:p-6 lg:grid-cols-[280px_minmax(0,1fr)]">
                <div className="space-y-2">
                  {images.length ? (
                    <>
                      <div className="flex aspect-square items-center justify-center overflow-hidden rounded-xl border bg-muted/20">
                        <img src={images[activeImage]} alt={product.name} className="h-full w-full object-cover" />
                      </div>
                      {images.length > 1 && (
                        <div className="flex gap-1.5 overflow-x-auto">
                          {images.map((image, index) => (
                            <button
                              key={image}
                              type="button"
                              onClick={() => setActiveImage(index)}
                              aria-label={`Photo ${index + 1}`}
                              className={cn('h-14 w-14 shrink-0 overflow-hidden rounded-lg border', index === activeImage && 'ring-2 ring-primary')}
                            >
                              <img src={image} alt="" className="h-full w-full object-cover" />
                            </button>
                          ))}
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="flex aspect-square flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed bg-muted/20 text-muted-foreground/60">
                      <div className="rounded-full bg-muted p-3">
                        <ImageOff className="h-6 w-6" />
                      </div>
                      <p className="text-xs font-medium">No photos yet</p>
                      {onEdit && (
                        <Button type="button" variant="outline" size="sm" className="mt-1 h-7 gap-1 text-xs" onClick={onEdit}>
                          <Pencil className="h-3 w-3" />
                          Add photos
                        </Button>
                      )}
                    </div>
                  )}
                </div>

                <div className="space-y-5">
                  <dl className="grid grid-cols-2 overflow-hidden rounded-xl border sm:grid-cols-3 [&>div]:border-b [&>div]:border-r [&>div:nth-child(3n)]:sm:border-r-0 [&>div:nth-child(2n)]:max-sm:border-r-0 [&>div:nth-last-child(-n+3)]:sm:border-b-0 [&>div:nth-last-child(-n+2)]:max-sm:border-b-0">
                    <Spec label="Category" value={product.category?.name ?? '—'} />
                    <Spec label="Brand" value={product.brandName?.name ?? '—'} />
                    <Spec label="Display order" value={String(product.displayOrder ?? '—')} />
                    <Spec label="Product ID" value={`#${product.id}`} mono />
                    <Spec label="Added" value={date(product.createdAt)} />
                    <Spec label="Last updated" value={date(product.updatedAt)} />
                  </dl>

                  {product.description && <p className="text-sm leading-relaxed text-muted-foreground">{product.description}</p>}
                </div>
              </div>
            </>
          )}
        </Card>
      </div>
    </>
  );
}

export function ProductViewBackLink() {
  return (
    <Button asChild variant="ghost" size="sm" className="-ml-2 h-8 gap-1 text-muted-foreground hover:text-foreground">
      <Link href="/admin/products">
        <ChevronLeft className="h-4 w-4" />
        Back to products
      </Link>
    </Button>
  );
}

function Spec({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="min-w-0 px-4 py-2.5">
      <dt className="text-[11px] uppercase tracking-wide text-muted-foreground">{label}</dt>
      <dd className={cn('mt-0.5 truncate text-sm font-semibold', mono && 'font-mono text-xs leading-5')} title={value}>
        {value}
      </dd>
    </div>
  );
}
