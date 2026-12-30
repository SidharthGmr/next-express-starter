import { Suspense } from 'react';
import { Metadata } from 'next';
import config from '@/config';
import VerifyEmailModule from '@/components/account/verify-email'; 
import AuthLayout from '@/components/account/auth-layout';

export const metadata: Metadata = {
  title: `Verify Email - ${config.appName}`,
};

export default function VerifyEmailPage() {
  return (
     <AuthLayout> 
          <Suspense fallback={<div className="min-h-screen" />}>
            <VerifyEmailModule />
          </Suspense>
        </AuthLayout> 
  );
}
