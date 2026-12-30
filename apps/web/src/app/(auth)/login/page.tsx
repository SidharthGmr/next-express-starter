import AuthLayout from '@/components/account/auth-layout';
import LoginModule from '@/components/account/login';
import config from '@/config';
import { Metadata } from 'next';
import { Suspense } from 'react';

export const metadata: Metadata = {
  title: `Sign in - ${config.appName}`,
};

export default function LoginPage() {
  return (
    <AuthLayout> 
      <Suspense fallback={<div className="h-[520px]" />}>
        <LoginModule />
      </Suspense>
    </AuthLayout>
  );
}
