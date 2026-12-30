'use client';
import { Button } from '@/components/ui/button';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { toast } from '@/components/ui/use-toast';
import { container } from '@/config/ioc';
import { TYPES } from '@/config/types';

import { signupFields } from '@pms/types';
import IUnitOfService from '@/services/interfaces/IUnitOfService';
import { zodResolver } from '@/lib/zod-resolver';
import { ArrowRight, Lock, Mail, User, UserPlus } from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { AuthCard, AuthCardHeader, AuthDivider, AuthFootnote } from './auth-ui';
import { CreateUserModel } from '@pms/types';
import { Input } from '../ui/input';
import GoogleSignInButton from './google-sign-in-button';
import Link from 'next/link';
import config from '@/config';

export default function RegisterModule() {
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();
  const searchParams = useSearchParams();
  // Set when someone pressed "Sign in with Google" with an address that has no account yet.
  // Nothing was created - they were sent here to authorise it themselves.
  const arrivedFromGoogleSignIn = searchParams.get('google') === 'new';
  const unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService);

  const form = useForm<CreateUserModel>({
    resolver: zodResolver(signupFields),
    defaultValues: {
      firstName: '',
      lastName: '',
      email: '',
      phone: '',
      password: '',
    },
  });

  const { handleSubmit, control } = form;

  const submitData = async (data: CreateUserModel) => {
    try {
      setIsLoading(true);

      const response = await unitOfService.AccountService.createUser(data);

      if (response && response.data?.success) {
        form.reset();
        toast({
          title: 'Success',
          description: 'Registered successfully!',
          variant: 'success',
        });
        router.push('/login/');
      } else {
        throw new Error(response?.data?.message || 'Failed to save data');
      }
    } catch (error) {
      console.error('Error saving data:', error);

      toast({
        variant: 'destructive',
        description: error instanceof Error ? error.message : 'Failed to create account. Please try again.',
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthCard>
      <AuthCardHeader
        title="Create your account"
        description={
          <>
            Already using {config.appName}?{' '}
            <Link href="/login" className="font-semibold text-primary underline-offset-4 hover:underline">
              Sign in instead.
            </Link>
          </>
        }
        icon={UserPlus}
      />

      {arrivedFromGoogleSignIn && (
        <p className="mt-4 rounded-xl border border-primary/30 bg-primary/5 px-3 py-2.5 text-sm text-muted-foreground">
          No account for that Google address yet. Sign up with Google below, or fill in the form.
        </p>
      )}

      <Form {...form}>
        <form autoComplete="off" onSubmit={handleSubmit(submitData)} className="mt-6 space-y-4">
          <div className="grid gap-4 sm:grid-cols-1">
            <FormField
              control={control}
              name="firstName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel >First name</FormLabel>
                  <FormControl>
                    <Input icon={User} type="text" placeholder="John" autoComplete="given-name" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={control}
              name="lastName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel >Last name</FormLabel>
                  <FormControl>
                    <Input icon={User} type="text" placeholder="Doe" autoComplete="family-name" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <FormField
            control={control}
            name="email"
            render={({ field }) => (
              <FormItem>
                <FormLabel >Email address</FormLabel>
                <FormControl>
                  <Input icon={Mail} type="email" placeholder="name@company.com" autoComplete="email" inputMode="email" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={control}
            name="password"
            render={({ field }) => (
              <FormItem>
                <FormLabel >Password</FormLabel>
                <FormControl>
                  <Input icon={Lock} type="password" placeholder="Create a password" autoComplete="new-password" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <Button
            type="submit"
            size="lg"
            className="h-11 w-full gap-2 rounded-xl text-base shadow-lg shadow-primary/25"
            loading={isLoading}
            disabled={isLoading}
          >
            {isLoading ? 'Creating account…' : 'Create account'}
            {!isLoading && <ArrowRight className="h-4 w-4" />}
          </Button>
        </form>
      </Form>

      <AuthDivider label="or" /> 
      <GoogleSignInButton label="Sign up with Google" allowCreate />

      <AuthFootnote>By creating an account you agree to our terms of service and privacy policy.</AuthFootnote>
    </AuthCard>
  );
}
