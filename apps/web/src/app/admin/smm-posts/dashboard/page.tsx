import SmmDashboard from '@/components/features/smm-posts/dashboard';
import config from '@/config';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: `Social Media Dashboard - ${config.appName}`,
};

export default function SmmDashboardPage() {
  return (
    <div>
      <SmmDashboard />
    </div>
  );
}
