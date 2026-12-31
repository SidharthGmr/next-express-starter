import { ConnectionStatus, OAuthState, Prisma, SocialAccount, SocialPage } from '@prisma/client';
import { SocialAccountDto, SocialPageDto } from '@pms/types';

/**
 * Accounts, Pages and OAuth states for the SMM feature.
 *
 * Row methods return Prisma rows WITH `accessTokenCipher` and exist only for
 * the token/publish machinery. DTO methods strip the cipher and are the only
 * shapes that ever leave the API.
 */
export interface ISocialRepository {
  // --- OAuth state (CSRF/replay guard) ---
  createOAuthState(data: { state: string; userId: string; redirectTo?: string | null; expiresAt: Date }): Promise<OAuthState>;
  /** Single-use consume: returns the row only if unconsumed, unexpired and owned by `userId` expectations are checked by the caller. */
  consumeOAuthState(state: string): Promise<OAuthState | null>;
  purgeExpiredOAuthStates(): Promise<number>;

  // --- Accounts ---
  upsertAccount(data: {
    provider: 'FACEBOOK';
    providerUserId: string;
    displayName: string;
    email?: string | null;
    avatarUrl?: string | null;
    accessTokenCipher: string;
    tokenExpiresAt?: Date | null;
    scopes: string[];
    connectedById?: string | null;
  }): Promise<SocialAccount>;
  findAccounts(): Promise<SocialAccountDto[]>;
  getAccountRow(id: string): Promise<SocialAccount | null>;
  updateAccount(id: string, data: Prisma.SocialAccountUpdateInput): Promise<SocialAccount>;
  deleteAccount(id: string): Promise<void>;

  // --- Pages ---
  upsertPage(data: {
    accountId: string;
    provider: 'FACEBOOK';
    providerPageId: string;
    name: string;
    username?: string | null;
    category?: string | null;
    pictureUrl?: string | null;
    accessTokenCipher: string;
    tasks: string[];
    status: ConnectionStatus;
    isActive?: boolean;
  }): Promise<SocialPage>;
  findPages(accountId?: string): Promise<SocialPageDto[]>;
  getPageRow(id: string): Promise<(SocialPage & { account: SocialAccount }) | null>;
  updatePage(id: string, data: Prisma.SocialPageUpdateInput): Promise<SocialPage>;
  /** Flip an account and every Page under it to `status` (token death cascades). */
  markAccountStatus(accountId: string, status: ConnectionStatus, errorMessage?: string): Promise<void>;
  countPages(): Promise<{ total: number; active: number; needsReconnect: number }>;
  countAccounts(): Promise<number>;

  toAccountDto(row: SocialAccount & { pages?: SocialPage[] }): SocialAccountDto;
  toPageDto(row: SocialPage): SocialPageDto;
}
