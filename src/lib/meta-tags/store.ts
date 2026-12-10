// Custom meta title / description / keywords per page, managed from the admin panel (/admin/seo).
// Stored as JSON next to the blog data (BLOG_DATA_DIR), so it survives deploys.
// Only used on the server (getStaticProps / API routes).
import fs from 'fs';
import path from 'path';
import { SEO_DESCRIPTION_MAX, SEO_KEYWORDS_MAX, SEO_TITLE_MAX, type SeoOverride } from './constants';
import seoDefaults from '@/data/seoDefaults.json';

export { SEO_DESCRIPTION_MAX, SEO_KEYWORDS_MAX, SEO_TITLE_MAX, type SeoOverride };

const DATA_DIR = process.env.BLOG_DATA_DIR
  ? path.resolve(process.env.BLOG_DATA_DIR)
  : path.join(process.cwd(), 'storage', 'blog');
const SEO_FILE = path.join(DATA_DIR, 'seo-overrides.json');

type StoredOverride = SeoOverride & { updatedAt: string };

const DEFAULTS = seoDefaults as Record<string, SeoOverride>;

/** The title / description / keywords each page shows by default (taken from the website as built). */
export function getSeoDefault(pagePath: string): SeoOverride {
  const d = DEFAULTS[pagePath];
  return { title: d?.title || '', description: d?.description || '', keywords: d?.keywords || '' };
}

const hasValue = (o?: Partial<SeoOverride> | null) => Boolean(o && (o.title || o.description || o.keywords));

export function readSeoOverrides(): Record<string, StoredOverride> {
  try {
    const data = JSON.parse(fs.readFileSync(SEO_FILE, 'utf8'));
    return data && typeof data === 'object' && !Array.isArray(data) ? data : {};
  } catch {
    return {};
  }
}

/**
 * The meta tags a page renders: the admin panel's custom value for each field,
 * otherwise the page's default from seoDefaults.json.
 */
export function getSeoOverride(pagePath: string): SeoOverride | null {
  const o = readSeoOverrides()[pagePath];
  const d = getSeoDefault(pagePath);
  const merged: SeoOverride = {
    title: o?.title || d.title,
    description: o?.description || d.description,
    keywords: o?.keywords || d.keywords,
  };
  return hasValue(merged) ? merged : null;
}

/** Props helper for getStaticProps / getServerSideProps: `props: { ...seoOverrideProps('/contact') }`. */
export function seoOverrideProps(pagePath: string): { seoOverride: SeoOverride | null } {
  return { seoOverride: getSeoOverride(pagePath) };
}

const clean = (v: unknown, max: number) =>
  typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '';

/**
 * Saves a page's custom title / description / keywords.
 * An empty field, or a value equal to the page's default, means "use the default".
 * When nothing differs from the default, the page goes back to Default.
 */
export function saveSeoOverride(pagePath: string, input: { title?: unknown; description?: unknown; keywords?: unknown }): SeoOverride | null {
  const def = getSeoDefault(pagePath);
  const pick = (v: unknown, max: number, d: string) => {
    const c = clean(v, max);
    return c && c !== d ? c : '';
  };
  const next: SeoOverride = {
    title: pick(input.title, SEO_TITLE_MAX, def.title),
    description: pick(input.description, SEO_DESCRIPTION_MAX, def.description),
    keywords: pick(input.keywords, SEO_KEYWORDS_MAX, def.keywords),
  };

  const all = readSeoOverrides();
  if (!hasValue(next)) delete all[pagePath];
  else all[pagePath] = { ...next, updatedAt: new Date().toISOString() };

  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmp = `${SEO_FILE}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(all, null, 2), 'utf8');
  fs.renameSync(tmp, SEO_FILE);
  return hasValue(next) ? next : null;
}
