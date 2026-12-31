'use client';
import ConfirmBox from '@/components/common/confirm-box';
import ListPageHeader from '@/components/common/list-page-header';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { toast } from '@/components/ui/use-toast';
import { container } from '@/config/ioc';
import { TYPES } from '@/config/types';
import { useDeleteSmmRule, useSmmRules, useUpdateSmmRule } from '@/hooks/service-hooks/useSmmService';
import useModalShowHide from '@/hooks/use-modal-show-hide';
import IUnitOfService from '@/services/interfaces/IUnitOfService';
import { AutoPostRuleDto, SCHEDULE_STRATEGY_META } from '@pms/types';
import { Facebook, PencilLine, Plus, Trash2, Workflow } from 'lucide-react';
import { useMemo, useState } from 'react';
import RuleDialog from './rule-dialog';

function formatDateTime(value: Date | string | null | undefined): string {
  if (!value) return 'never';
  const date = new Date(value);
  return isNaN(date.getTime()) ? 'never' : date.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
}

function scheduleSummary(rule: AutoPostRuleDto): string {
  if (rule.requireApproval) return 'Creates a draft for approval';
  switch (rule.scheduleStrategy) {
    case 'DELAY':
      return `Publishes ${rule.delayMinutes ?? 1} min after ingest`;
    case 'FIXED_TIME':
      return `Publishes at ${rule.fixedTimeOfDay ?? '09:00'} (${rule.timezone})`;
    default:
      return SCHEDULE_STRATEGY_META[rule.scheduleStrategy].label;
  }
}

export default function SmmRules() {
  const unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService);
  const rulesQuery = useSmmRules();
  const updateMutation = useUpdateSmmRule();
  const deleteMutation = useDeleteSmmRule();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editRule, setEditRule] = useState<AutoPostRuleDto | null>(null);
  const { showModal: showDeleteModal, openModal: openDeleteModal, closeModal: closeDeleteModal, uniqueId: deleteId } = useModalShowHide();

  const rules: AutoPostRuleDto[] = useMemo(() => rulesQuery.data?.data?.data ?? [], [rulesQuery.data]);

  const toggleEnabled = async (rule: AutoPostRuleDto) => {
    const response = await updateMutation.mutateAsync({ id: rule.id, model: { enabled: !rule.enabled } });
    if (response && response.status === 200) {
      toast({ variant: 'success', title: rule.enabled ? 'Rule disabled' : 'Rule enabled' });
    } else {
      toast({ variant: 'destructive', title: 'Error', description: <span>{unitOfService.ErrorHandlerService.getErrorMessage(response)}</span> });
    }
  };

  return (
    <div className="space-y-4">
      <ListPageHeader
        icon={Workflow}
        title="Auto-Post Rules"
        description="Turn new website content into Facebook posts automatically"
        backHref="/admin/smm-posts"
        actions={
          <Button size="sm" onClick={() => { setEditRule(null); setDialogOpen(true); }}>
            <Plus className="mr-1.5 h-4 w-4" /> New rule
          </Button>
        }
      />

      {rulesQuery.isPending ? (
        <Card className="py-16 text-center text-sm text-muted-foreground">Loading rules…</Card>
      ) : rulesQuery.isError ? (
        <Card className="py-16 text-center">
          <p className="text-sm font-semibold text-destructive">Could not load rules</p>
        </Card>
      ) : rules.length === 0 ? (
        <Card className="flex flex-col items-center gap-3 py-16 text-center">
          <Workflow className="h-8 w-8 text-muted-foreground/40" />
          <p className="max-w-md text-sm text-muted-foreground">
            No rules yet. A rule matches ingested content (by type, category or keyword) and creates a post from a caption template.
          </p>
          <Button size="sm" onClick={() => { setEditRule(null); setDialogOpen(true); }}>
            <Plus className="mr-1.5 h-4 w-4" /> Create your first rule
          </Button>
        </Card>
      ) : (
        <div className="space-y-3">
          {rules.map((rule) => {
            const conditions: string[] = [];
            if (rule.contentTypes.length > 0) conditions.push(rule.contentTypes.map((type) => (type === 'BLOG' ? 'Blogs' : 'Resources')).join(' + '));
            if (rule.categories.length > 0) conditions.push(`categories: ${rule.categories.join(', ')}`);
            if (rule.keywordInclude.length > 0) conditions.push(`keywords: ${rule.keywordInclude.join(', ')}`);
            if (rule.keywordExclude.length > 0) conditions.push(`excluding: ${rule.keywordExclude.join(', ')}`);

            return (
              <Card key={rule.id} className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-semibold">{rule.name}</h3>
                      <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] text-muted-foreground">priority {rule.priority}</span>
                      {rule.requireApproval && <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] text-amber-700 dark:bg-amber-950 dark:text-amber-300">needs approval</span>}
                    </div>
                    {rule.description && <p className="mt-0.5 text-sm text-muted-foreground">{rule.description}</p>}
                    <p className="mt-1 text-xs text-muted-foreground">
                      {conditions.length > 0 ? `Matches ${conditions.join(' · ')}` : 'Matches all content'} · {scheduleSummary(rule)}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <Switch checked={rule.enabled} onCheckedChange={() => toggleEnabled(rule)} disabled={updateMutation.isPending} />
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => { setEditRule(rule); setDialogOpen(true); }}>
                      <PencilLine className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive" onClick={() => openDeleteModal(rule.id)}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 border-t pt-3 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5">
                    <Facebook className="h-3.5 w-3.5" />
                    {rule.targets.length === 0 ? 'No target Pages' : rule.targets.map((target) => target.name).join(', ')}
                  </span>
                  <span>
                    Triggered {rule.triggerCount} {rule.triggerCount === 1 ? 'time' : 'times'}
                  </span>
                  <span>Last: {formatDateTime(rule.lastTriggeredAt)}</span>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <RuleDialog open={dialogOpen} onClose={() => { setDialogOpen(false); setEditRule(null); }} rule={editRule} />

      {showDeleteModal && deleteId && (
        <ConfirmBox
          isOpen={showDeleteModal}
          onClose={() => closeDeleteModal(false)}
          onSubmit={async () => {
            const response = await deleteMutation.mutateAsync(String(deleteId));
            if (response && response.status === 200) {
              toast({ variant: 'success', title: 'Rule deleted' });
            } else {
              toast({ variant: 'destructive', title: 'Error', description: <span>{unitOfService.ErrorHandlerService.getErrorMessage(response)}</span> });
            }
            closeDeleteModal(true);
          }}
          heading="Delete rule"
          loading={deleteMutation.isPending}
          bodyText="Delete this rule? Posts it already created are kept."
        />
      )}
    </div>
  );
}
