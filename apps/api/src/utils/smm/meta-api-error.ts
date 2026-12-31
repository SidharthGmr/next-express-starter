import CustomError from '../../exceptions/custom-error';

// Meta error classification: retryable -> backoff; requiresReconnect -> the
// credential is dead (only fresh consent fixes it); neither -> permanent, stop.

const TOKEN_ERROR_CODES = new Set([102, 190, 463, 467]);
const TOKEN_ERROR_SUBCODES = new Set([458, 459, 460, 463, 464, 467, 492]);
const PERMISSION_ERROR_CODES = new Set([3, 10, 200, 283, 299, 1609005]);
const RATE_LIMIT_CODES = new Set([4, 17, 32, 341, 613, 80001, 80002, 80003, 80004]);
const TRANSIENT_CODES = new Set([1, 2, 1609010]);

export interface GraphErrorPayload {
  message?: string;
  type?: string;
  code?: number;
  error_subcode?: number;
  error_user_msg?: string;
  fbtrace_id?: string;
  is_transient?: boolean;
}

export class MetaApiError extends CustomError {
  readonly retryable: boolean;
  readonly requiresReconnect: boolean;
  readonly retryAfterSeconds: number | undefined;
  readonly graphCode: number | undefined;
  readonly graphSubcode: number | undefined;
  readonly fbTraceId: string | undefined;

  constructor(
    message: string,
    options: {
      status?: number;
      retryable?: boolean;
      requiresReconnect?: boolean;
      retryAfterSeconds?: number;
      graphCode?: number | undefined;
      graphSubcode?: number | undefined;
      fbTraceId?: string | undefined;
    } = {}
  ) {
    super(message, options.status ?? 502, undefined, 'META_API_ERROR');
    this.name = 'MetaApiError';
    this.retryable = options.retryable ?? false;
    this.requiresReconnect = options.requiresReconnect ?? false;
    this.retryAfterSeconds = options.retryAfterSeconds;
    this.graphCode = options.graphCode;
    this.graphSubcode = options.graphSubcode;
    this.fbTraceId = options.fbTraceId;
  }

  static fromGraphPayload(payload: GraphErrorPayload | undefined, httpStatus: number): MetaApiError {
    const code = payload?.code;
    const subcode = payload?.error_subcode;
    // error_user_msg is Meta's human-readable explanation; prefer it.
    const message = payload?.error_user_msg || payload?.message || `Graph API error (HTTP ${httpStatus})`;

    const base = {
      graphCode: code,
      graphSubcode: subcode,
      ...(payload?.fbtrace_id !== undefined && { fbTraceId: payload.fbtrace_id }),
    };

    if ((code !== undefined && TOKEN_ERROR_CODES.has(code)) || (subcode !== undefined && TOKEN_ERROR_SUBCODES.has(subcode))) {
      return new MetaApiError(message, { ...base, status: 401, requiresReconnect: true });
    }

    if (code !== undefined && PERMISSION_ERROR_CODES.has(code)) {
      return new MetaApiError(message, { ...base, status: 403, requiresReconnect: code === 200 || code === 10 });
    }

    if (code !== undefined && RATE_LIMIT_CODES.has(code)) {
      return new MetaApiError(message, { ...base, status: 429, retryable: true, retryAfterSeconds: 600 });
    }

    if ((code !== undefined && TRANSIENT_CODES.has(code)) || payload?.is_transient === true) {
      return new MetaApiError(message, { ...base, status: 502, retryable: true });
    }

    if (httpStatus >= 500) {
      return new MetaApiError(message, { ...base, status: 502, retryable: true });
    }

    // Remaining 4xx: a permanently malformed request. Retrying cannot help.
    return new MetaApiError(message, { ...base, status: 400 });
  }
}

/** Network-level failure (DNS, TLS, timeout) - always worth a retry. */
export class MetaNetworkError extends CustomError {
  readonly retryable = true;
  readonly isTimeout: boolean;

  constructor(message: string, isTimeout = false) {
    super(message, 502, undefined, 'META_NETWORK_ERROR');
    this.name = 'MetaNetworkError';
    this.isTimeout = isTimeout;
  }
}

/** True when the queue should re-run this error's job after a backoff. */
export function isRetryableSmmError(error: unknown): boolean {
  if (error instanceof MetaApiError) return error.retryable;
  if (error instanceof MetaNetworkError) return true;
  return false;
}

export function errorRequiresReconnect(error: unknown): boolean {
  return error instanceof MetaApiError && error.requiresReconnect;
}
