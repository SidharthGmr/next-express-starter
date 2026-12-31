'use client';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { toast } from '@/components/ui/use-toast';
import { container } from '@/config/ioc';
import { TYPES } from '@/config/types';
import { useCreateSmmRule, useSmmPages, useUpdateSmmRule } from '@/hooks/service-hooks/useSmmService';
import { cn } from '@/lib/utils';
import IUnitOfService from '@/services/interfaces/IUnitOfService';
import { AutoPostRuleDto, ContentTypeEnum, CreateAutoPostRuleModel, SCHEDULE_STRATEGY_META, ScheduleStrategy, SocialPageDto } from '@pms/types';
import { Facebook, Loader2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';

interface RuleDialogProps {
  open: boolean;
  onClose: () => void;
  rule?: AutoPostRuleDto | null;
}

const splitTags = (raw: string) =>
  raw
    .split(/[\n,]+/)
    .map((value) => value.trim())
    .filter(Boolean);

export default function RuleDialog({ open, onClose, rule }: RuleDialogProps) {
  const unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService);
  const pagesQuery = useSmmPages(open);
  const createMutation = useCreateSmmRule();
  const updateMutation = useUpdateSmmRule();

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [enabled, setEnabled] = useState(true);
  const [priority, setPriority] = useState('100');
  const [contentTypes, setContentTypes] = useState<('BLOG' | 'RESOURCE')[]>([]);
  const [categories, setCategories] = useState('');
  const [keywordInclude, setKeywordInclude] = useState('');
  const [keywordExclude, setKeywordExclude] = useState('');
  const [matchMode, setMatchMode] = useState<'ANY' | 'ALL'>('ANY');
  const [captionTemplate, setCaptionTemplate] = useState('{{title}}\n\n{{summary}}');
  const [hashtags, setHashtags] = useState('');
  const [includeLink, setIncludeLink] = useState(true);
  const [useFeaturedImage, setUseFeaturedImage] = useState(true);
  const [scheduleStrategy, setScheduleStrategy] = useState<ScheduleStrategy>('IMMEDIATE');
  const [delayMinutes, setDelayMinutes] = useState('60');
  const [fixedTimeOfDay, setFixedTimeOfDay] = useState('09:00');
  const [requireApproval, setRequireApproval] = useState(false);
  const [pageIds, setPageIds] = useState<string[]>([]);

  useEffect(() => {
    if (!open) return;
    setName(rule?.name ?? '');
    setDescription(rule?.description ?? '');
    setEnabled(rule?.enabled ?? true);
    setPriority(String(rule?.priority ?? 100));
    setContentTypes(rule?.contentTypes ?? []);
    setCategories(rule?.categories?.join(', ') ?? '');
    setKeywordInclude(rule?.keywordInclude?.join(', ') ?? '');
    setKeywordExclude(rule?.keywordExclude?.join(', ') ?? '');
    setMatchMode(rule?.matchMode ?? 'ANY');
    setCaptionTemplate(rule?.captionTemplate ?? '{{title}}\n\n{{summary}}');
    setHashtags(rule?.hashtags?.join(' ') ?? '');
    setIncludeLink(rule?.includeLink ?? true);
    setUseFeaturedImage(rule?.useFeaturedImage ?? true);
    setScheduleStrategy(rule?.scheduleStrategy ?? 'IMMEDIATE');
    setDelayMinutes(String(rule?.delayMinutes ?? 60));
    setFixedTimeOfDay(rule?.fixedTimeOfDay ?? '09:00');
    setRequireApproval(rule?.requireApproval ?? false);
    setPageIds(rule?.targets?.map((target) => target.id) ?? []);
  }, [open, rule]);

  const pages: SocialPageDto[] = useMemo(() => pagesQuery.data?.data?.data ?? [], [pagesQuery.data]);
  const isSaving = createMutation.isPending || updateMutation.isPending;

  const toggleContentType = (type: 'BLOG' | 'RESOURCE') => {
    setContentTypes((current) => (current.includes(type) ? current.filter((value) => value !== type) : [...current, type]));
  };

  const togglePage = (id: string) => {
    setPageIds((current) => (current.includes(id) ? current.filter((pageId) => pageId !== id) : [...current, id]));
  };

  const handleSave = async () => {
    if (!name.trim()) {
      toast({ variant: 'destructive', title: 'Name is required' });
      return;
    }
    if (pageIds.length === 0) {
      toast({ variant: 'destructive', title: 'Select at least one Page' });
      return;
    }
    if (scheduleStrategy === 'FIXED_TIME' && !/^([01]\d|2[0-3]):[0-5]\d$/.test(fixedTimeOfDay)) {
      toast({ variant: 'destructive', title: 'Enter a valid time of day (HH:mm)' });
      return;
    }

    const model: CreateAutoPostRuleModel = {
      name: name.trim(),
      description: description.trim() || null,
      enabled,
      priority: parseInt(priority) || 100,
      contentTypes,
      categories: splitTags(categories),
      keywordInclude: splitTags(keywordInclude),
      keywordExclude: splitTags(keywordExclude),
      matchMode,
      captionTemplate: captionTemplate.trim() || '{{title}}',
      hashtags: hashtags
        .split(/[\s,]+/)
        .map((tag) => tag.trim())
        .filter(Boolean),
      includeLink,
      useFeaturedImage,
      scheduleStrategy,
      delayMinutes: scheduleStrategy === 'DELAY' ? parseInt(delayMinutes) || 60 : null,
      fixedTimeOfDay: scheduleStrategy === 'FIXED_TIME' ? fixedTimeOfDay : null,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
      requireApproval,
      pageIds,
    };

    const response = rule ? await updateMutation.mutateAsync({ id: rule.id, model }) : await createMutation.mutateAsync(model);

    if (response && (response.status === 200 || response.status === 201)) {
      toast({ variant: 'success', title: rule ? 'Rule updated' : 'Rule created' });
      onClose();
    } else {
      const error = unitOfService.ErrorHandlerService.getErrorMessage(response);
      toast({ variant: 'destructive', title: 'Error', description: <span>{error}</span> });
    }
  };

  return (
    <Dialog open={open} onOpenChange={(value) => !value && !isSaving && onClose()}>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{rule ? 'Edit rule' : 'New auto-post rule'}</DialogTitle>
          <DialogDescription>When matching content is ingested, a Facebook post is created automatically.</DialogDescription>
        </DialogHeader>

        <div className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-[1fr_120px]">
            <div className="space-y-1.5">
              <Label htmlFor="rule-name">Name</Label>
              <Input id="rule-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. New blog posts" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="rule-priority">Priority</Label>
              <Input id="rule-priority" type="number" min={0} value={priority} onChange={(e) => setPriority(e.target.value)} />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="rule-description">Description (optional)</Label>
            <Input id="rule-description" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="What this rule is for" />
          </div>

          <fieldset className="space-y-3 rounded-lg border p-4">
            <legend className="px-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Match conditions</legend>

            <div className="flex flex-wrap items-center gap-4">
              <span className="text-sm text-muted-foreground">Content types:</span>
              {([ContentTypeEnum.BLOG, ContentTypeEnum.RESOURCE] as const).map((type) => (
                <label key={type} className="flex items-center gap-2 text-sm">
                  <Checkbox checked={contentTypes.includes(type)} onCheckedChange={() => toggleContentType(type)} />
                  {type === 'BLOG' ? 'Blog posts' : 'Resources'}
                </label>
              ))}
              <span className="text-xs text-muted-foreground">(none selected = all)</span>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="rule-categories">Categories (comma separated)</Label>
                <Input id="rule-categories" value={categories} onChange={(e) => setCategories(e.target.value)} placeholder="news, product" />
              </div>
              <div className="space-y-1.5">
                <Label>Match mode</Label>
                <Select value={matchMode} onValueChange={(value) => setMatchMode(value as 'ANY' | 'ALL')}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ANY">Any condition matches</SelectItem>
                    <SelectItem value="ALL">All conditions must match</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="rule-include">Keywords include</Label>
                <Input id="rule-include" value={keywordInclude} onChange={(e) => setKeywordInclude(e.target.value)} placeholder="launch, release" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="rule-exclude">Keywords exclude (always win)</Label>
                <Input id="rule-exclude" value={keywordExclude} onChange={(e) => setKeywordExclude(e.target.value)} placeholder="internal, draft" />
              </div>
            </div>
            <p className="text-xs text-muted-foreground">Leave categories and keywords empty to match every content item of the selected types.</p>
          </fieldset>

          <fieldset className="space-y-3 rounded-lg border p-4">
            <legend className="px-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Post template</legend>
            <div className="space-y-1.5">
              <Label htmlFor="rule-template">Caption template</Label>
              <Textarea id="rule-template" rows={3} value={captionTemplate} onChange={(e) => setCaptionTemplate(e.target.value)} />
              <p className="text-xs text-muted-foreground">
                Placeholders: {'{{title}}'}, {'{{summary}}'}, {'{{url}}'}, {'{{author}}'}, {'{{category}}'}, {'{{type}}'}, {'{{date}}'}
              </p>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="rule-hashtags">Hashtags</Label>
              <Input id="rule-hashtags" value={hashtags} onChange={(e) => setHashtags(e.target.value)} placeholder="#news #blog" />
            </div>
            <div className="flex flex-wrap gap-x-6 gap-y-2">
              <label className="flex items-center gap-2 text-sm">
                <Checkbox checked={includeLink} onCheckedChange={(value) => setIncludeLink(value === true)} /> Include the article link
              </label>
              <label className="flex items-center gap-2 text-sm">
                <Checkbox checked={useFeaturedImage} onCheckedChange={(value) => setUseFeaturedImage(value === true)} /> Attach the featured image
              </label>
            </div>
          </fieldset>

          <fieldset className="space-y-3 rounded-lg border p-4">
            <legend className="px-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Scheduling</legend>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>When to publish</Label>
                <Select value={scheduleStrategy} onValueChange={(value) => setScheduleStrategy(value as ScheduleStrategy)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {(Object.keys(SCHEDULE_STRATEGY_META) as ScheduleStrategy[]).map((strategy) => (
                      <SelectItem key={strategy} value={strategy}>
                        {SCHEDULE_STRATEGY_META[strategy].label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">{SCHEDULE_STRATEGY_META[scheduleStrategy].description}</p>
              </div>
              {scheduleStrategy === 'DELAY' && (
                <div className="space-y-1.5">
                  <Label htmlFor="rule-delay">Delay (minutes)</Label>
                  <Input id="rule-delay" type="number" min={1} value={delayMinutes} onChange={(e) => setDelayMinutes(e.target.value)} />
                </div>
              )}
              {scheduleStrategy === 'FIXED_TIME' && (
                <div className="space-y-1.5">
                  <Label htmlFor="rule-time">Time of day</Label>
                  <Input id="rule-time" type="time" value={fixedTimeOfDay} onChange={(e) => setFixedTimeOfDay(e.target.value)} />
                </div>
              )}
            </div>
            <label className="flex items-center gap-2 text-sm">
              <Checkbox checked={requireApproval} onCheckedChange={(value) => setRequireApproval(value === true)} />
              Require approval (create the post as a draft instead of scheduling it)
            </label>
          </fieldset>

          <fieldset className="space-y-2 rounded-lg border p-4">
            <legend className="px-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Target Pages</legend>
            {pages.length === 0 ? (
              <p className="text-sm text-muted-foreground">No Pages connected yet. Connect a Facebook account first.</p>
            ) : (
              pages.map((page) => (
                <label
                  key={page.id}
                  className={cn('flex items-center gap-2.5 rounded-md border px-3 py-2 text-sm', !page.canPublish && 'opacity-60')}
                >
                  <Checkbox checked={pageIds.includes(page.id)} onCheckedChange={() => togglePage(page.id)} disabled={!page.canPublish} />
                  {page.pictureUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={page.pictureUrl} alt="" className="h-6 w-6 rounded-full" />
                  ) : (
                    <Facebook className="h-5 w-5 text-muted-foreground" />
                  )}
                  <span className="min-w-0 flex-1 truncate">{page.name}</span>
                  {!page.canPublish && <span className="text-xs text-muted-foreground">cannot publish</span>}
                </label>
              ))
            )}
          </fieldset>

          <div className="flex items-center justify-between rounded-lg border px-4 py-3">
            <div>
              <p className="text-sm font-medium">Rule enabled</p>
              <p className="text-xs text-muted-foreground">Disabled rules are kept but never match.</p>
            </div>
            <Switch checked={enabled} onCheckedChange={setEnabled} />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={isSaving}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={isSaving}>
            {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {rule ? 'Save changes' : 'Create rule'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
