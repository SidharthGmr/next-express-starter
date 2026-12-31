import { inject, injectable } from 'inversify';
import { TYPES } from '../config/ioc.types';
import CustomError from '../exceptions/custom-error';
import NotFoundError from '../exceptions/not-found-error';
import { AutoPostRuleDto, CreateAutoPostRuleModel, UpdateAutoPostRuleModel } from '@pms/types';
import type IUnitOfWork from '../repository/interfaces/iunitofwork.repository';
import { ISmmRuleService } from './interfaces/Ismm-rule.service';

@injectable()
export class SmmRuleService implements ISmmRuleService {
  constructor(@inject(TYPES.IUnitOfWork) private unitOfWork: IUnitOfWork) {}

  async getAll(): Promise<AutoPostRuleDto[]> {
    return this.unitOfWork.SmmRule.findAll();
  }

  async getById(id: string): Promise<AutoPostRuleDto> {
    const rule = await this.unitOfWork.SmmRule.findById(id);
    if (!rule) throw new NotFoundError('Rule not found');
    return rule;
  }

  async create(model: CreateAutoPostRuleModel, userId: string): Promise<AutoPostRuleDto> {
    await this.assertPagesExist(model.pageIds);
    const id = await this.unitOfWork.SmmRule.create(
      {
        name: model.name,
        description: model.description ?? null,
        enabled: model.enabled ?? true,
        priority: model.priority ?? 100,
        contentTypes: model.contentTypes ?? [],
        categories: model.categories ?? [],
        keywordInclude: model.keywordInclude ?? [],
        keywordExclude: model.keywordExclude ?? [],
        matchMode: model.matchMode ?? 'ANY',
        captionTemplate: model.captionTemplate ?? '{{title}}',
        hashtags: model.hashtags ?? [],
        includeLink: model.includeLink ?? true,
        useFeaturedImage: model.useFeaturedImage ?? true,
        scheduleStrategy: model.scheduleStrategy ?? 'IMMEDIATE',
        delayMinutes: model.delayMinutes ?? null,
        fixedTimeOfDay: model.fixedTimeOfDay ?? null,
        timezone: model.timezone ?? 'UTC',
        requireApproval: model.requireApproval ?? false,
        createdById: userId,
      },
      model.pageIds
    );
    return this.getById(id);
  }

  async update(id: string, model: UpdateAutoPostRuleModel): Promise<AutoPostRuleDto> {
    const existing = await this.unitOfWork.SmmRule.getRow(id);
    if (!existing) throw new NotFoundError('Rule not found');
    if (model.pageIds) {
      if (model.pageIds.length === 0) throw new CustomError('A rule needs at least one target Page', 400);
      await this.assertPagesExist(model.pageIds);
    }

    await this.unitOfWork.SmmRule.update(
      id,
      {
        ...(model.name !== undefined && { name: model.name }),
        ...(model.description !== undefined && { description: model.description ?? null }),
        ...(model.enabled !== undefined && { enabled: model.enabled }),
        ...(model.priority !== undefined && { priority: model.priority }),
        ...(model.contentTypes !== undefined && { contentTypes: model.contentTypes }),
        ...(model.categories !== undefined && { categories: model.categories }),
        ...(model.keywordInclude !== undefined && { keywordInclude: model.keywordInclude }),
        ...(model.keywordExclude !== undefined && { keywordExclude: model.keywordExclude }),
        ...(model.matchMode !== undefined && { matchMode: model.matchMode }),
        ...(model.captionTemplate !== undefined && { captionTemplate: model.captionTemplate }),
        ...(model.hashtags !== undefined && { hashtags: model.hashtags }),
        ...(model.includeLink !== undefined && { includeLink: model.includeLink }),
        ...(model.useFeaturedImage !== undefined && { useFeaturedImage: model.useFeaturedImage }),
        ...(model.scheduleStrategy !== undefined && { scheduleStrategy: model.scheduleStrategy }),
        ...(model.delayMinutes !== undefined && { delayMinutes: model.delayMinutes ?? null }),
        ...(model.fixedTimeOfDay !== undefined && { fixedTimeOfDay: model.fixedTimeOfDay ?? null }),
        ...(model.timezone !== undefined && { timezone: model.timezone }),
        ...(model.requireApproval !== undefined && { requireApproval: model.requireApproval }),
      },
      model.pageIds
    );
    return this.getById(id);
  }

  async delete(id: string): Promise<void> {
    const existing = await this.unitOfWork.SmmRule.getRow(id);
    if (!existing) throw new NotFoundError('Rule not found');
    await this.unitOfWork.SmmRule.delete(id);
  }

  private async assertPagesExist(pageIds: string[]): Promise<void> {
    const pages = await this.unitOfWork.Social.findPages();
    const known = new Set(pages.map((page) => page.id));
    if (pageIds.some((pageId) => !known.has(pageId))) {
      throw new CustomError('One or more selected Pages do not exist', 400);
    }
  }
}
