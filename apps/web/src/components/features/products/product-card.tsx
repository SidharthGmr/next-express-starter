'use client';
import StatusBadge from '@/components/common/status-badge';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { ProductResponseDto, StatusValues } from '@pms/types';
import { ImageOff } from 'lucide-react';
import ProductRowActions from './row-action';

interface ProductCardProps {
  product: ProductResponseDto;
  onView: () => void;
  onEdit?: () => void;
  onDelete: () => void;
}

/** One product in the grid view: cover image, name, category/brand line, status and the row actions. */
export default function ProductCard({ product, onView, onEdit, onDelete }: ProductCardProps) {
  const cover = product.images?.[0];
  const trashed = product.status === StatusValues.Trash;

  return (
    <Card className={cn('flex flex-col overflow-hidden !p-0', trashed && 'opacity-60')}>
      <button type="button" onClick={onView} aria-label={`View ${product.name}`} className="group relative block aspect-[4/3] w-full bg-muted/30">
        {cover ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={cover} alt={product.name} className="h-full w-full object-cover transition-transform group-hover:scale-[1.02]" />
        ) : (
          <span className="flex h-full w-full items-center justify-center text-muted-foreground/40">
            <ImageOff className="h-8 w-8" />
          </span>
        )}
        <span className="absolute left-2 top-2">
          <StatusBadge status={product.status} />
        </span>
      </button>

      <div className="flex flex-1 flex-col gap-1 p-3">
        <button type="button" onClick={onView} className="truncate text-left text-sm font-semibold hover:underline" title={product.name}>
          {product.name}
        </button>
        <p className="truncate text-xs text-muted-foreground">
          {product.category?.name ?? '—'}
          {product.brandName?.name ? ` · ${product.brandName.name}` : ''}
        </p>
        <div className="mt-auto flex items-center justify-between pt-2">
          <code className="truncate font-mono text-[11px] text-muted-foreground">/{product.slug}</code>
          <ProductRowActions product={product} onView={onView} onEdit={onEdit} onDelete={onDelete} />
        </div>
      </div>
    </Card>
  );
}
