import { AutoPostRule, ContentItem } from '@prisma/client';

export interface RuleMatchResult {
  matched: boolean;
  reason: string;
}

function normalise(values: string[]): string[] {
  return values.map((value) => value.trim().toLowerCase()).filter(Boolean);
}

export function matchRule(rule: AutoPostRule, content: ContentItem): RuleMatchResult {
  if (!rule.enabled) return { matched: false, reason: 'Rule is disabled' };

  if (rule.contentTypes.length > 0 && !rule.contentTypes.includes(content.type)) {
    return { matched: false, reason: `Content type ${content.type} is not targeted` };
  }

  const contentTerms = new Set(normalise([...content.categories, ...content.tags]));
  const haystack = [content.title, content.summary ?? '', content.bodyText ?? ''].join(' ').toLowerCase();

  // Exclusions always win.
  for (const keyword of normalise(rule.keywordExclude)) {
    if (haystack.includes(keyword)) return { matched: false, reason: `Excluded keyword "${keyword}" found` };
  }

  const categories = normalise(rule.categories);
  const keywords = normalise(rule.keywordInclude);
  if (categories.length === 0 && keywords.length === 0) return { matched: true, reason: 'No filters set - matches all content' };

  const categoryHits = categories.filter((category) => contentTerms.has(category));
  const keywordHits = keywords.filter((keyword) => haystack.includes(keyword));

  if (rule.matchMode === 'ALL') {
    const allCategories = categories.length === 0 || categoryHits.length === categories.length;
    const allKeywords = keywords.length === 0 || keywordHits.length === keywords.length;
    return allCategories && allKeywords
      ? { matched: true, reason: 'All categories and keywords matched' }
      : { matched: false, reason: 'Not every category/keyword matched (ALL mode)' };
  }

  return categoryHits.length > 0 || keywordHits.length > 0
    ? { matched: true, reason: `Matched ${[...categoryHits, ...keywordHits].slice(0, 5).join(', ')}` }
    : { matched: false, reason: 'No category or keyword matched' };
}

/** Enabled rules that match, lowest priority number first. */
export function selectMatchingRules(rules: AutoPostRule[], content: ContentItem): AutoPostRule[] {
  return rules
    .filter((rule) => matchRule(rule, content).matched)
    .sort((a, b) => a.priority - b.priority || a.createdAt.getTime() - b.createdAt.getTime());
}
