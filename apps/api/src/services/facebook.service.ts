import crypto from 'crypto';
import { ConnectionStatus } from '@prisma/client';
import { inject, injectable } from 'inversify';
import { TYPES } from '../config/ioc.types';
import env from '../config/env';
import logger from '../utils/logger';
import CustomError from '../exceptions/custom-error';
import NotFoundError from '../exceptions/not-found-error';
import { SmmOauthStartDto, SmmStatusDto, SocialAccountDto, SocialPageDto } from '@pms/types';
import { graphClient, isFacebookConfigured } from '../utils/smm/graph-client';
import { MetaApiError } from '../utils/smm/meta-api-error';
import { decryptToken, encryptToken } from '../utils/smm/encryption.util';
import type IUnitOfWork from '../repository/interfaces/iunitofwork.repository';
import { IFacebookService, PublishResult } from './interfaces/Ifacebook.service';

const OAUTH_STATE_TTL_MS = 15 * 60 * 1000;
const VIDEO_EXTENSIONS = /\.(mp4|mov|avi|wmv|m4v)(\?|#|$)/i;

interface GraphPage {
  id: string;
  name: string;
  access_token: string;
  category?: string;
  tasks?: string[];
  username?: string;
  picture?: { data?: { url?: string } };
}

interface GraphPaging {
  data: GraphPage[];
  paging?: { next?: string; cursors?: { after?: string } };
}

@injectable()
export class FacebookService implements IFacebookService {
  constructor(@inject(TYPES.IUnitOfWork) private unitOfWork: IUnitOfWork) {}

  isConfigured(): boolean {
    return isFacebookConfigured();
  }

  private assertConfigured(): void {
    if (!this.isConfigured()) {
      throw new CustomError(
        'Facebook publishing is not configured. Set FACEBOOK_APP_ID, FACEBOOK_APP_SECRET, FACEBOOK_REDIRECT_URI and SMM_ENCRYPTION_KEY.',
        503,
        undefined,
        'SMM_NOT_CONFIGURED'
      );
    }
  }

  async getStatus(): Promise<SmmStatusDto> {
    if (!this.isConfigured()) {
      return { configured: false, accounts: 0, pages: 0, activePages: 0, pagesNeedingReconnect: 0 };
    }
    const [accounts, pages] = await Promise.all([this.unitOfWork.Social.countAccounts(), this.unitOfWork.Social.countPages()]);
    return {
      configured: true,
      accounts,
      pages: pages.total,
      activePages: pages.active,
      pagesNeedingReconnect: pages.needsReconnect,
    };
  }

  async startOAuth(userId: string, redirectTo?: string): Promise<SmmOauthStartDto> {
    this.assertConfigured();

    const state = crypto.randomBytes(32).toString('base64url');
    await this.unitOfWork.Social.createOAuthState({
      state,
      userId,
      // Relative paths only, or the callback becomes an open redirect.
      redirectTo: redirectTo && redirectTo.startsWith('/') && !redirectTo.startsWith('//') ? redirectTo : null,
      expiresAt: new Date(Date.now() + OAUTH_STATE_TTL_MS),
    });

    return { authorizationUrl: graphClient.buildAuthorizationUrl(state) };
  }

  async completeOAuth(params: { code: string; state: string }): Promise<{ redirectTo: string }> {
    this.assertConfigured();

    // Single-use: a replayed or forged state dies here.
    const stateRow = await this.unitOfWork.Social.consumeOAuthState(params.state);
    if (!stateRow) {
      throw new CustomError('This connection link has expired or was already used. Start the connection again.', 400, undefined, 'OAUTH_STATE_INVALID');
    }

    const shortLived = await graphClient.exchangeCodeForToken(params.code);
    const longLived = await graphClient.exchangeForLongLivedToken(shortLived.access_token);
    const userToken = longLived.access_token;
    const tokenExpiresAt = longLived.expires_in ? new Date(Date.now() + longLived.expires_in * 1000) : null;

    const [profile, inspection] = await Promise.all([
      graphClient.get<{ id: string; name: string; email?: string; picture?: { data?: { url?: string } } }>('me', userToken, {
        fields: 'id,name,email,picture{url}',
      }),
      graphClient.get<{ data?: { scopes?: string[] } }>('debug_token', graphClient.appAccessToken(), { input_token: userToken }),
    ]);

    const grantedScopes = inspection.data?.scopes ?? [];
    // Without pages_manage_posts nothing can ever publish: fail now, not at the first post.
    if (!grantedScopes.includes('pages_manage_posts')) {
      throw new CustomError(
        'The pages_manage_posts permission was not granted. Reconnect and approve every requested permission.',
        400,
        undefined,
        'MISSING_SCOPES'
      );
    }

    const account = await this.unitOfWork.Social.upsertAccount({
      provider: 'FACEBOOK',
      providerUserId: profile.id,
      displayName: profile.name,
      email: profile.email ?? null,
      avatarUrl: profile.picture?.data?.url ?? null,
      accessTokenCipher: encryptToken(userToken),
      tokenExpiresAt,
      scopes: grantedScopes,
      connectedById: stateRow.userId,
    });

    const pages = await this.fetchManagedPages(userToken);
    await this.upsertPages(account.id, pages);

    logger.info('facebook account connected', { accountId: account.id, pages: pages.length });

    return { redirectTo: stateRow.redirectTo || '/admin/smm-posts/connections' };
  }

  async listAccounts(): Promise<SocialAccountDto[]> {
    return this.unitOfWork.Social.findAccounts();
  }

  async listPages(): Promise<SocialPageDto[]> {
    return this.unitOfWork.Social.findPages();
  }

  async syncAccountPages(accountId: string): Promise<SocialPageDto[]> {
    this.assertConfigured();
    const account = await this.unitOfWork.Social.getAccountRow(accountId);
    if (!account) throw new NotFoundError('Social account not found');
    if (account.status !== ConnectionStatus.CONNECTED) {
      throw new CustomError('This account needs to be reconnected before its Pages can be synced.', 409, undefined, 'NEEDS_RECONNECT');
    }

    try {
      const pages = await this.fetchManagedPages(decryptToken(account.accessTokenCipher));
      await this.upsertPages(account.id, pages);
      await this.unitOfWork.Social.updateAccount(account.id, { lastValidatedAt: new Date() });
    } catch (error) {
      if (error instanceof MetaApiError && error.requiresReconnect) {
        await this.unitOfWork.Social.markAccountStatus(account.id, ConnectionStatus.TOKEN_EXPIRED, error.message);
      }
      throw error;
    }

    return this.unitOfWork.Social.findPages(accountId);
  }

  async disconnectAccount(accountId: string): Promise<void> {
    const account = await this.unitOfWork.Social.getAccountRow(accountId);
    if (!account) throw new NotFoundError('Social account not found');

    // Best effort: a failed revoke must not block the local disconnect.
    try {
      await graphClient.delete('me/permissions', decryptToken(account.accessTokenCipher));
    } catch (error) {
      logger.warn('facebook permission revoke failed (continuing with local disconnect)', {
        accountId,
        error: (error as Error).message,
      });
    }

    // Overwrite the cipher: a disconnected row holds nothing decryptable.
    await this.unitOfWork.Social.updateAccount(accountId, { accessTokenCipher: encryptToken('revoked'), status: ConnectionStatus.DISCONNECTED });
    await this.unitOfWork.Social.markAccountStatus(accountId, ConnectionStatus.DISCONNECTED);
  }

  async setPageActive(pageId: string, isActive: boolean): Promise<SocialPageDto> {
    const page = await this.unitOfWork.Social.getPageRow(pageId);
    if (!page) throw new NotFoundError('Page not found');
    const updated = await this.unitOfWork.Social.updatePage(pageId, { isActive });
    return this.unitOfWork.Social.toPageDto(updated);
  }

  async markPageCredentialsInvalid(pageId: string, message: string): Promise<void> {
    const page = await this.unitOfWork.Social.getPageRow(pageId);
    if (!page) return;
    await this.unitOfWork.Social.markAccountStatus(page.accountId, ConnectionStatus.TOKEN_EXPIRED, message.slice(0, 500));
    logger.warn('facebook credentials marked invalid', { pageId, accountId: page.accountId });
  }

  // Worker-only path: HTTP requests never reach this.
  async publishToPage(pageId: string, content: { message: string; linkUrl: string | null; images: string[] }): Promise<PublishResult> {
    this.assertConfigured();

    const page = await this.unitOfWork.Social.getPageRow(pageId);
    if (!page) throw new NotFoundError('Page not found');
    if (page.status !== ConnectionStatus.CONNECTED || !page.isActive) {
      throw new CustomError(`Page "${page.name}" is not connected or is disabled`, 409, undefined, 'PAGE_NOT_PUBLISHABLE');
    }

    const token = decryptToken(page.accessTokenCipher);
    const providerPageId = page.providerPageId;
    const images = content.images.filter(Boolean);

    if (images.some((url) => VIDEO_EXTENSIONS.test(url))) {
      throw new CustomError('Video publishing is not supported yet - attach images only', 400);
    }
    if (images.length > 10) {
      throw new CustomError('Facebook accepts at most 10 images per post', 400);
    }
    if (!content.message && !content.linkUrl && images.length === 0) {
      throw new CustomError('Nothing to publish: the post has no caption, link or images', 400);
    }

    let postId: string;

    if (images.length === 0) {
      // Text / link post -> /feed
      const result = await graphClient.post<{ id: string }>(`${providerPageId}/feed`, token, {
        message: content.message,
        ...(content.linkUrl && { link: content.linkUrl }),
      });
      postId = result.id;
    } else if (images.length === 1) {
      const result = await graphClient.post<{ id: string; post_id?: string }>(`${providerPageId}/photos`, token, {
        url: images[0],
        caption: this.composeCaption(content.message, content.linkUrl),
      });
      postId = result.post_id ?? result.id;
    } else {
      // Multi-photo: unpublished uploads attached to one /feed post.
      const mediaIds: string[] = [];
      for (const imageUrl of images) {
        const uploaded = await graphClient.post<{ id: string }>(`${providerPageId}/photos`, token, { url: imageUrl, published: false });
        mediaIds.push(uploaded.id);
      }
      const params: Record<string, string> = { message: this.composeCaption(content.message, content.linkUrl) };
      mediaIds.forEach((mediaId, index) => {
        params[`attached_media[${index}]`] = JSON.stringify({ media_fbid: mediaId });
      });
      const result = await graphClient.post<{ id: string }>(`${providerPageId}/feed`, token, params);
      postId = result.id;
    }

    const storyId = postId.includes('_') ? postId.split('_')[1] : postId;
    return { remotePostId: postId, permalinkUrl: `https://www.facebook.com/${providerPageId}/posts/${storyId}` };
  }

  private composeCaption(message: string, linkUrl: string | null): string {
    if (!linkUrl) return message;
    return message ? `${message}\n\n${linkUrl}` : linkUrl;
  }

  private async fetchManagedPages(userToken: string): Promise<GraphPage[]> {
    const pages: GraphPage[] = [];
    let after: string | undefined;

    // Capped pagination: an unbounded loop on a buggy cursor would hammer Meta.
    for (let i = 0; i < 10; i++) {
      const batch = await graphClient.get<GraphPaging>('me/accounts', userToken, {
        fields: 'id,name,access_token,category,tasks,username,picture{url}',
        limit: 100,
        ...(after !== undefined && { after }),
      });
      pages.push(...(batch.data ?? []));
      after = batch.paging?.cursors?.after;
      if (!after || !batch.paging?.next) break;
    }

    return pages;
  }

  private async upsertPages(accountId: string, pages: GraphPage[]): Promise<void> {
    for (const page of pages) {
      const tasks = page.tasks ?? [];
      await this.unitOfWork.Social.upsertPage({
        accountId,
        provider: 'FACEBOOK',
        providerPageId: page.id,
        name: page.name,
        username: page.username ?? null,
        category: page.category ?? null,
        pictureUrl: page.picture?.data?.url ?? null,
        accessTokenCipher: encryptToken(page.access_token),
        tasks,
        status: ConnectionStatus.CONNECTED,
        // Without CREATE_CONTENT the Page cannot be published to: kept, but disabled.
        isActive: tasks.includes('CREATE_CONTENT'),
      });
    }
  }
}
