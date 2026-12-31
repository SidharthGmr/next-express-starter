import SmmConnections from '@/components/features/smm-posts/connections';
import config from '@/config';
import { Metadata } from 'next';
import { Suspense } from 'react';

export const metadata: Metadata = {
  title: `Social Connections - ${config.appName}`,
};

export default function SmmConnectionsPage() {
  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* useSearchParams (OAuth bounce toast) requires a Suspense boundary. */}
      <Suspense>
        <SmmConnections />
      </Suspense>
    </div>
  );
}
