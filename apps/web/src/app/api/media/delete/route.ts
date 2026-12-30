import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/options';
import { cloudinaryApiBase, cloudinaryConfig, isCloudinaryConfigured, signCloudinaryParams } from '@/lib/cloudinary-server';

export const dynamic = 'force-dynamic';

/** Removes one upload by its Cloudinary public_id. Only files under assets/ can be deleted. */
export async function DELETE(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
    }
    if (!isCloudinaryConfigured()) {
      return NextResponse.json({ success: false, message: 'Cloudinary is not configured (CLOUDINARY_* env vars)' }, { status: 500 });
    }

    const body = (await req.json().catch(() => ({}))) as { pathname?: string };
    const publicId = (body.pathname ?? '').trim();
    if (!publicId || !publicId.startsWith('assets/')) {
      return NextResponse.json({ success: false, message: 'Invalid file reference' }, { status: 400 });
    }

    const timestamp = Math.floor(Date.now() / 1000);
    const signature = signCloudinaryParams({ public_id: publicId, timestamp });

    const formData = new FormData();
    formData.append('public_id', publicId);
    formData.append('timestamp', String(timestamp));
    formData.append('api_key', cloudinaryConfig.apiKey);
    formData.append('signature', signature);

    const response = await fetch(`${cloudinaryApiBase()}/image/destroy`, { method: 'POST', body: formData });
    const payload = (await response.json().catch(() => ({}))) as { result?: string; error?: { message?: string } };

    if (!response.ok || (payload.result && payload.result !== 'ok' && payload.result !== 'not found')) {
      return NextResponse.json({ success: false, message: payload.error?.message || 'Failed to delete file' }, { status: 502 });
    }

    return NextResponse.json({ success: true, message: 'File deleted' });
  } catch (error: any) {
    console.error('Media delete error:', error);
    return NextResponse.json({ success: false, message: error.message || 'Failed to delete file' }, { status: 500 });
  }
}
