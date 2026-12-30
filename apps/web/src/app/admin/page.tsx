import Dashboard from '@/components/admin-home/Dashboard';
import config from '@/config';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: `Dashboard - ${config.appName}`,
};

export default function AdminPage() {
  return (
    <div>
      <Dashboard />
    </div>
  );
}
