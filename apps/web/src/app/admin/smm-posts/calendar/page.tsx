import SmmCalendar from '@/components/features/smm-posts/calendar';
import config from '@/config';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: `Content Calendar - ${config.appName}`,
};

export default function SmmCalendarPage() {
  return (
    <div>
      <SmmCalendar />
    </div>
  );
}
