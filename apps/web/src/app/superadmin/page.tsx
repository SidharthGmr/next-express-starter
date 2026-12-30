import config from '@/config';

import { Metadata } from 'next';
import { getServerSession } from 'next-auth';
import { authOptions } from '../api/auth/[...nextauth]/options';
import GetAllUsersListingWrapper from '@/components/features/get-all-users/listing-wrapper';

export const metadata: Metadata = {
  title: `User List- ${config.appName}`,
};

export default async function AdminPage() {
  await getServerSession(authOptions);

  return (
    <div className="space-y-6">
      <GetAllUsersListingWrapper />
    </div>
  );
}
