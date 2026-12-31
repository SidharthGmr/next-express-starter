import { AutoPostRule, AutoPostRuleTarget, Prisma, SocialPage } from '@prisma/client';
import { AutoPostRuleDto } from '@pms/types';

export type AutoPostRuleRow = AutoPostRule & {
  targets: (AutoPostRuleTarget & { page: Pick<SocialPage, 'id' | 'name' | 'pictureUrl' | 'status' | 'isActive'> })[];
};

export interface ISmmRuleRepository {
  findAll(): Promise<AutoPostRuleDto[]>;
  findById(id: string): Promise<AutoPostRuleDto | null>;
  getRow(id: string): Promise<AutoPostRuleRow | null>;
  findEnabledWithTargets(): Promise<AutoPostRuleRow[]>;
  create(data: Prisma.AutoPostRuleUncheckedCreateInput, pageIds: string[]): Promise<string>;
  update(id: string, data: Prisma.AutoPostRuleUncheckedUpdateInput, pageIds?: string[]): Promise<void>;
  delete(id: string): Promise<void>;
  markTriggered(id: string): Promise<void>;
  count(): Promise<{ total: number; enabled: number }>;
}
