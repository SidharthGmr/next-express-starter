'use client';
import ConfirmBox from '@/components/common/confirm-box';
import ListPageHeader from '@/components/common/list-page-header';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { toast } from '@/components/ui/use-toast';
import { container } from '@/config/ioc';
import { TYPES } from '@/config/types';
import { useDisconnectSmmAccount, useSetSmmPageActive, useSmmAccounts, useSmmStatus, useSyncSmmAccount } from '@/hooks/service-hooks/useSmmService';
import { cn } from '@/lib/utils';
import ISmmService from '@/services/interfaces/ISmmService';
import IUnitOfService from '@/services/interfaces/IUnitOfService';
import { CONNECTION_STATUS_META, SocialAccountDto, SocialPageDto } from '@pms/types';
import { Facebook, Link2, Loader2, RefreshCw, Unlink } from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';

function ConnectionBadge({ status }: { status: SocialAccountDto['status'] }) {
  const meta = CONNECTION_STATUS_META[status];
  const tone = {
    neutral: 'bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300',
    info: 'bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300',
    success: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300',
    warning: 'bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300',
    danger: 'bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300',
  }[meta.tone];
  return <span className={cn('inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium', tone)}>{meta.label}</span>;
}

export default function SmmConnections() {
  const unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService);
  const searchParams = useSearchParams();

  const statusQuery = useSmmStatus();
  const accountsQuery = useSmmAccounts();
  const syncMutation = useSyncSmmAccount();
  const disconnectMutation = useDisconnectSmmAccount();
  const pageActiveMutation = useSetSmmPageActive();

  const [connecting, setConnecting] = useState(false);
  const [disconnectId, setDisconnectId] = useState<string | null>(null);

  const smmStatus = statusQuery.data?.data?.data;
  const accounts: SocialAccountDto[] = useMemo(() => accountsQuery.data?.data?.data ?? [], [accountsQuery.data]);

  // One toast for the OAuth bounce result (?connected=1 / ?error=...)
  const bounceHandled = useRef(false);
  useEffect(() => {
    if (bounceHandled.current) return;
    const connected = searchParams.get('connected');
    const error = searchParams.get('error');
    if (!connected && !error) return;
    bounceHandled.current = true;
    if (connected) toast({ variant: 'success', title: 'Facebook connected', description: 'Your Pages are ready below.' });
    if (error) toast({ variant: 'destructive', title: 'Connection failed', description: error });
    window.history.replaceState(null, '', window.location.pathname);
  }, [searchParams]);

  // Bearer auth lives in localStorage, so a plain link cannot authenticate the
  // start call: fetch the dialog URL over axios, then navigate the whole page.
  const handleConnect = async () => {
    setConnecting(true);
    try {
      const smmService = container.get<ISmmService>(TYPES.ISmmService);
      const response = await smmService.startOauth('/admin/smm-posts/connections');
      const url = response.data?.data?.authorizationUrl;
      if (response.status === 200 && url) {
        window.location.href = url;
        return;
      }
      const error = unitOfService.ErrorHandlerService.getErrorMessage(response);
      toast({ variant: 'destructive', title: 'Could not start the connection', description: <span>{error}</span> });
    } catch (error) {
      toast({ variant: 'destructive', title: 'Could not start the connection', description: (error as Error).message });
    } finally {
      setConnecting(false);
    }
  };

  const handleSync = async (id: string) => {
    const response = await syncMutation.mutateAsync(id);
    if (response && response.status === 200) {
      toast({ variant: 'success', title: 'Pages synced' });
    } else {
      const error = unitOfService.ErrorHandlerService.getErrorMessage(response);
      toast({ variant: 'destructive', title: 'Sync failed', description: <span>{error}</span> });
    }
  };

  const handleDisconnect = async () => {
    if (!disconnectId) return;
    const response = await disconnectMutation.mutateAsync(disconnectId);
    if (response && response.status === 200) {
      toast({ variant: 'success', title: 'Account disconnected' });
    } else {
      const error = unitOfService.ErrorHandlerService.getErrorMessage(response);
      toast({ variant: 'destructive', title: 'Error', description: <span>{error}</span> });
    }
    setDisconnectId(null);
  };

  const handlePageToggle = async (page: SocialPageDto, isActive: boolean) => {
    const response = await pageActiveMutation.mutateAsync({ id: page.id, isActive });
    if (response && response.status === 200) {
      toast({ variant: 'success', title: isActive ? `${page.name} enabled` : `${page.name} disabled` });
    } else {
      const error = unitOfService.ErrorHandlerService.getErrorMessage(response);
      toast({ variant: 'destructive', title: 'Error', description: <span>{error}</span> });
    }
  };

  return (
    <div className="space-y-4">
      <ListPageHeader
        icon={Link2}
        title="Social Connections"
        description="Connect Facebook and choose which Pages this app may publish to"
        backHref="/admin/smm-posts"
        actions={
          <Button size="sm" onClick={handleConnect} disabled={connecting || (smmStatus ? !smmStatus.configured : false)}>
            {connecting ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <Facebook className="mr-1.5 h-4 w-4" />}
            {accounts.length > 0 ? 'Reconnect Facebook' : 'Connect Facebook'}
          </Button>
        }
      />

      {smmStatus && !smmStatus.configured && (
        <Card className="border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-200">
          <p className="font-semibold">Facebook publishing is not configured on the API.</p>
          <p className="mt-1">
            Create a Meta app at developers.facebook.com, then set FACEBOOK_APP_ID, FACEBOOK_APP_SECRET, FACEBOOK_REDIRECT_URI and SMM_ENCRYPTION_KEY in the
            API environment. The redirect URI must point at the API: <code className="rounded bg-amber-100 px-1 dark:bg-amber-900">/smm/facebook/oauth/callback</code>
          </p>
        </Card>
      )}

      {accountsQuery.isPending ? (
        <Card className="py-16 text-center text-sm text-muted-foreground">Loading connections…</Card>
      ) : accounts.length === 0 ? (
        <Card className="flex flex-col items-center gap-3 py-16 text-center">
          <Facebook className="h-8 w-8 text-muted-foreground/40" />
          <p className="text-sm text-muted-foreground">No Facebook account connected yet.</p>
          <p className="max-w-md text-xs text-muted-foreground">
            Connecting asks Facebook for the pages_show_list, pages_manage_posts and pages_read_engagement permissions, then lists every Page you manage.
            Only Pages where you hold the CREATE_CONTENT task can be published to.
          </p>
        </Card>
      ) : (
        accounts.map((account) => (
          <Card key={account.id} className="p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                {account.avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={account.avatarUrl} alt="" className="h-10 w-10 rounded-full object-cover" />
                ) : (
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary">
                    <Facebook className="h-5 w-5" />
                  </span>
                )}
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate text-sm font-semibold">{account.displayName}</p>
                    <ConnectionBadge status={account.status} />
                  </div>
                  <p className="truncate text-xs text-muted-foreground">
                    {account.email ?? 'Facebook account'}
                    {account.tokenExpiresAt && ` · token expires ${new Date(account.tokenExpiresAt).toLocaleDateString()}`}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" onClick={() => handleSync(account.id)} disabled={syncMutation.isPending || account.status !== 'CONNECTED'}>
                  <RefreshCw className={cn('mr-1.5 h-3.5 w-3.5', syncMutation.isPending && 'animate-spin')} /> Sync Pages
                </Button>
                <Button variant="outline" size="sm" className="text-destructive hover:text-destructive" onClick={() => setDisconnectId(account.id)}>
                  <Unlink className="mr-1.5 h-3.5 w-3.5" /> Disconnect
                </Button>
              </div>
            </div>

            {account.status === 'TOKEN_EXPIRED' && (
              <p className="mt-3 rounded-md bg-destructive/10 px-3 py-2 text-xs text-destructive">
                This connection has expired or was revoked. Use &quot;Reconnect Facebook&quot; above to authorise it again.
                {account.lastErrorMessage && ` (${account.lastErrorMessage})`}
              </p>
            )}

            {(account.pages?.length ?? 0) > 0 && (
              <div className="mt-4 divide-y rounded-md border">
                {account.pages!.map((page) => (
                  <div key={page.id} className="flex items-center justify-between gap-3 px-3 py-2.5">
                    <div className="flex min-w-0 items-center gap-2.5">
                      {page.pictureUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={page.pictureUrl} alt="" className="h-8 w-8 rounded-full object-cover" />
                      ) : (
                        <Facebook className="h-6 w-6 text-muted-foreground" />
                      )}
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">{page.name}</p>
                        <p className="truncate text-xs text-muted-foreground">
                          {page.category ?? 'Page'}
                          {!page.tasks.includes('CREATE_CONTENT') && ' · no publish permission (CREATE_CONTENT task missing)'}
                        </p>
                      </div>
                      <ConnectionBadge status={page.status} />
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-muted-foreground">{page.isActive ? 'Publishing on' : 'Publishing off'}</span>
                      <Switch
                        checked={page.isActive}
                        disabled={pageActiveMutation.isPending || !page.tasks.includes('CREATE_CONTENT')}
                        onCheckedChange={(checked) => handlePageToggle(page, checked)}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        ))
      )}

      {disconnectId && (
        <ConfirmBox
          isOpen={!!disconnectId}
          onClose={() => setDisconnectId(null)}
          onSubmit={handleDisconnect}
          heading="Disconnect account"
          loading={disconnectMutation.isPending}
          bodyText="Disconnect this Facebook account? Its Pages stop publishing until it is reconnected. The stored tokens are revoked and destroyed."
        />
      )}
    </div>
  );
}
