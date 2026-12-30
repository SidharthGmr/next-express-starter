import AuthLayout from '@/components/account/auth-layout';
import RegisterModule from '@/components/account/register';
import config from '@/config';
import { Metadata } from 'next';
import { Suspense } from 'react';

export const metadata: Metadata = {
  title: `Create your account - ${config.appName}`,
};

export default function SignUpPage() {
  return (
    <AuthLayout contentClassName="max-w-[520px]">
      {/* RegisterModule reads ?google=new with useSearchParams; see the login page for why
          the Suspense boundary is required rather than cosmetic. */}
      <Suspense fallback={<div className="h-[640px]" />}>
        <RegisterModule />
      </Suspense>
    </AuthLayout>
  );
}
