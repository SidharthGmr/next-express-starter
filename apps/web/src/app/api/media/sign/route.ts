import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/options';
import { cloudinaryConfig, isCloudinaryConfigured, signCloudinaryParams } from '@/lib/cloudinary-server';

export const dynamic = 'force-dynamic';

// A caller-supplied folder is untrusted input: it is reduced to a plain relative sub-path and
// always nested under assets/, so an upload can never land outside the namespace the list and
// delete routes scope by.
const MAX_FOLDER_DEPTH = 2;
const MAX_SEGMENT_LENGTH = 50;

const sanitizeFolder = (raw: unknown): string => {
  if (typeof raw !== 'string') return '';
  return raw
    .split('/')
    .map((segment) =>
      segment
        .trim()
        .toLowerCase()
        .replace(/\s+/g, '-')
        .replace(/[^a-z0-9-_]/g, '')
    )
    .filter((segment) => segment.length > 0)
    .slice(0, MAX_FOLDER_DEPTH)
    .map((segment) => segment.slice(0, MAX_SEGMENT_LENGTH))
    .join('/');
};

/**
 * Signs the params for a direct browser-to-Cloudinary upload. Session-gated: anything that
 * can mint signatures can fill the media library.
 */
export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
  }
  if (!isCloudinaryConfigured()) {
    return NextResponse.json({ success: false, message: 'Cloudinary is not configured (CLOUDINARY_* env vars)' }, { status: 500 });
  }

  const body = (await req.json().catch(() => ({}))) as { folder?: string };
  const subFolder = sanitizeFolder(body.folder);
  const folder = `assets${subFolder ? `/${subFolder}` : ''}`;

  const timestamp = Math.floor(Date.now() / 1000);
  const signature = signCloudinaryParams({ folder, timestamp });

  return NextResponse.json({
    success: true,
    data: {
      cloudName: cloudinaryConfig.cloudName,
      apiKey: cloudinaryConfig.apiKey,
      timestamp,
      folder,
      signature,
    },
  });
}
