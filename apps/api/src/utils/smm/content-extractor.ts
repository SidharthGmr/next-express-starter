import logger from '../logger';

export interface ExtractedContent {
  title: string | null;
  summary: string | null;
  imageUrl: string | null;
  author: string | null;
  publishedAt: Date | null;
  tags: string[];
  bodyText: string | null;
}

const MAX_BYTES = 1_500_000;
const PRIVATE_HOST = /^(localhost|127\.|0\.|10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.|\[::1\])/i;

function decodeEntities(text: string): string {
  return text
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .trim();
}

function metaContent(html: string, key: string): string | null {
  const attr = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const patterns = [
    new RegExp(`<meta[^>]+(?:property|name)=["']${attr}["'][^>]*?content=["']([^"']*)["']`, 'i'),
    new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]*?(?:property|name)=["']${attr}["']`, 'i'),
  ];
  for (const pattern of patterns) {
    const match = pattern.exec(html);
    if (match?.[1]) return decodeEntities(match[1]);
  }
  return null;
}

function metaContentAll(html: string, key: string): string[] {
  const attr = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pattern = new RegExp(`<meta[^>]+(?:property|name)=["']${attr}["'][^>]*?content=["']([^"']*)["']`, 'gi');
  const values: string[] = [];
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(html)) !== null) {
    if (match[1]) values.push(decodeEntities(match[1]));
  }
  return values;
}

function stripToText(html: string): string {
  return decodeEntities(
    html
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
  );
}

/** Best-effort OpenGraph/meta extraction. Refuses private hosts (SSRF). */
export async function extractFromUrl(url: string, timeoutMs = 15_000): Promise<ExtractedContent | null> {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return null;
  }
  if (!/^https?:$/.test(parsed.protocol) || PRIVATE_HOST.test(parsed.hostname)) return null;

  try {
    const response = await fetch(parsed.toString(), {
      redirect: 'follow',
      signal: AbortSignal.timeout(timeoutMs),
      headers: { accept: 'text/html,application/xhtml+xml', 'user-agent': 'Mozilla/5.0 (compatible; SmmContentBot/1.0)' },
    });
    if (!response.ok) return null;
    const html = (await response.text()).slice(0, MAX_BYTES);

    const titleTag = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html);
    const publishedRaw = metaContent(html, 'article:published_time') ?? metaContent(html, 'og:updated_time');
    const publishedAt = publishedRaw ? new Date(publishedRaw) : null;

    const bodyMatch = /<body[\s\S]*?>([\s\S]*)<\/body>/i.exec(html);
    const bodyText = bodyMatch?.[1] ? stripToText(bodyMatch[1]).slice(0, 20_000) : null;

    return {
      title: metaContent(html, 'og:title') ?? (titleTag?.[1] ? decodeEntities(titleTag[1]) : null),
      summary: metaContent(html, 'og:description') ?? metaContent(html, 'description'),
      imageUrl: metaContent(html, 'og:image'),
      author: metaContent(html, 'author') ?? metaContent(html, 'article:author'),
      publishedAt: publishedAt && !Number.isNaN(publishedAt.getTime()) ? publishedAt : null,
      tags: metaContentAll(html, 'article:tag'),
      bodyText,
    };
  } catch (error) {
    logger.warn('smm.content.extract_failed', { url: parsed.origin + parsed.pathname, error: error instanceof Error ? error.message : String(error) });
    return null;
  }
}
