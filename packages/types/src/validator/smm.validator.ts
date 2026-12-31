import { z } from 'zod';

/**
 * Mirrors Meta's own publish constraints so a post that cannot publish fails at
 * the form, not at the first Graph call: max 10 images, and a post must carry a
 * caption or a link. Image entries must be absolute URLs - Meta fetches the
 * bytes itself, so a relative path can never work.
 */
export const smmPostFields = z.object({
  title: z.string().trim().min(1, 'Title is required').max(200, 'Title is too long'),
  caption: z.string().trim().max(5000, 'Caption is too long').default(''),
  hashtags: z
    .array(
      z
        .string()
        .trim()
        .min(1)
        .max(100)
        .transform((tag) => (tag.startsWith('#') ? tag : `#${tag}`))
    )
    .max(30, 'Too many hashtags')
    .default([]),
  linkUrl: z
    .string()
    .trim()
    .url('Link must be a valid URL')
    .nullish()
    .or(z.literal('').transform(() => null)),
  images: z.array(z.string().trim().url('Each image must be a public URL')).max(10, 'Facebook accepts at most 10 images per post').default([]),
  pageIds: z.array(z.string().uuid('Invalid page id')).min(1, 'Select at least one Page'),
  scheduledAt: z
    .string()
    .datetime({ offset: true, message: 'scheduledAt must be an ISO datetime' })
    .nullish()
    .or(z.literal('').transform(() => null)),
  timezone: z.string().trim().max(64).default('UTC'),
});

const requireContent = (data: { caption?: string; linkUrl?: string | null; images?: string[] }) =>
  Boolean((data.caption && data.caption.trim().length > 0) || data.linkUrl || (data.images && data.images.length > 0));

export const smmPostValidator = z.object({
  body: smmPostFields.refine(requireContent, {
    message: 'A post needs a caption, a link or at least one image',
    path: ['caption'],
  }),
});

export const updateSmmPostValidator = z.object({ body: smmPostFields.partial() });

export const scheduleSmmPostValidator = z.object({
  body: z.object({
    scheduledAt: z.string().datetime({ offset: true, message: 'scheduledAt must be an ISO datetime' }),
    timezone: z.string().trim().max(64).optional(),
  }),
});

export const retrySmmPostValidator = z.object({
  body: z.object({ targetIds: z.array(z.string().uuid()).optional() }).optional(),
});

export const updateSocialPageActiveValidator = z.object({
  body: z.object({ isActive: z.boolean() }),
});

const tagList = z
  .array(z.string().trim().min(1).max(100))
  .max(50)
  .default([]);

export const autoPostRuleFields = z.object({
  name: z.string().trim().min(1, 'Name is required').max(120, 'Name is too long'),
  description: z
    .string()
    .trim()
    .max(500)
    .nullish()
    .or(z.literal('').transform(() => null)),
  enabled: z.boolean().default(true),
  priority: z.coerce.number().int().min(0).max(10_000).default(100),
  contentTypes: z.array(z.enum(['BLOG', 'RESOURCE'])).default([]),
  categories: tagList,
  keywordInclude: tagList,
  keywordExclude: tagList,
  matchMode: z.enum(['ANY', 'ALL']).default('ANY'),
  captionTemplate: z.string().trim().min(1, 'Caption template is required').max(5000).default('{{title}}'),
  hashtags: z
    .array(
      z
        .string()
        .trim()
        .min(1)
        .max(100)
        .transform((tag) => (tag.startsWith('#') ? tag : `#${tag}`))
    )
    .max(30)
    .default([]),
  includeLink: z.boolean().default(true),
  useFeaturedImage: z.boolean().default(true),
  scheduleStrategy: z.enum(['IMMEDIATE', 'DELAY', 'FIXED_TIME']).default('IMMEDIATE'),
  delayMinutes: z.coerce.number().int().min(1).max(60 * 24 * 30).nullish(),
  fixedTimeOfDay: z
    .string()
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Use HH:mm, e.g. 09:30')
    .nullish()
    .or(z.literal('').transform(() => null)),
  timezone: z.string().trim().max(64).default('UTC'),
  requireApproval: z.boolean().default(false),
  pageIds: z.array(z.string().uuid('Invalid page id')).min(1, 'Select at least one Page'),
});

export const autoPostRuleValidator = z.object({
  body: autoPostRuleFields.refine((data) => data.scheduleStrategy !== 'FIXED_TIME' || Boolean(data.fixedTimeOfDay), {
    message: 'A fixed-time rule needs a time of day',
    path: ['fixedTimeOfDay'],
  }),
});

export const updateAutoPostRuleValidator = z.object({ body: autoPostRuleFields.partial() });

export const ingestContentValidator = z.object({
  body: z.object({
    type: z.enum(['BLOG', 'RESOURCE']).default('BLOG'),
    url: z.string().trim().url('A valid URL is required'),
    title: z.string().trim().min(1).max(300).optional(),
    summary: z.string().trim().max(2000).optional(),
    imageUrl: z.string().trim().url().optional(),
    author: z.string().trim().max(120).optional(),
    categories: tagList.optional(),
    tags: tagList.optional(),
    publishedAt: z.string().datetime({ offset: true }).optional(),
    externalId: z.string().trim().max(200).optional(),
    enrich: z.boolean().optional(),
  }),
});
