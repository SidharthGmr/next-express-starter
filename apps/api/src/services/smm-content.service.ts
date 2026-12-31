import { ConnectionStatus, ContentItem, ContentStatus, SmmPostStatus } from '@prisma/client';
import { inject, injectable } from 'inversify';
import { TYPES } from '../config/ioc.types';
import env from '../config/env';
import logger from '../utils/logger';
import CustomError from '../exceptions/custom-error';
import NotFoundError from '../exceptions/not-found-error';
import { ContentFilterParams, ContentItemDto, IngestContentModel, ListResponseDto } from '@pms/types';
import { extractFromUrl } from '../utils/smm/content-extractor';
import { selectMatchingRules } from '../utils/smm/rule-matcher';
import { addMinutes, nextOccurrenceOfTime, renderTemplate, truncateWords } from '../utils/smm/text.util';
import { processContentDedupeKey, publishDedupeKey, SMM_PROCESS_CONTENT_JOB, SMM_PUBLISH_JOB } from '../utils/smm/smm-jobs';
import type { AutoPostRuleRow } from '../repository/interfaces/ismm-rule.repository';
import type IUnitOfWork from '../repository/interfaces/iunitofwork.repository';
import { ISmmContentService } from './interfaces/Ismm-content.service';

export { SMM_PROCESS_CONTENT_JOB };

@injectable()
export class SmmContentService implements ISmmContentService {
  constructor(@inject(TYPES.IUnitOfWork) private unitOfWork: IUnitOfWork) {}

  async getAll(filters?: ContentFilterParams): Promise<ListResponseDto<ContentItemDto>> {
    return this.unitOfWork.SmmContent.findAll(filters);
  }

  async getById(id: string): Promise<ContentItemDto> {
    const item = await this.unitOfWork.SmmContent.findById(id);
    if (!item) throw new NotFoundError('Content item not found');
    return item;
  }

  async ingest(model: IngestContentModel, source: 'WEBHOOK' | 'MANUAL'): Promise<ContentItemDto> {
    const url = model.url.trim();
    let title = model.title?.trim() || null;
    let summary = model.summary?.trim() || null;
    let imageUrl = model.imageUrl ?? null;
    let author = model.author ?? null;
    let tags = model.tags ?? [];
    let publishedAt = model.publishedAt ? new Date(model.publishedAt) : null;
    let bodyText: string | null = null;

    if (model.enrich !== false && (!title || !summary || !imageUrl)) {
      const extracted = await extractFromUrl(url);
      if (extracted) {
        title = title ?? extracted.title;
        summary = summary ?? extracted.summary;
        imageUrl = imageUrl ?? extracted.imageUrl;
        author = author ?? extracted.author;
        publishedAt = publishedAt ?? extracted.publishedAt;
        if (tags.length === 0) tags = extracted.tags;
        bodyText = extracted.bodyText;
      }
    }
    if (!title) throw new CustomError('A title is required (none given and none could be extracted from the URL)', 400);

    const existing = await this.unitOfWork.SmmContent.findByUrl(url);
    let itemId: string;
    if (existing) {
      await this.unitOfWork.SmmContent.update(existing.id, {
        type: model.type ?? existing.type,
        title,
        summary: summary ?? existing.summary,
        imageUrl: imageUrl ?? existing.imageUrl,
        author: author ?? existing.author,
        categories: model.categories ?? existing.categories,
        tags: tags.length > 0 ? tags : existing.tags,
        publishedAt: publishedAt ?? existing.publishedAt,
        ...(bodyText !== null && { bodyText }),
        externalId: model.externalId ?? existing.externalId,
        status: ContentStatus.PENDING,
        skipReason: null,
        processedAt: null,
      });
      itemId = existing.id;
    } else {
      const created = await this.unitOfWork.SmmContent.create({
        type: model.type ?? 'BLOG',
        title,
        url,
        summary,
        imageUrl,
        author,
        categories: model.categories ?? [],
        tags,
        bodyText,
        publishedAt: publishedAt ?? new Date(),
        source,
        externalId: model.externalId ?? null,
      });
      itemId = created.id;
    }

    await this.enqueueProcess(itemId);
    return this.getById(itemId);
  }

  async reprocess(id: string): Promise<ContentItemDto> {
    const item = await this.unitOfWork.SmmContent.getRow(id);
    if (!item) throw new NotFoundError('Content item not found');
    await this.unitOfWork.SmmContent.update(id, { status: ContentStatus.PENDING, skipReason: null, processedAt: null });
    await this.enqueueProcess(id);
    return this.getById(id);
  }

  async processContent(contentItemId: string): Promise<void> {
    const content = await this.unitOfWork.SmmContent.getRow(contentItemId);
    if (!content) return;
    if (content.status !== ContentStatus.PENDING) return;

    if (!env.SMM_AUTO_POST_ENABLED) {
      await this.markSkipped(contentItemId, 'Auto-posting is disabled (SMM_AUTO_POST_ENABLED=false)');
      return;
    }

    const rules = await this.unitOfWork.SmmRule.findEnabledWithTargets();
    const matching = selectMatchingRules(rules, content) as AutoPostRuleRow[];
    if (matching.length === 0) {
      await this.markSkipped(contentItemId, 'No enabled rule matched this content');
      return;
    }

    let created = 0;
    const reasons: string[] = [];
    for (const rule of matching) {
      try {
        const postId = await this.createPostFromRule(rule, content);
        if (postId) created++;
        else reasons.push(`${rule.name}: no publishable Pages`);
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        logger.error('smm.content.rule_failed', { contentItemId, ruleId: rule.id, error: message });
        reasons.push(`${rule.name}: ${message}`);
      }
    }

    if (created > 0) {
      await this.unitOfWork.SmmContent.update(contentItemId, { status: ContentStatus.PROCESSED, processedAt: new Date(), skipReason: null });
    } else {
      await this.markSkipped(contentItemId, reasons.join('; ').slice(0, 500) || 'No post could be created');
    }
  }

  private async createPostFromRule(rule: AutoPostRuleRow, content: ContentItem): Promise<string | null> {
    const idempotencyKey = `rule:${rule.id}:content:${content.id}`;
    const already = await this.unitOfWork.SmmPost.findIdByIdempotencyKey(idempotencyKey);
    if (already) return already;

    const pageIds = rule.targets
      .filter((target) => target.page.status === ConnectionStatus.CONNECTED && target.page.isActive)
      .map((target) => target.page.id);
    if (pageIds.length === 0) return null;

    if (!rule.createdById) {
      throw new Error('Rule has no owner (its creator was deleted) - edit and resave the rule');
    }

    const caption = renderTemplate(rule.captionTemplate, {
      title: content.title,
      summary: content.summary ? truncateWords(content.summary, 400) : '',
      url: content.url,
      author: content.author ?? '',
      category: content.categories[0] ?? '',
      type: content.type,
      date: content.publishedAt.toISOString().slice(0, 10),
    });

    const { status, scheduledAt } = this.resolveSchedule(rule);

    const postId = await this.unitOfWork.SmmPost.create({
      title: truncateWords(content.title, 200),
      caption,
      hashtags: rule.hashtags,
      linkUrl: rule.includeLink ? content.url : null,
      images: rule.useFeaturedImage && content.imageUrl ? [content.imageUrl] : [],
      status,
      scheduledAt,
      timezone: rule.timezone,
      createdById: rule.createdById,
      pageIds,
      source: 'AUTO_RULE',
      idempotencyKey,
      contentItemId: content.id,
      ruleId: rule.id,
    });

    if (status === SmmPostStatus.SCHEDULED && scheduledAt) {
      await this.unitOfWork.Job.enqueue(SMM_PUBLISH_JOB, { postId }, { runAt: scheduledAt, priority: 50, dedupeKey: publishDedupeKey(postId) });
    }
    await this.unitOfWork.SmmRule.markTriggered(rule.id);
    logger.info('smm.content.post_created', { contentItemId: content.id, ruleId: rule.id, postId, status });
    return postId;
  }

  private resolveSchedule(rule: AutoPostRuleRow): { status: SmmPostStatus; scheduledAt: Date | null } {
    if (rule.requireApproval) return { status: SmmPostStatus.DRAFT, scheduledAt: null };
    switch (rule.scheduleStrategy) {
      case 'DELAY':
        return { status: SmmPostStatus.SCHEDULED, scheduledAt: addMinutes(new Date(), Math.max(rule.delayMinutes ?? 1, 1)) };
      case 'FIXED_TIME':
        return { status: SmmPostStatus.SCHEDULED, scheduledAt: nextOccurrenceOfTime(rule.fixedTimeOfDay ?? '09:00', rule.timezone) };
      default:
        return { status: SmmPostStatus.SCHEDULED, scheduledAt: addMinutes(new Date(), 1) };
    }
  }

  private async markSkipped(contentItemId: string, reason: string): Promise<void> {
    await this.unitOfWork.SmmContent.update(contentItemId, { status: ContentStatus.SKIPPED, skipReason: reason, processedAt: new Date() });
  }

  private async enqueueProcess(contentItemId: string): Promise<void> {
    await this.unitOfWork.Job.enqueue(SMM_PROCESS_CONTENT_JOB, { contentItemId }, { priority: 40, dedupeKey: processContentDedupeKey(contentItemId) });
  }
}
