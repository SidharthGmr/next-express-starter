'use client';
import { FileUpload } from '@/components/common/file-upload';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { toast } from '@/components/ui/use-toast';
import { container } from '@/config/ioc';
import { TYPES } from '@/config/types';
import { useCreateSmmPost, useSmmPages, useUpdateSmmPost } from '@/hooks/service-hooks/useSmmService';
import { cn } from '@/lib/utils';
import IUnitOfService from '@/services/interfaces/IUnitOfService';
import { CreateSmmPostModel, SmmPostDto, SocialPageDto } from '@pms/types';
import { CalendarClock, Facebook, ImageIcon, Loader2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';

interface ComposerDialogProps {
  open: boolean;
  onClose: () => void;
  /** When set, the dialog edits this post instead of creating one. */
  post?: SmmPostDto | null;
}

function toLocalInputValue(value: Date | string | null | undefined): string {
  if (!value) return '';
  const date = new Date(value);
  if (isNaN(date.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export default function ComposerDialog({ open, onClose, post }: ComposerDialogProps) {
  const unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService);
  const pagesQuery = useSmmPages(open);
  const createMutation = useCreateSmmPost();
  const updateMutation = useUpdateSmmPost();

  const [title, setTitle] = useState('');
  const [caption, setCaption] = useState('');
  const [hashtags, setHashtags] = useState('');
  const [linkUrl, setLinkUrl] = useState('');
  const [images, setImages] = useState<string[]>([]);
  const [pageIds, setPageIds] = useState<string[]>([]);
  const [scheduledAt, setScheduledAt] = useState('');

  useEffect(() => {
    if (!open) return;
    setTitle(post?.title ?? '');
    setCaption(post?.caption ?? '');
    setHashtags(post?.hashtags?.join(' ') ?? '');
    setLinkUrl(post?.linkUrl ?? '');
    setImages(post?.images ?? []);
    setPageIds(post?.targets?.map((target) => target.pageId) ?? []);
    setScheduledAt(toLocalInputValue(post?.scheduledAt));
  }, [open, post]);

  const pages: SocialPageDto[] = useMemo(() => pagesQuery.data?.data?.data ?? [], [pagesQuery.data]);
  const isSaving = createMutation.isPending || updateMutation.isPending;

  const togglePage = (id: string) => {
    setPageIds((current) => (current.includes(id) ? current.filter((pageId) => pageId !== id) : [...current, id]));
  };

  const handleSave = async () => {
    if (!title.trim()) {
      toast({ variant: 'destructive', title: 'Title is required' });
      return;
    }
    if (pageIds.length === 0) {
      toast({ variant: 'destructive', title: 'Select at least one Page' });
      return;
    }
    if (!caption.trim() && !linkUrl.trim() && images.length === 0) {
      toast({ variant: 'destructive', title: 'Nothing to publish', description: 'Add a caption, a link or at least one image.' });
      return;
    }

    const model: CreateSmmPostModel = {
      title: title.trim(),
      caption: caption.trim(),
      hashtags: hashtags
        .split(/[\s,]+/)
        .map((tag) => tag.trim())
        .filter(Boolean),
      linkUrl: linkUrl.trim() || null,
      images,
      pageIds,
      scheduledAt: scheduledAt ? new Date(scheduledAt).toISOString() : null,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
    };

    const response = post ? await updateMutation.mutateAsync({ id: post.id, model }) : await createMutation.mutateAsync(model);

    if (response && (response.status === 200 || response.status === 201)) {
      toast({
        variant: 'success',
        title: post ? 'Post updated' : scheduledAt ? 'Post scheduled' : 'Draft saved',
      });
      onClose();
    } else {
      const error = unitOfService.ErrorHandlerService.getErrorMessage(response);
      toast({ variant: 'destructive', title: 'Error', description: <span>{error}</span> });
    }
  };

  const previewText = [caption.trim(), hashtags.trim()].filter(Boolean).join('\n\n');

  return (
    <Dialog open={open} onOpenChange={(value) => !value && !isSaving && onClose()}>
      <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{post ? 'Edit post' : 'Compose post'}</DialogTitle>
          <DialogDescription>Write once, publish to the selected Facebook Pages.</DialogDescription>
        </DialogHeader>

        <div className="grid gap-5 md:grid-cols-[1fr_260px]">
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="smm-title">Internal title</Label>
              <Input id="smm-title" value={title} onChange={(event) => setTitle(event.target.value)} placeholder="March product launch" maxLength={200} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="smm-caption">Caption</Label>
              <Textarea
                id="smm-caption"
                value={caption}
                onChange={(event) => setCaption(event.target.value)}
                placeholder="What do you want to say?"
                rows={5}
                maxLength={5000}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="smm-hashtags">Hashtags</Label>
              <Input id="smm-hashtags" value={hashtags} onChange={(event) => setHashtags(event.target.value)} placeholder="#launch #newarrival" />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="smm-link">Link</Label>
              <Input id="smm-link" type="url" value={linkUrl} onChange={(event) => setLinkUrl(event.target.value)} placeholder="https://example.com/offer" />
            </div>

            <div className="space-y-1.5">
              <Label>Images (up to 10)</Label>
              <FileUpload multiple value={images} onChange={setImages} folder="smm" label="post image" withGallery />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="smm-schedule" className="flex items-center gap-1.5">
                <CalendarClock className="h-3.5 w-3.5" /> Schedule (optional)
              </Label>
              <Input id="smm-schedule" type="datetime-local" value={scheduledAt} onChange={(event) => setScheduledAt(event.target.value)} />
              <p className="text-xs text-muted-foreground">Leave empty to save as a draft. You can publish a draft immediately from the list.</p>
            </div>
          </div>

          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label>Publish to</Label>
              <div className="max-h-56 space-y-1 overflow-y-auto rounded-md border p-2">
                {pagesQuery.isPending ? (
                  <p className="p-2 text-xs text-muted-foreground">Loading Pages…</p>
                ) : pages.length === 0 ? (
                  <p className="p-2 text-xs text-muted-foreground">
                    No Pages connected yet. Connect Facebook under SMM → Connections first.
                  </p>
                ) : (
                  pages.map((page) => {
                    const disabled = !page.canPublish && !pageIds.includes(page.id);
                    return (
                      <label
                        key={page.id}
                        className={cn(
                          'flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-accent',
                          disabled && 'cursor-not-allowed opacity-50'
                        )}
                      >
                        <Checkbox checked={pageIds.includes(page.id)} disabled={disabled} onCheckedChange={() => togglePage(page.id)} />
                        {page.pictureUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={page.pictureUrl} alt="" className="h-6 w-6 rounded-full object-cover" />
                        ) : (
                          <Facebook className="h-5 w-5 text-muted-foreground" />
                        )}
                        <span className="min-w-0 flex-1 truncate">{page.name}</span>
                        {!page.canPublish && <span className="text-[10px] text-muted-foreground">unavailable</span>}
                      </label>
                    );
                  })
                )}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Preview</Label>
              <div className="rounded-lg border bg-muted/30 p-3">
                <div className="mb-2 flex items-center gap-2">
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                    <Facebook className="h-3.5 w-3.5" />
                  </span>
                  <div className="text-xs">
                    <p className="font-semibold">{pages.find((page) => pageIds.includes(page.id))?.name ?? 'Your Page'}</p>
                    <p className="text-muted-foreground">Just now</p>
                  </div>
                </div>
                <p className="whitespace-pre-wrap break-words text-xs">{previewText || <span className="text-muted-foreground">Your caption appears here…</span>}</p>
                {linkUrl && <p className="mt-1 truncate text-xs text-primary">{linkUrl}</p>}
                {images.length > 0 && (
                  <div className="mt-2 grid grid-cols-3 gap-1">
                    {images.slice(0, 3).map((url) => (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img key={url} src={url} alt="" className="aspect-square w-full rounded object-cover" />
                    ))}
                    {images.length > 3 && (
                      <span className="flex items-center justify-center rounded bg-muted text-xs text-muted-foreground">
                        <ImageIcon className="mr-1 h-3 w-3" /> +{images.length - 3}
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={isSaving}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={isSaving}>
            {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {post ? 'Save changes' : scheduledAt ? 'Schedule post' : 'Save draft'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
