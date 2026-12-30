'use client';
import { FileUpload } from '@/components/common/file-upload';
import { submitOnCtrlEnter } from '@/lib/form-shortcuts';
import ConfirmBox from '@/components/common/confirm-box';
import { SelectSearch } from '@/components/common/select-search';
import { DirtyNote } from '@/components/common/field';
import OptionalSection from '@/components/common/optional-section';
import StatusSwitch from '@/components/common/status-switch';
import { Button } from '@/components/ui/button';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { toast } from '@/components/ui/use-toast';
import { container } from '@/config/ioc';
import { TYPES } from '@/config/types';

import { useGetAllBrandNames } from '@/hooks/service-hooks/useBrandNameService';
import { useGetAllCategories } from '@/hooks/service-hooks/useCategoryService';
import { useCreateProduct, useGetAllProducts, useGetProductById, useUpdateProduct } from '@/hooks/service-hooks/useProductService';
import useUnsavedChangesWarning from '@/hooks/use-unsaved-changes-warning';
import { zodResolver } from '@/lib/zod-resolver';

import IUnitOfService from '@/services/interfaces/IUnitOfService';
import { productFormFields, StatusValues, CreateProductModel } from '@pms/types';
import { Link2, Pencil, RefreshCw } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';

interface ManageProductProps {
  id: number;
  onCancel?: () => void;
  onSaved?: () => void;
  backLabel?: string;
}

const productFormSchema = productFormFields;

const DEFAULT_VALUES: CreateProductModel = {
  parentId: undefined,
  categoryId: 0,
  brandNameId: undefined,
  name: '',
  slug: '',
  description: '',
  displayOrder: undefined,
  images: [],
  status: StatusValues.Published,
};

const generateSlug = (name: string) =>
  name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');

export default function ManageProduct({ id, onCancel, onSaved }: ManageProductProps) {
  const unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService);
  const router = useRouter();
  const isEdit = !!id && id > 0;

  // `showAllRecords` matters: without it these lists stop at the API's default ten records,
  // and a category created eleventh simply cannot be picked.
  const getAllCategories = useGetAllCategories({ showAllRecords: true });
  const getAllBrandNames = useGetAllBrandNames({ showAllRecords: true });
  const getAllProducts = useGetAllProducts({ showAllRecords: true });

  const createProduct = useCreateProduct();
  const updateProduct = useUpdateProduct();
  const { data: productResponse, isLoading: isFetching, isError: fetchFailed } = useGetProductById(id ?? 0, isEdit);

  // The slug follows the name until the user edits it by hand; the refresh button re-links them.
  const [slugTouched, setSlugTouched] = useState(false);
  const [slugOpen, setSlugOpen] = useState(false);
  const [showLeaveConfirm, setShowLeaveConfirm] = useState(false);

  const form = useForm<CreateProductModel>({
    resolver: zodResolver(productFormSchema),
    defaultValues: DEFAULT_VALUES,
  });

  const {
    handleSubmit,
    reset,
    setValue,
    getValues,
    formState: { isDirty },
  } = form;

  useEffect(() => {
    if (isEdit && productResponse?.data?.data) {
      const p = productResponse.data.data;
      reset({
        name: p.name,
        slug: p.slug,
        description: p.description ?? '',
        parentId: p.parentId ?? undefined,
        categoryId: p.category?.id,
        brandNameId: p.brandName?.id ?? undefined,
        displayOrder: p.displayOrder ?? undefined,
        images: p.images ?? [],
        status: p.status,
      });
      setSlugTouched(true);
    }
  }, [isEdit, productResponse, reset]);

  const submitData = async (formValues: CreateProductModel) => {
    const model: CreateProductModel = { ...formValues };

    let response;
    if (isEdit) {
      response = await updateProduct.mutateAsync({ id: id!, model });
    } else {
      response = await createProduct.mutateAsync(model);
    }

    if (response && (response.status === 200 || response.status === 201)) {
      reset(model);
      if (isEdit) {
        toast({ variant: 'success', title: 'Product updated successfully' });
        if (onSaved) onSaved();
        else router.push('/admin/products');
        return;
      }

      toast({ variant: 'success', title: 'Product created' });
      router.push('/admin/products');
    } else {
      const error = unitOfService.ErrorHandlerService.getErrorMessage(response);
      toast({ variant: 'destructive', title: 'Error', description: <span>{error}</span> });
    }
  };

  // Several fields live behind the disclosure; if one of them blocks the save, it must unfold
  // so the message is visible instead of the form refusing silently.
  const [optionalOpen, setOptionalOpen] = useState(false);
  const onSubmit = handleSubmit(submitData, (errors) => {
    if (errors.description || errors.brandNameId || errors.parentId || errors.displayOrder) setOptionalOpen(true);
  });

  const isSaving = createProduct.isPending || updateProduct.isPending;
  useUnsavedChangesWarning(isDirty && !isSaving);

  const leave = () => {
    if (onCancel) onCancel();
    else router.push('/admin/products');
  };

  const handleCancel = () => {
    if (isDirty && !isSaving) {
      setShowLeaveConfirm(true);
      return;
    }
    leave();
  };

  const categoryItems = useMemo(
    () => getAllCategories?.data?.data?.data?.data?.map((item) => ({ value: item.id, label: item.name })) ?? [],
    [getAllCategories.data]
  );
  const brandItems = useMemo(
    () => getAllBrandNames?.data?.data?.data?.data?.map((item) => ({ value: item.id, label: item.name })) ?? [],
    [getAllBrandNames.data]
  );
  // A product cannot be its own parent.
  const parentItems = useMemo(
    () => (getAllProducts?.data?.data?.data?.data ?? []).filter((item) => item.id !== id).map((item) => ({ value: item.id, label: item.name })),
    [getAllProducts.data, id]
  );

  const slugValue = form.watch('slug') ?? '';
  const description = form.watch('description') ?? '';
  const brandNameId = form.watch('brandNameId');
  const displayOrder = form.watch('displayOrder');

  // Number input change → number | undefined (empty string clears the field).
  const numberChange = (raw: string) => (raw === '' ? undefined : +raw);

  const showSkeleton = isEdit && isFetching;

  // Keeps the stored values visible while the section is closed.
  const optionalSummary = [
    brandNameId ? (brandItems.find((item) => item.value === brandNameId)?.label ?? 'brand set') : null,
    description.trim() ? 'description' : null,
    displayOrder != null && String(displayOrder) !== '' ? `order ${displayOrder}` : null,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <div className="space-y-4">
      <div className="overflow-hidden rounded-xl border border-border/70 bg-card text-card-foreground shadow-sm">
        {showSkeleton ? (
          <div className="space-y-4 px-5 py-5" aria-busy="true" aria-label="Loading product">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-20 w-full" />
          </div>
        ) : fetchFailed ? (
          <div className="px-6 py-10 text-center">
            <p className="text-sm font-semibold text-destructive">Could not load this product</p>
            <p className="mt-1 text-xs text-muted-foreground">It may have been deleted. Go back and refresh the list.</p>
          </div>
        ) : (
          <Form {...form}>
            <form autoComplete="off" onSubmit={onSubmit} onKeyDown={submitOnCtrlEnter(onSubmit)} className="flex flex-col">
              <div className="space-y-5 px-5 py-5">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <div className="flex items-center justify-between">
                        <FormLabel>Product name *</FormLabel>
                        {!isEdit && !slugOpen && (
                          <button
                            type="button"
                            onClick={() => setSlugOpen(true)}
                            title="Edit the URL slug"
                            className="flex min-w-0 items-center gap-1 font-mono text-[11px] text-muted-foreground transition-colors hover:text-foreground"
                          >
                            <span className="truncate">/products/{slugValue || 'slug'}</span>
                            <Pencil className="h-3 w-3 shrink-0" />
                          </button>
                        )}
                      </div>
                      <FormControl>
                        <Input
                          placeholder="e.g. Air Zoom Runner"
                          autoFocus={!isEdit}

                          {...field}
                          onChange={(e) => {
                            field.onChange(e);
                            if (!slugTouched) setValue('slug', generateSlug(e.target.value), { shouldValidate: true });
                          }}
                        />
                      </FormControl>
                      <FormMessage />
                      {!isEdit && !slugOpen && form.formState.errors.slug && (
                        <p className="text-sm font-medium text-destructive">{form.formState.errors.slug.message}</p>
                      )}
                    </FormItem>
                  )}
                />

                {(isEdit || slugOpen) && (
                  <FormField
                    control={form.control}
                    name="slug"
                    render={({ field }) => (
                      <FormItem>
                        <div className="flex items-center justify-between">
                          <FormLabel>Slug *</FormLabel>
                          <span className="truncate font-mono text-[11px] text-muted-foreground">/products/{field.value || 'slug'}</span>
                        </div>
                        <FormControl>
                          <div className="relative">
                            <Link2
                              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                              aria-hidden
                            />
                            <Input
                              placeholder="air-zoom-runner"
                              className="h-10 pl-9 pr-10 font-mono text-sm"
                              {...field}
                              onChange={(e) => {
                                setSlugTouched(true);
                                field.onChange(e);
                              }}
                            />
                            <button
                              type="button"
                              onClick={() => {
                                setSlugTouched(false);
                                setValue('slug', generateSlug(getValues('name') ?? ''), { shouldValidate: true, shouldDirty: true });
                              }}
                              title="Regenerate from the name"
                              aria-label="Regenerate slug from the name"
                              className="absolute right-1.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
                            >
                              <RefreshCw className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                )}

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <FormField
                    control={form.control}
                    name="categoryId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Category *</FormLabel>
                        <FormControl>
                          <SelectSearch
                            buttonClass="h-10 w-full"
                            placeholder="Select category"
                            items={categoryItems}
                            value={field.value ?? ''}
                            onChange={(value) => field.onChange(value ? Number(value) : undefined)}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="status"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Status</FormLabel>
                        <FormControl>
                          <StatusSwitch value={field.value} onChange={field.onChange} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={form.control}
                  name="images"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Images *</FormLabel>
                      <FormControl>
                        <FileUpload multiple value={field.value || []} onChange={field.onChange} label="product image" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <OptionalSection title="Brand & more" summary={optionalSummary} open={optionalOpen} onOpenChange={setOptionalOpen}>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <FormField
                      control={form.control}
                      name="brandNameId"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Brand</FormLabel>
                          <FormControl>
                            <SelectSearch
                              buttonClass="h-10 w-full"
                              placeholder="Select brand"
                              items={brandItems}
                              value={field.value ?? ''}
                              onChange={(value) => field.onChange(value ? Number(value) : undefined)}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="parentId"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Parent product</FormLabel>
                          <FormControl>
                            <SelectSearch
                              buttonClass="h-10 w-full"
                              placeholder="None"
                              items={parentItems}
                              value={field.value ?? ''}
                              onChange={(value) => field.onChange(value ? Number(value) : undefined)}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="displayOrder"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Display order</FormLabel>
                          <FormControl>
                            <Input
                              type="number"
                              placeholder="0"

                              {...field}
                              value={field.value ?? ''}
                              onChange={(e) => field.onChange(numberChange(e.target.value))}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <FormField
                    control={form.control}
                    name="description"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Description</FormLabel>
                        <FormControl>
                          <Textarea
                            rows={4}
                            placeholder="What it is, what it is made of, who it is for…"
                            className="resize-y"
                            {...field}
                            value={field.value ?? ''}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </OptionalSection>
              </div>

              <div className="flex flex-col-reverse gap-2 border-t bg-muted/30 px-5 py-3 sm:flex-row sm:items-center sm:justify-between">
                <DirtyNote dirty={isDirty} />
                <div className="flex flex-col-reverse gap-2 sm:flex-row">
                  <Button type="button" variant="outline" onClick={handleCancel} disabled={isSaving}>
                    Cancel
                  </Button>
                  <Button type="submit" className="gap-1.5" loading={isSaving}>
                    {isEdit ? 'Save changes' : 'Create product'}
                  </Button>
                </div>
              </div>
            </form>
          </Form>
        )}
      </div>

      <ConfirmBox
        isOpen={showLeaveConfirm}
        onClose={() => setShowLeaveConfirm(false)}
        onSubmit={() => {
          setShowLeaveConfirm(false);
          leave();
        }}
        heading="Discard changes?"
        bodyText="This product has unsaved changes. Leaving now will lose them."
        noButtonText="Keep editing"
        yesButtonText="Discard"
      />
    </div>
  );
}
