import { ConnectionStatus, OAuthState, Prisma, SocialAccount, SocialPage } from '@prisma/client';
import prisma from '../config/prisma';
import { SocialAccountDto, SocialPageDto } from '@pms/types';
import { ISocialRepository } from './interfaces/isocial.repository';

// The DTO mappers are the privacy boundary: accessTokenCipher never leaves them.
export class SocialRepository implements ISocialRepository {
  async createOAuthState(data: { state: string; userId: string; redirectTo?: string | null; expiresAt: Date }): Promise<OAuthState> {
    return prisma.oAuthState.create({
      data: {
        state: data.state,
        userId: data.userId,
        redirectTo: data.redirectTo ?? null,
        expiresAt: data.expiresAt,
      },
    });
  }

  // Atomic consume: a replayed callback with the same state loses the race.
  async consumeOAuthState(state: string): Promise<OAuthState | null> {
    const updated = await prisma.oAuthState.updateMany({
      where: { state, consumedAt: null, expiresAt: { gt: new Date() } },
      data: { consumedAt: new Date() },
    });
    if (updated.count === 0) return null;
    return prisma.oAuthState.findUnique({ where: { state } });
  }

  async purgeExpiredOAuthStates(): Promise<number> {
    const result = await prisma.oAuthState.deleteMany({ where: { expiresAt: { lt: new Date() } } });
    return result.count;
  }

  async upsertAccount(data: {
    provider: 'FACEBOOK';
    providerUserId: string;
    displayName: string;
    email?: string | null;
    avatarUrl?: string | null;
    accessTokenCipher: string;
    tokenExpiresAt?: Date | null;
    scopes: string[];
    connectedById?: string | null;
  }): Promise<SocialAccount> {
    const shared = {
      displayName: data.displayName,
      email: data.email ?? null,
      avatarUrl: data.avatarUrl ?? null,
      accessTokenCipher: data.accessTokenCipher,
      tokenExpiresAt: data.tokenExpiresAt ?? null,
      scopes: data.scopes,
      status: ConnectionStatus.CONNECTED,
      lastValidatedAt: new Date(),
      lastErrorMessage: null,
    };
    return prisma.socialAccount.upsert({
      where: { provider_providerUserId: { provider: data.provider, providerUserId: data.providerUserId } },
      create: {
        provider: data.provider,
        providerUserId: data.providerUserId,
        connectedById: data.connectedById ?? null,
        ...shared,
      },
      update: { ...shared, connectedById: data.connectedById ?? null },
    });
  }

  async findAccounts(): Promise<SocialAccountDto[]> {
    const rows = await prisma.socialAccount.findMany({
      include: { pages: { orderBy: { name: 'asc' } } },
      orderBy: { createdAt: 'desc' },
    });
    return rows.map((row) => this.toAccountDto(row));
  }

  async getAccountRow(id: string): Promise<SocialAccount | null> {
    return prisma.socialAccount.findUnique({ where: { id } });
  }

  async updateAccount(id: string, data: Prisma.SocialAccountUpdateInput): Promise<SocialAccount> {
    return prisma.socialAccount.update({ where: { id }, data });
  }

  async deleteAccount(id: string): Promise<void> {
    await prisma.socialAccount.delete({ where: { id } });
  }

  async upsertPage(data: {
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
  }): Promise<SocialPage> {
    const shared = {
      name: data.name,
      username: data.username ?? null,
      category: data.category ?? null,
      pictureUrl: data.pictureUrl ?? null,
      accessTokenCipher: data.accessTokenCipher,
      tasks: data.tasks,
      status: data.status,
      lastValidatedAt: new Date(),
      lastErrorMessage: null,
    };
    return prisma.socialPage.upsert({
      where: { provider_providerPageId: { provider: data.provider, providerPageId: data.providerPageId } },
      create: {
        accountId: data.accountId,
        provider: data.provider,
        providerPageId: data.providerPageId,
        isActive: data.isActive ?? true,
        ...shared,
      },
      // isActive only on create: a re-sync must not re-enable a Page the user turned off.
      update: { ...shared, accountId: data.accountId },
    });
  }

  async findPages(accountId?: string): Promise<SocialPageDto[]> {
    const rows = await prisma.socialPage.findMany({
      ...(accountId !== undefined && { where: { accountId } }),
      orderBy: { name: 'asc' },
    });
    return rows.map((row) => this.toPageDto(row));
  }

  async getPageRow(id: string): Promise<(SocialPage & { account: SocialAccount }) | null> {
    return prisma.socialPage.findUnique({ where: { id }, include: { account: true } });
  }

  async updatePage(id: string, data: Prisma.SocialPageUpdateInput): Promise<SocialPage> {
    return prisma.socialPage.update({ where: { id }, data });
  }

  async markAccountStatus(accountId: string, status: ConnectionStatus, errorMessage?: string): Promise<void> {
    await prisma.$transaction([
      prisma.socialAccount.update({
        where: { id: accountId },
        data: { status, lastErrorMessage: errorMessage ?? null },
      }),
      prisma.socialPage.updateMany({
        where: { accountId },
        data: { status, lastErrorMessage: errorMessage ?? null },
      }),
    ]);
  }

  async countPages(): Promise<{ total: number; active: number; needsReconnect: number }> {
    const [total, active, needsReconnect] = await Promise.all([
      prisma.socialPage.count(),
      prisma.socialPage.count({ where: { status: ConnectionStatus.CONNECTED, isActive: true } }),
      prisma.socialPage.count({ where: { status: { in: [ConnectionStatus.TOKEN_EXPIRED, ConnectionStatus.ERROR] } } }),
    ]);
    return { total, active, needsReconnect };
  }

  async countAccounts(): Promise<number> {
    return prisma.socialAccount.count();
  }

  toAccountDto(row: SocialAccount & { pages?: SocialPage[] }): SocialAccountDto {
    return {
      id: row.id,
      provider: row.provider,
      providerUserId: row.providerUserId,
      displayName: row.displayName,
      email: row.email,
      avatarUrl: row.avatarUrl,
      tokenExpiresAt: row.tokenExpiresAt,
      scopes: row.scopes,
      status: row.status,
      lastValidatedAt: row.lastValidatedAt,
      lastErrorMessage: row.lastErrorMessage,
      connectedById: row.connectedById,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
      ...(row.pages !== undefined && { pages: row.pages.map((page) => this.toPageDto(page)) }),
    };
  }

  toPageDto(row: SocialPage): SocialPageDto {
    return {
      id: row.id,
      accountId: row.accountId,
      provider: row.provider,
      providerPageId: row.providerPageId,
      name: row.name,
      username: row.username,
      category: row.category,
      pictureUrl: row.pictureUrl,
      tasks: row.tasks,
      canPublish: row.status === ConnectionStatus.CONNECTED && row.isActive && row.tasks.includes('CREATE_CONTENT'),
      status: row.status,
      isActive: row.isActive,
      lastValidatedAt: row.lastValidatedAt,
      lastPublishedAt: row.lastPublishedAt,
      lastErrorMessage: row.lastErrorMessage,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  }
}
