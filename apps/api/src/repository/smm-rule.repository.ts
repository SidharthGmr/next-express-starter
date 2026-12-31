import { Prisma } from '@prisma/client';
import prisma from '../config/prisma';
import { AutoPostRuleDto } from '@pms/types';
import { AutoPostRuleRow, ISmmRuleRepository } from './interfaces/ismm-rule.repository';

const ruleInclude = {
  targets: { include: { page: { select: { id: true, name: true, pictureUrl: true, status: true, isActive: true } } } },
};

function toDto(row: AutoPostRuleRow): AutoPostRuleDto {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    enabled: row.enabled,
    priority: row.priority,
    contentTypes: row.contentTypes,
    categories: row.categories,
    keywordInclude: row.keywordInclude,
    keywordExclude: row.keywordExclude,
    matchMode: row.matchMode,
    captionTemplate: row.captionTemplate,
    hashtags: row.hashtags,
    includeLink: row.includeLink,
    useFeaturedImage: row.useFeaturedImage,
    scheduleStrategy: row.scheduleStrategy,
    delayMinutes: row.delayMinutes,
    fixedTimeOfDay: row.fixedTimeOfDay,
    timezone: row.timezone,
    requireApproval: row.requireApproval,
    lastTriggeredAt: row.lastTriggeredAt,
    triggerCount: row.triggerCount,
    createdById: row.createdById,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    targets: row.targets.map((target) => ({
      id: target.page.id,
      name: target.page.name,
      pictureUrl: target.page.pictureUrl,
      status: target.page.status,
      isActive: target.page.isActive,
    })),
  };
}

export class SmmRuleRepository implements ISmmRuleRepository {
  async findAll(): Promise<AutoPostRuleDto[]> {
    const rows = await prisma.autoPostRule.findMany({ include: ruleInclude, orderBy: [{ priority: 'asc' }, { createdAt: 'asc' }] });
    return rows.map(toDto);
  }

  async findById(id: string): Promise<AutoPostRuleDto | null> {
    const row = await prisma.autoPostRule.findUnique({ where: { id }, include: ruleInclude });
    return row ? toDto(row) : null;
  }

  async getRow(id: string): Promise<AutoPostRuleRow | null> {
    return prisma.autoPostRule.findUnique({ where: { id }, include: ruleInclude });
  }

  async findEnabledWithTargets(): Promise<AutoPostRuleRow[]> {
    return prisma.autoPostRule.findMany({ where: { enabled: true }, include: ruleInclude, orderBy: [{ priority: 'asc' }, { createdAt: 'asc' }] });
  }

  async create(data: Prisma.AutoPostRuleUncheckedCreateInput, pageIds: string[]): Promise<string> {
    const created = await prisma.autoPostRule.create({
      data: { ...data, targets: { create: pageIds.map((pageId) => ({ pageId })) } },
      select: { id: true },
    });
    return created.id;
  }

  async update(id: string, data: Prisma.AutoPostRuleUncheckedUpdateInput, pageIds?: string[]): Promise<void> {
    await prisma.$transaction(async (tx) => {
      await tx.autoPostRule.update({ where: { id }, data });
      if (pageIds) {
        await tx.autoPostRuleTarget.deleteMany({ where: { ruleId: id, pageId: { notIn: pageIds } } });
        const existing = await tx.autoPostRuleTarget.findMany({ where: { ruleId: id }, select: { pageId: true } });
        const existingIds = new Set(existing.map((target) => target.pageId));
        const toAdd = pageIds.filter((pageId) => !existingIds.has(pageId));
        if (toAdd.length > 0) await tx.autoPostRuleTarget.createMany({ data: toAdd.map((pageId) => ({ ruleId: id, pageId })) });
      }
    });
  }

  async delete(id: string): Promise<void> {
    await prisma.autoPostRule.delete({ where: { id } });
  }

  async markTriggered(id: string): Promise<void> {
    await prisma.autoPostRule.update({ where: { id }, data: { lastTriggeredAt: new Date(), triggerCount: { increment: 1 } } });
  }

  async count(): Promise<{ total: number; enabled: number }> {
    const [total, enabled] = await Promise.all([prisma.autoPostRule.count(), prisma.autoPostRule.count({ where: { enabled: true } })]);
    return { total, enabled };
  }
}
