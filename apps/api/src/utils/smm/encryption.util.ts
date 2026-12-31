import crypto from 'crypto';
import env from '../../config/env';
import CustomError from '../../exceptions/custom-error';

// AES-256-GCM for Meta tokens at rest. Layout: v1:<iv-b64>:<tag-b64>:<data-b64>.
// Plaintext tokens are never logged, stored or returned by any endpoint.

const VERSION = 'v1';
const IV_LENGTH = 12; // GCM standard
const TAG_LENGTH = 16;

let cachedKey: Buffer | null = null;

/** Accepts 64 hex chars, base64 of exactly 32 bytes, or a >=32-char passphrase (SHA-256 derived). */
function deriveKey(): Buffer {
  if (cachedKey) return cachedKey;

  const raw = env.SMM_ENCRYPTION_KEY;
  if (!raw) {
    throw new CustomError('SMM_ENCRYPTION_KEY is not configured', 503, undefined, 'SMM_NOT_CONFIGURED');
  }

  if (/^[0-9a-fA-F]{64}$/.test(raw)) {
    cachedKey = Buffer.from(raw, 'hex');
    return cachedKey;
  }

  try {
    const decoded = Buffer.from(raw, 'base64');
    if (decoded.length === 32 && decoded.toString('base64').replace(/=+$/, '') === raw.replace(/=+$/, '')) {
      cachedKey = decoded;
      return cachedKey;
    }
  } catch {
    // fall through to passphrase handling
  }

  if (raw.length >= 32) {
    cachedKey = crypto.createHash('sha256').update(raw, 'utf8').digest();
    return cachedKey;
  }

  throw new CustomError('SMM_ENCRYPTION_KEY must be 64 hex chars, base64 of 32 bytes, or a passphrase of at least 32 characters', 500);
}

export function encryptToken(plaintext: string): string {
  const key = deriveKey();
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return [VERSION, iv.toString('base64'), tag.toString('base64'), encrypted.toString('base64')].join(':');
}

export function decryptToken(ciphertext: string): string {
  const parts = ciphertext.split(':');
  if (parts.length !== 4 || parts[0] !== VERSION) {
    throw new CustomError('Unrecognised ciphertext format', 500);
  }
  const [, ivB64, tagB64, dataB64] = parts;

  const key = deriveKey();
  const iv = Buffer.from(ivB64 as string, 'base64');
  const tag = Buffer.from(tagB64 as string, 'base64');
  if (iv.length !== IV_LENGTH || tag.length !== TAG_LENGTH) {
    throw new CustomError('Corrupt ciphertext', 500);
  }

  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(Buffer.from(dataB64 as string, 'base64')), decipher.final()]).toString('utf8');
}
