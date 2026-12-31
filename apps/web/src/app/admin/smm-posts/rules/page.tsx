import SmmRules from '@/components/features/smm-posts/rules';
import config from '@/config';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: `Auto-Post Rules - ${config.appName}`,
};

export default function SmmRulesPage() {
  return (
    <div>
      <SmmRules />
    </div>
  );
}
