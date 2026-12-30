import { BlobUploadResponse, DeleteMediaResponse, ListMediaResponse } from '@pms/types';
import { UploadKind } from '@/lib/blob-upload';

export interface UploadBlobOptions {
  /** Fired with 0-100 as the request body is sent. */
  onProgress?: (percent: number) => void;
  signal?: AbortSignal;
  /** Sub-folder under assets/ in Cloudinary. Sanitized server-side by the sign route. */
  folder?: string;
  /** What the client accepts: image (default), doc, or any. */
  kind?: UploadKind;
}

export default interface IMediaService {
  /** Uploads straight to Cloudinary with a signature minted by /api/media/sign. */
  uploadBlob(file: File, options?: UploadBlobOptions): Promise<BlobUploadResponse>;
  /** Uploads the branding logo to Cloudinary's branding folder, so emails and public pages can load it. */
  uploadLogo(file: File, options?: Pick<UploadBlobOptions, 'onProgress' | 'signal'>): Promise<BlobUploadResponse>;
  getAll(signal?: AbortSignal): Promise<ListMediaResponse>;
  delete(pathname: string): Promise<DeleteMediaResponse>;
}
