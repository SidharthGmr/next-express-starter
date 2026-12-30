import crypto from 'crypto';

/**
 * Server-only Cloudinary helpers. Uploads happen directly from the browser to Cloudinary
 * (so large files never pass through a Vercel route-handler body limit); the browser first
 * asks /api/media/sign for a signature, which is computed here with the API secret.
 *
 * CLOUDINARY_API_SECRET must never get the NEXT_PUBLIC_ prefix.
 */
export const cloudinaryConfig = {
  cloudName: process.env.CLOUDINARY_CLOUD_NAME || process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || '',
  apiKey: process.env.CLOUDINARY_API_KEY || '',
  apiSecret: process.env.CLOUDINARY_API_SECRET || '',
};

export const isCloudinaryConfigured = () => !!(cloudinaryConfig.cloudName && cloudinaryConfig.apiKey && cloudinaryConfig.apiSecret);

/**
 * Cloudinary's signature: SHA-1 of the alphabetically sorted `key=value` pairs joined
 * with `&`, with the API secret appended. Only the params that are actually sent to the
 * upload endpoint may be signed, and all signed params must be sent.
 */
export function signCloudinaryParams(params: Record<string, string | number>): string {
  const toSign = Object.keys(params)
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join('&');
  return crypto
    .createHash('sha1')
    .update(toSign + cloudinaryConfig.apiSecret)
    .digest('hex');
}

/** Basic-auth header for Cloudinary's Admin API (list resources). */
export function cloudinaryAdminAuth(): string {
  return 'Basic ' + Buffer.from(`${cloudinaryConfig.apiKey}:${cloudinaryConfig.apiSecret}`).toString('base64');
}

export const cloudinaryApiBase = () => `https://api.cloudinary.com/v1_1/${cloudinaryConfig.cloudName}`;
