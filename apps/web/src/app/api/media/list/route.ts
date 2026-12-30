import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/options';
import { cloudinaryAdminAuth, cloudinaryApiBase, isCloudinaryConfigured } from '@/lib/cloudinary-server';

export const dynamic = 'force-dynamic';

interface CloudinaryResource {
  public_id: string;
  secure_url: string;
  bytes: number;
  created_at: string;
  format?: string;
  resource_type: string;
}

/** Every upload under assets/, newest first, via Cloudinary's Admin API. */
export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
    }
    if (!isCloudinaryConfigured()) {
      return NextResponse.json({ success: false, message: 'Cloudinary is not configured (CLOUDINARY_* env vars)' }, { status: 500 });
    }

    const response = await fetch(`${cloudinaryApiBase()}/resources/image/upload?prefix=assets/&max_results=500`, {
      headers: { Authorization: cloudinaryAdminAuth() },
      cache: 'no-store',
    });
    if (!response.ok) {
      const body = (await response.json().catch(() => ({}))) as { error?: { message?: string } };
      return NextResponse.json({ success: false, message: body.error?.message || 'Failed to fetch files' }, { status: 502 });
    }
    const payload = (await response.json()) as { resources?: CloudinaryResource[] };

    return NextResponse.json({
      success: true,
      images: (payload.resources ?? [])
        .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
        .map((resource) => ({
          url: resource.secure_url,
          pathname: resource.public_id,
          size: resource.bytes,
          uploadedAt: resource.created_at,
        })),
      userFolder: 'assets/',
    });
  } catch (error: any) {
    console.error('Media list error:', error);
    return NextResponse.json({ success: false, message: error.message || 'Failed to fetch files' }, { status: 500 });
  }
}
