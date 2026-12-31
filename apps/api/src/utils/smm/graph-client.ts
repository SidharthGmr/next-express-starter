import crypto from 'crypto';
import env from '../../config/env';
import logger from '../logger';
import { GraphErrorPayload, MetaApiError, MetaNetworkError } from './meta-api-error';

// Graph API client on native fetch. Every call carries appsecret_proof;
// tokens never appear in errors or logs (query strings are stripped).

const GRAPH_BASE_URL = 'https://graph.facebook.com';
const FACEBOOK_DIALOG_URL = 'https://www.facebook.com/dialog/oauth';

export type GraphParams = Record<string, string | number | boolean | undefined>;

function requireAppConfig(): { appId: string; appSecret: string; redirectUri: string } {
  const appId = env.FACEBOOK_APP_ID;
  const appSecret = env.FACEBOOK_APP_SECRET;
  const redirectUri = env.FACEBOOK_REDIRECT_URI;
  if (!appId || !appSecret || !redirectUri) {
    throw new MetaApiError('Facebook integration is not configured', { status: 503 });
  }
  return { appId, appSecret, redirectUri };
}

export function isFacebookConfigured(): boolean {
  return Boolean(env.FACEBOOK_APP_ID && env.FACEBOOK_APP_SECRET && env.FACEBOOK_REDIRECT_URI && env.SMM_ENCRYPTION_KEY);
}

function appSecretProof(accessToken: string): string {
  const { appSecret } = requireAppConfig();
  return crypto.createHmac('sha256', appSecret).update(accessToken).digest('hex');
}

function buildUrl(path: string, params: GraphParams): string {
  const url = new URL(`${GRAPH_BASE_URL}/${env.FACEBOOK_GRAPH_VERSION}/${path.replace(/^\//, '')}`);
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined) url.searchParams.set(key, String(value));
  }
  return url.toString();
}

/** Path only - query strings carry tokens and must never reach a log line. */
function safePath(path: string): string {
  return path.replace(/^\//, '').split('?')[0] ?? path;
}

async function request<T>(method: 'GET' | 'POST' | 'DELETE', path: string, accessToken: string, params: GraphParams = {}, timeoutMs?: number): Promise<T> {
  const authed: GraphParams = { ...params, access_token: accessToken, appsecret_proof: appSecretProof(accessToken) };
  const timeout = timeoutMs ?? env.FACEBOOK_API_TIMEOUT_MS;

  let url: string;
  const init: RequestInit = { method, signal: AbortSignal.timeout(timeout) };

  if (method === 'POST') {
    url = buildUrl(path, {});
    const body = new URLSearchParams();
    for (const [key, value] of Object.entries(authed)) {
      if (value !== undefined) body.set(key, String(value));
    }
    init.body = body;
  } else {
    url = buildUrl(path, authed);
  }

  let response: Response;
  try {
    response = await fetch(url, init);
  } catch (error) {
    const isTimeout = error instanceof Error && (error.name === 'TimeoutError' || error.name === 'AbortError');
    logger.warn('graph request failed at network level', { method, path: safePath(path), timeout: isTimeout });
    throw new MetaNetworkError(isTimeout ? `Graph API request timed out after ${timeout}ms` : 'Graph API request failed at network level', isTimeout);
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    payload = undefined;
  }

  if (!response.ok) {
    const graphError = (payload as { error?: GraphErrorPayload } | undefined)?.error;
    const classified = MetaApiError.fromGraphPayload(graphError, response.status);
    logger.warn('graph request rejected', {
      method,
      path: safePath(path),
      httpStatus: response.status,
      graphCode: classified.graphCode,
      graphSubcode: classified.graphSubcode,
      fbTraceId: classified.fbTraceId,
      retryable: classified.retryable,
      requiresReconnect: classified.requiresReconnect,
    });
    throw classified;
  }

  return payload as T;
}

export const graphClient = {
  get: <T>(path: string, accessToken: string, params?: GraphParams) => request<T>('GET', path, accessToken, params),
  post: <T>(path: string, accessToken: string, params?: GraphParams, timeoutMs?: number) => request<T>('POST', path, accessToken, params, timeoutMs),
  delete: <T>(path: string, accessToken: string, params?: GraphParams) => request<T>('DELETE', path, accessToken, params),

  /** `{app-id}|{app-secret}` - the app token used for /debug_token introspection. */
  appAccessToken(): string {
    const { appId, appSecret } = requireAppConfig();
    return `${appId}|${appSecret}`;
  },

  buildAuthorizationUrl(state: string): string {
    const { appId, redirectUri } = requireAppConfig();
    const url = new URL(FACEBOOK_DIALOG_URL);
    url.searchParams.set('client_id', appId);
    url.searchParams.set('redirect_uri', redirectUri);
    url.searchParams.set('state', state);
    url.searchParams.set('scope', env.FACEBOOK_SCOPES);
    url.searchParams.set('response_type', 'code');
    // Re-prompts for any permission the user previously declined.
    url.searchParams.set('auth_type', 'rerequest');
    return url.toString();
  },

  /** OAuth code -> short-lived user token. No appsecret_proof on this one: there is no user token yet. */
  async exchangeCodeForToken(code: string): Promise<{ access_token: string; token_type?: string; expires_in?: number }> {
    const { appId, appSecret, redirectUri } = requireAppConfig();
    const url = buildUrl('oauth/access_token', { client_id: appId, client_secret: appSecret, redirect_uri: redirectUri, code });
    return rawGet(url, 'oauth/access_token');
  },

  /** Short-lived -> long-lived (~60 days). Meta has NO refresh tokens: this exchange is the whole lifecycle. */
  async exchangeForLongLivedToken(shortLivedToken: string): Promise<{ access_token: string; token_type?: string; expires_in?: number }> {
    const { appId, appSecret } = requireAppConfig();
    const url = buildUrl('oauth/access_token', {
      grant_type: 'fb_exchange_token',
      client_id: appId,
      client_secret: appSecret,
      fb_exchange_token: shortLivedToken,
    });
    return rawGet(url, 'oauth/access_token');
  },
};

async function rawGet<T>(url: string, logPath: string): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, { signal: AbortSignal.timeout(env.FACEBOOK_API_TIMEOUT_MS) });
  } catch (error) {
    const isTimeout = error instanceof Error && (error.name === 'TimeoutError' || error.name === 'AbortError');
    throw new MetaNetworkError(isTimeout ? 'Graph API request timed out' : 'Graph API request failed at network level', isTimeout);
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    payload = undefined;
  }

  if (!response.ok) {
    const graphError = (payload as { error?: GraphErrorPayload } | undefined)?.error;
    const classified = MetaApiError.fromGraphPayload(graphError, response.status);
    logger.warn('graph oauth exchange rejected', { path: logPath, httpStatus: response.status, graphCode: classified.graphCode });
    throw classified;
  }

  return payload as T;
}
