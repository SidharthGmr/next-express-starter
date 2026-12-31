import SmmContent from '@/components/features/smm-posts/content';
import config from '@/config';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: `Website Content - ${config.appName}`,
};

export default function SmmContentPage() {
  return (
    <div>
      <SmmContent />
    </div>
  );
}
