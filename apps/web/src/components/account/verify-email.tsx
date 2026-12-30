'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { AlertTriangle, CheckCircle2, Loader2, ShieldCheck } from 'lucide-react';
import { FaArrowUpRightFromSquare } from 'react-icons/fa6';
import { Button } from '@/components/ui/button';
import { CardDescription } from '@/components/ui/card';
import { useVerifyToken } from '@/hooks/service-hooks/useAccountService';
import { toast } from '../ui/use-toast';
import config from '@/config';
import { AuthCard, AuthCardHeader, AuthDivider, AuthFootnote } from './auth-ui';

type VerifyStatus = 'verifying' | 'success' | 'error';

const STATUS_META: Record<VerifyStatus, { title: string; badge: string; ring: string; icon: string }> = {
  verifying: {
    title: 'Verifying your email…',
    badge: 'bg-primary/10',
    ring: 'ring-primary/20',
    icon: 'text-primary',
  },
  success: {
    title: 'Email verified',
    badge: 'bg-emerald-500/10',
    ring: 'ring-emerald-500/20',
    icon: 'text-emerald-600 dark:text-emerald-400',
  },
  error: {
    title: 'Verification failed',
    badge: 'bg-destructive/10',
    ring: 'ring-destructive/20',
    icon: 'text-destructive',
  },
};

export default function VerifyEmailModule() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const token = searchParams.get('token');

  const [status, setStatus] = useState<VerifyStatus>('verifying');
  const [message, setMessage] = useState<string>('Verifying your email, please wait...');

  const verifyTokenMutation = useVerifyToken();

  const hasVerified = useRef(false);

  const verify = useCallback(async () => {
    if (!token) {
      setStatus('error');
      setMessage('This verification link is missing its token or is malformed.');
      return;
    }
    try { 
      const response = await verifyTokenMutation.mutateAsync({ token });

      if (response && (response.status === 200 || response.status === 201) && response.data?.success) {
        setStatus('success');
        setMessage(response.data.message || 'Your email has been verified successfully.');
        toast({
          title: 'Success',
          description: 'Your email has been verified successfully!',
          variant: 'success',
        });
      } else {
        setStatus('error');
        setMessage(response?.data?.message || 'We could not verify your email. The link may have expired.');
        toast({
          variant: 'destructive',
          description: response?.data?.message || 'We could not verify your email. The link may have expired.',
        });
      }
    } catch (error) {
      console.error('Error verifying email:', error);
      setStatus('error');
      setMessage('Something went wrong while verifying your email. Please try again.');
      toast({
        variant: 'destructive',
        description: 'Something went wrong while verifying your email. Please try again.',
      });
    }
  }, [token]);

  useEffect(() => {
    if (hasVerified.current) return;
    hasVerified.current = true;
    verify();
  }, [verify]);

  const meta = STATUS_META[status];

  return (
    <AuthCard>
      <AuthCardHeader
        title="Email verification"
        description={
          <>
            New to {config.appName}?{' '}
            <Link href="/sign-up" className="font-semibold text-primary underline-offset-4 hover:underline">
              Create an account.
            </Link>
          </>
        }
        icon={ShieldCheck}
      />

      {/* Status panel: the icon sits in a tinted disc with a soft matching ring, and the
          whole block re-animates when the status flips so the change is noticeable. */}
      <div
        key={status}
        className="mt-8 flex animate-in fade-in zoom-in-95 flex-col items-center gap-4 rounded-2xl border border-border/60 bg-background/50 px-6 py-8 text-center duration-300"
      >
        <span className={`flex h-16 w-16 items-center justify-center rounded-full ring-8 ${meta.badge} ${meta.ring}`}>
          {status === 'verifying' && <Loader2 className={`h-7 w-7 animate-spin ${meta.icon}`} />}
          {status === 'success' && <CheckCircle2 className={`h-7 w-7 ${meta.icon}`} />}
          {status === 'error' && <AlertTriangle className={`h-7 w-7 ${meta.icon}`} />}
        </span>

        <div className="space-y-1.5">
          <h2 className="text-lg font-bold tracking-tight">{meta.title}</h2>
          <p className="mx-auto max-w-[36ch] text-sm leading-relaxed text-muted-foreground">{message}</p>
        </div>

        {status === 'success' && (
          <Button
            type="button"
            size="lg"
            icon={FaArrowUpRightFromSquare}
            iconPlacement="right"
            className="mt-2 h-11 w-full gap-2 rounded-xl text-base shadow-lg shadow-primary/25"
            onClick={() => router.push('/login')}
          >
            Continue to Sign in
          </Button>
        )}

        {status === 'error' && (
          <Button asChild variant="outline" size="lg" className="mt-2 h-11 w-full rounded-xl text-base">
            <Link href="/login">Back to Sign in</Link>
          </Button>
        )}
      </div>

      <AuthDivider label="or" />

      <CardDescription className="text-center">
        Already verified?
        <Link href="/login" className="ms-1 font-semibold text-primary underline-offset-4 hover:underline">
          Sign in
        </Link>
      </CardDescription>

      <AuthFootnote>Sessions are encrypted. By signing in you agree to our terms of service and privacy policy.</AuthFootnote>
    </AuthCard>
  );
}
