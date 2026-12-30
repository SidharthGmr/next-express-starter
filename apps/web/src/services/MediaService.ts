import axios from 'axios';
import { injectable } from 'inversify';
import IMediaService, { UploadBlobOptions } from './interfaces/IMediaService';
import { BlobUploadResponse, DeleteMediaResponse, ListMediaResponse } from '@pms/types';

const BASE = '/api/media';

// Sign/list/delete are Next's own route handlers, not the Express API: they authenticate with
// the NextAuth session cookie, so this deliberately does not go through HttpService and its
// bearer token. The upload itself goes straight from the browser to Cloudinary with the
// signature those handlers mint, so large files never pass through a Vercel body limit.
const failure = (error: unknown, fallback: string) => {
  if (axios.isAxiosError(error)) {
    const body = error.response?.data as { message?: string; error?: { message?: string } } | undefined;
    return { success: false as const, message: body?.error?.message || body?.message || error.message || fallback };
  }
  return { success: false as const, message: (error as Error)?.message || fallback };
};

interface SignResponse {
  success: boolean;
  message?: string;
  data?: { cloudName: string; apiKey: string; timestamp: number; folder: string; signature: string };
}

interface CloudinaryUploadResult {
  secure_url: string;
  public_id: string;
  bytes: number;
  created_at: string;
  original_filename?: string;
  format?: string;
}

@injectable()
export default class MediaService implements IMediaService {
  private async uploadToCloudinary(file: File, folder: string | undefined, options?: UploadBlobOptions): Promise<BlobUploadResponse> {
    try {
      const sign = await axios.post<SignResponse>(`${BASE}/sign`, { folder }, { signal: options?.signal });
      if (!sign.data.success || !sign.data.data) {
        return { success: false, message: sign.data.message || 'Could not sign the upload' };
      }
      const { cloudName, apiKey, timestamp, folder: signedFolder, signature } = sign.data.data;

      const formData = new FormData();
      formData.append('file', file);
      formData.append('api_key', apiKey);
      formData.append('timestamp', String(timestamp));
      formData.append('folder', signedFolder);
      formData.append('signature', signature);

      const response = await axios.post<CloudinaryUploadResult>(`https://api.cloudinary.com/v1_1/${cloudName}/auto/upload`, formData, {
        signal: options?.signal,
        onUploadProgress: (event) => {
          if (!options?.onProgress || !event.total) return;
          options.onProgress(Math.round((event.loaded / event.total) * 100));
        },
      });
      const uploaded = response.data;

      return {
        success: true,
        message: 'File uploaded successfully',
        data: {
          url: uploaded.secure_url,
          pathname: uploaded.public_id,
          name: uploaded.public_id.split('/').pop(),
          contentType: file.type || undefined,
          size: uploaded.bytes ?? file.size,
          uploadedAt: uploaded.created_at ?? new Date().toISOString(),
        },
      };
    } catch (error) {
      return failure(error, 'Failed to upload file');
    }
  }

  uploadBlob(file: File, options?: UploadBlobOptions): Promise<BlobUploadResponse> {
    return this.uploadToCloudinary(file, options?.folder, options);
  }

  uploadLogo(file: File, options?: Pick<UploadBlobOptions, 'onProgress' | 'signal'>): Promise<BlobUploadResponse> {
    // The logo sits in its own sub-folder so branding assets are easy to find in Cloudinary.
    return this.uploadToCloudinary(file, 'branding', options);
  }

  async getAll(signal?: AbortSignal): Promise<ListMediaResponse> {
    try {
      const response = await axios.get<ListMediaResponse>(`${BASE}/list`, { signal });
      return response.data;
    } catch (error) {
      return failure(error, 'Failed to fetch media');
    }
  }

  async delete(pathname: string): Promise<DeleteMediaResponse> {
    try {
      const response = await axios.delete<DeleteMediaResponse>(`${BASE}/delete`, { data: { pathname } });
      return response.data;
    } catch (error) {
      return failure(error, 'Failed to delete file');
    }
  }
}
