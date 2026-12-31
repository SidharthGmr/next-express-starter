import SmmPostListingWrapper from '@/components/features/smm-posts/listing-wrapper';
import config from '@/config';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: `Social Posts - ${config.appName}`,
};

export default function SmmPostsPage() {
  return (
    <div>
      <SmmPostListingWrapper />
    </div>
  );
}
