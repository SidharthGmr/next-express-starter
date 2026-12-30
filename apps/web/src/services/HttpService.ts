import config from '@/config';
import axios, { AxiosError, AxiosInstance, AxiosResponse, InternalAxiosRequestConfig } from 'axios';
import { injectable } from 'inversify';
import { getSession, signOut } from 'next-auth/react';
import IHttpService from './interfaces/IHttpService';

@injectable()
export default class HttpService implements IHttpService {
  private readonly baseUrl: string;
  private readonly clientId: string;
  // One instance per content type instead of a new axios instance + interceptor per request.
  // The bearer token is attached per request below, so caching stays token-safe.
  private readonly instances = new Map<string, AxiosInstance>();

  constructor() {
    this.baseUrl = config.apiBaseUrl;
    this.clientId = config.clientId;
  }

  // Unauthenticated endpoints (signup, login, refresh): same baseURL and clientId
  // gate as `call()`, but no bearer token and no 401 interceptor - a 401 here is a
  // real answer, not an expired session to refresh.
  externalCall(contentType: string = 'application/json'): AxiosInstance {
    return axios.create({
      baseURL: this.baseUrl,
      headers: {
        clientId: this.clientId,
        'Content-Type': contentType,
      },
      validateStatus: (status) => {
        return status < 500; // Resolve only if the status code is less than 500
      },
    });
  }

  call(contentType: string = 'application/json'): AxiosInstance {
    const cached = this.instances.get(contentType);
    if (cached) return cached;

    const instance = axios.create({
      baseURL: this.baseUrl,
      withCredentials: false,
      headers: {
        clientId: this.clientId,
        'Content-Type': contentType,
      },
      validateStatus: (status) => {
        return status < 500; // Resolve only if the status code is less than 500
      },
    });

    // Read the token per request, not at create time, so the cached instance always sends
    // whatever is currently in localStorage (including a token refreshed by another call).
    instance.interceptors.request.use((request) => {
      if (typeof window !== 'undefined' && localStorage) {
        const token = localStorage.getItem('at');
        if (token) request.headers['Authorization'] = `Bearer ${token}`;
      }
      return request;
    });

    instance.interceptors.response.use(
      // `validateStatus` resolves every status below 500, so a 401 arrives here as a normal
      // response. The refresh used to sit in the rejected branch below, which only ever sees
      // 5xx and network errors, so an expired token was never renewed.
      async (response: AxiosResponse) => {
        const originalRequest = response.config as InternalAxiosRequestConfig & { _retry?: boolean };

        // 402 is the API's plan-expiry signal (401 would trigger the refresh/logout below and
        // 403 belongs to role errors). Broadcast it so the global PlanExpiredDialog opens.
        if (response.status === 402 && (response.data as { errorCode?: string })?.errorCode === 'PLAN_EXPIRED' && typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('pms:plan-expired'));
        }

        if (response.status !== 401 || originalRequest._retry || typeof window === 'undefined') {
          // 403 is left for the caller to show. A blanket redirect to /access-denied would
          // fire for "no store assigned" too, and middleware.ts turns a direct visit to that
          // page into page-not-found, so it never helped.
          return response;
        }

        originalRequest._retry = true;

        try {
          // Calling getSession() forces NextAuth's jwt callback to run, which refreshes an
          // expired access token (see options.ts).
          const session = await getSession();

          if ((session as any)?.error === 'RefreshAccessTokenError') {
            // The refresh token is expired or revoked too. Force logout.
            localStorage.removeItem('at');
            await signOut({ callbackUrl: '/' });
            return response;
          }

          const newToken = (session?.user as any)?.token;
          if (!newToken) return response;

          localStorage.setItem('at', newToken);
          originalRequest.headers['Authorization'] = `Bearer ${newToken}`;

          // Retry the original request once with the new token.
          return instance(originalRequest);
        } catch {
          // Failsafe logout if the refresh itself throws.
          localStorage.removeItem('at');
          await signOut({ callbackUrl: '/' });
          return response;
        }
      },
      (error: Error | AxiosError) => {
        // Only 5xx and network failures land here.
        return Promise.reject(error);
      }
    );

    this.instances.set(contentType, instance);
    return instance;
  }
}
