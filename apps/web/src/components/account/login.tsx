'use client';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { AuthCard, AuthCardHeader, AuthDivider, AuthFootnote } from './auth-ui';
import { toast } from '@/components/ui/use-toast';
import { useRoleRedirect } from '@/hooks/use-role-base-redirection';

import { loginFields } from '@pms/types';
import { zodResolver } from '@/lib/zod-resolver';
import { UserDto, LoginModel } from '@pms/types';
import { ArrowRight, Lock, Mail, ShieldCheck } from 'lucide-react';
import { getSession, signIn, useSession } from 'next-auth/react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import GoogleSignInButton from './google-sign-in-button';
import { Input } from '../ui/input';
import config from '@/config';

export default function LoginModule() {
  const { data: session, status } = useSession();
  const { redirectToRoleBasedDashboard } = useRoleRedirect();
  const router = useRouter();
  const searchParams = useSearchParams();
 
  const [showLoader, setShowLoader] = useState<boolean>(searchParams.get('google') === '1');

  const form = useForm<LoginModel>({
    resolver: zodResolver(loginFields),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const { handleSubmit } = form;

  // Redirect to role-based dashboard if user is already logged in
  useEffect(() => {
    if (session && session?.user?.role) {
      const roles = session?.user?.role ? [session?.user?.role] : [];
      redirectToRoleBasedDashboard(roles);
    }
  }, [status, session, router]);

  // A failed Google exchange redirects here carrying the API's own message (see the signIn
  // callback in options.ts); without this it would sit unread in the URL.
  useEffect(() => {
    const error = searchParams.get('error');
    if (!error) return;
    setShowLoader(false);
    toast({
      variant: 'destructive',
      title: 'Sign-in failed',
      description: <span>{error}</span>,
    });
    // Clear it so a refresh does not replay the same toast.
    router.replace('/login');
  }, [searchParams, router]);

  useEffect(() => {
    if (status === 'authenticated' && session?.user) {
      if (typeof window !== 'undefined') {
        const user: UserDto = session?.user as UserDto;
        localStorage.setItem('at', user.token || '');
        localStorage.setItem('fullName', user.name || '');
        localStorage.setItem('profilePicture', user.profileImageUrl || '');
      }
    }
  }, [status, session]);

  const submitData = async (model: LoginModel) => {
    setShowLoader(true);

    const loginStatus = await signIn('credentials', {
      email: model.email,
      password: model.password,
      redirect: false,
      callbackUrl: '/',
    });

    if (loginStatus && loginStatus.ok && !loginStatus.error) {
      toast({
        variant: 'success',
        title: 'Login successful',
        description: <span>Redirecting to your dashboard...</span>,
      });

      const checkSessionAndRedirect = async () => {
        const maxRetries = 10;
        let retries = 0;

        while (retries < maxRetries) {
          const currentSession = await getSession();
          const user = currentSession?.user as UserDto;

          if (user && user.role) {
            if (typeof window !== 'undefined') {
              localStorage.setItem('at', user.token || '');
              localStorage.setItem('fullName', user.name || '');
              localStorage.setItem('profilePicture', user.profileImageUrl || (session?.user as any)?.image || '');
            }

            redirectToRoleBasedDashboard([user.role]);
            return;
          }

          retries++;
          await new Promise((res) => setTimeout(res, 200));
        }

        // Fallback
        setShowLoader(false);
        toast({
          variant: 'destructive',
          title: 'Error',
          description: <span>Failed to retrieve user session</span>,
        });
      };

      await checkSessionAndRedirect();
      return;
    }
    setShowLoader(false);

    // `authorize()` throws the API's own message and NextAuth hands it back here, so this
    // shows what the backend actually said rather than a fixed string.
    toast({
      variant: 'destructive',
      title: 'Error',
      description: <span>{loginStatus?.error || 'Invalid username or password. Please try again.'}</span>,
    });
  };

  return (
    <AuthCard>
      <AuthCardHeader
        title="Sign in to your account"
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
      <Form {...form}>
        <form autoComplete="off" onSubmit={handleSubmit(submitData)} className="mt-6 space-y-4">
          <FormField
            control={form.control}
            name="email"
            render={({ field }) => (
              <FormItem>
                <FormLabel >Email address</FormLabel>
                <FormControl>
                  <Input icon={Mail} type="email" placeholder="name@company.com" autoComplete="email" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="password"
            render={({ field }) => (
              <FormItem>
                <div className="flex items-center justify-between gap-2">
                  <FormLabel >Password</FormLabel>
                  <Link href="/recover-password" className="text-xs font-medium text-primary underline-offset-4 hover:underline">
                    Forgot?
                  </Link>
                </div>
                <FormControl>
                  <Input icon={Lock} type="password" placeholder="Enter your password" autoComplete="current-password" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <label className="flex w-fit cursor-pointer items-center gap-2 pt-0.5 text-sm text-muted-foreground">
            <Checkbox />
            Keep me signed in
          </label>

          <Button type="submit" size="lg" className="h-11 w-full gap-2 rounded-xl text-base shadow-lg shadow-primary/25" loading={showLoader} disabled={showLoader}>
            {showLoader ? 'Signing in…' : 'Sign in'}
            {!showLoader && <ArrowRight className="h-4 w-4" />}
          </Button>
        </form>
      </Form>
      <AuthDivider label="or" /> 
      <GoogleSignInButton label="Sign in with Google" /> 
      <AuthFootnote>Sessions are encrypted. By signing in you agree to our terms of service and privacy policy.</AuthFootnote>
    </AuthCard>
  );
}
