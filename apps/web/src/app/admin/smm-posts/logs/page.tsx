import SmmLogs from '@/components/features/smm-posts/logs';
import config from '@/config';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: `Activity Logs - ${config.appName}`,
};

export default function SmmLogsPage() {
  return (
    <div>
      <SmmLogs />
    </div>
  );
}
