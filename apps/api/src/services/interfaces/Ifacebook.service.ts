import { SmmOauthStartDto, SmmStatusDto, SocialAccountDto, SocialPageDto } from '@pms/types';

export interface PublishResult {
  remotePostId: string;
  permalinkUrl: string;
}

export interface IFacebookService {
  isConfigured(): boolean;
  getStatus(): Promise<SmmStatusDto>;

  /** Mint a single-use, user-bound OAuth state and return the dialog URL. */
  startOAuth(userId: string, redirectTo?: string): Promise<SmmOauthStartDto>;
  /** Finish the redirect: consume state, exchange code, upsert account + Pages. Returns where to bounce the browser. */
  completeOAuth(params: { code: string; state: string }): Promise<{ redirectTo: string }>;

  listAccounts(): Promise<SocialAccountDto[]>;
  listPages(): Promise<SocialPageDto[]>;
  /** Re-read /me/accounts and refresh Page rows/tokens for one account. */
  syncAccountPages(accountId: string): Promise<SocialPageDto[]>;
  /** Best-effort permission revoke at Meta, then DISCONNECTED locally. */
  disconnectAccount(accountId: string): Promise<void>;
  setPageActive(pageId: string, isActive: boolean): Promise<SocialPageDto>;

  /** Publish to one Page. Worker-only path; throws classified MetaApiError on failure. */
  publishToPage(pageId: string, content: { message: string; linkUrl: string | null; images: string[] }): Promise<PublishResult>;
  /** Flip a Page's whole account (and its Pages) to TOKEN_EXPIRED after a credential error. */
  markPageCredentialsInvalid(pageId: string, message: string): Promise<void>;
}
