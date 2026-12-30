'use client';
import ActionTooltip from '@/components/common/tooltip-action-button';
import { ProductResponseDto, StatusValues } from '@pms/types';

interface ProductRowActionsProps {
  product: ProductResponseDto;
  onView: () => void;
  onEdit?: () => void;
  onDelete: () => void;
}

// View, Edit and Delete sit inline as the shared ActionTooltip pills. Trashed rows lose the delete action.
export default function ProductRowActions({ product, onView, onEdit, onDelete }: ProductRowActionsProps) {
  return (
    <div className="flex items-center justify-end gap-1">
      <ActionTooltip variant="view" tooltip="View" ariaLabel={`View ${product.name}`} onClick={onView} />
      {onEdit ? (
        <ActionTooltip variant="edit" tooltip="Edit" ariaLabel={`Edit ${product.name}`} onClick={onEdit} />
      ) : (
        <ActionTooltip variant="edit" tooltip="Edit" ariaLabel={`Edit ${product.name}`} href={`/admin/products/${product.id}?edit=1`} />
      )}
      {product.status !== StatusValues.Trash && (
        <ActionTooltip variant="delete" tooltip="Delete" ariaLabel={`Delete ${product.name}`} onClick={onDelete} />
      )}
    </div>
  );
}
