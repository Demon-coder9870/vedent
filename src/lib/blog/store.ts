// Server-only blog storage: posts in a JSON file, images in an uploads folder.
// Location: BLOG_DATA_DIR env var (set it OUTSIDE the deploy folder on the server
// so deployments never wipe posts), defaulting to <project>/storage/blog.
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

export type PostStatus = 'draft' | 'published';

export interface BlogFaq {
  question: string;
  answer: string;
}

export interface BlogPost {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string; // Markdown
  coverImage: string; // "/api/blog/media/<file>" or ""
  category: string;
  author: string;
  status: PostStatus;
  seoTitle: string;
  seoDescription: string;
  focusKeyword: string;
  faqs: BlogFaq[];
  createdAt: string;
  updatedAt: string;
  publishedAt: string | null;
}

export type BlogPostInput = Partial<
  Pick<BlogPost, 'title' | 'slug' | 'excerpt' | 'content' | 'coverImage' | 'category' | 'author' | 'status' | 'seoTitle' | 'seoDescription' | 'focusKeyword' | 'faqs'>
>;

const DATA_DIR = process.env.BLOG_DATA_DIR
  ? path.resolve(process.env.BLOG_DATA_DIR)
  : path.join(process.cwd(), 'storage', 'blog');
const POSTS_FILE = path.join(DATA_DIR, 'posts.json');
export const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');

function ensureDirs() {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

/** Blog text shows the word "and" wherever "&" was written on its own. */
const spellAnd = (text = '') => text.replace(/(^|\s)&(?=\s)/g, '$1and');

function withAnd<T extends Pick<BlogPost, 'title' | 'excerpt' | 'content' | 'seoTitle' | 'seoDescription' | 'faqs'>>(p: T): T {
  return {
    ...p,
    title: spellAnd(p.title),
    excerpt: spellAnd(p.excerpt),
    content: spellAnd(p.content),
    seoTitle: spellAnd(p.seoTitle),
    seoDescription: spellAnd(p.seoDescription),
    faqs: (p.faqs || []).map((f) => ({ question: spellAnd(f.question), answer: spellAnd(f.answer) })),
  };
}

function readAll(): BlogPost[] {
  try {
    const raw = fs.readFileSync(POSTS_FILE, 'utf8');
    const data = JSON.parse(raw);
    // Older posts may not have newer fields yet — fill safe defaults.
    return Array.isArray(data) ? data.map((p) => withAnd({ focusKeyword: '', faqs: [], ...p })) : [];
  } catch {
    return [];
  }
}

function writeAll(posts: BlogPost[]) {
  ensureDirs();
  const tmp = `${POSTS_FILE}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(posts, null, 2), 'utf8');
  fs.renameSync(tmp, POSTS_FILE); // atomic replace
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 90);
}

const clean = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

/** Keeps only complete question + answer pairs. */
function cleanFaqs(v: unknown): BlogFaq[] {
  if (!Array.isArray(v)) return [];
  return v
    .map((f) => ({ question: clean(f?.question, 300), answer: clean(f?.answer, 2000) }))
    .filter((f) => f.question && f.answer)
    .slice(0, 20);
}

function sanitizeInput(input: BlogPostInput) {
  const status: PostStatus = input.status === 'published' ? 'published' : 'draft';
  const cover = clean(input.coverImage, 300);
  return withAnd({
    title: clean(input.title, 200),
    slug: slugify(clean(input.slug, 120) || clean(input.title, 200)),
    excerpt: clean(input.excerpt, 400),
    content: typeof input.content === 'string' ? input.content.slice(0, 200000) : '',
    coverImage: /^\/api\/blog\/media\/[a-f0-9]{24}\.(png|jpg|webp)$/.test(cover) ? cover : '',
    category: clean(input.category, 60),
    author: clean(input.author, 80) || 'VEDVET Team',
    status,
    seoTitle: clean(input.seoTitle, 200),
    seoDescription: clean(input.seoDescription, 320),
    focusKeyword: clean(input.focusKeyword, 100).replace(/\s+/g, ' '),
    faqs: cleanFaqs(input.faqs),
  });
}

function uniqueSlug(base: string, posts: BlogPost[], ignoreId?: string): string {
  const root = base || 'post';
  let slug = root;
  let n = 2;
  while (posts.some((p) => p.slug === slug && p.id !== ignoreId)) slug = `${root}-${n++}`;
  return slug;
}

export class ValidationError extends Error {}

export function listPosts(opts: { publishedOnly?: boolean } = {}): BlogPost[] {
  const posts = readAll();
  const filtered = opts.publishedOnly ? posts.filter((p) => p.status === 'published') : posts;
  return filtered.sort((a, b) =>
    (b.publishedAt || b.updatedAt).localeCompare(a.publishedAt || a.updatedAt)
  );
}

export function getPostById(id: string): BlogPost | null {
  return readAll().find((p) => p.id === id) || null;
}

export function getPublishedPostBySlug(slug: string): BlogPost | null {
  return readAll().find((p) => p.slug === slug && p.status === 'published') || null;
}

export function createPost(input: BlogPostInput): BlogPost {
  const data = sanitizeInput(input);
  if (!data.title) throw new ValidationError('Title is required');
  const posts = readAll();
  const now = new Date().toISOString();
  const post: BlogPost = {
    id: crypto.randomBytes(8).toString('hex'),
    ...data,
    slug: uniqueSlug(data.slug, posts),
    createdAt: now,
    updatedAt: now,
    publishedAt: data.status === 'published' ? now : null,
  };
  posts.push(post);
  writeAll(posts);
  return post;
}

export function updatePost(id: string, input: BlogPostInput): BlogPost | null {
  const posts = readAll();
  const idx = posts.findIndex((p) => p.id === id);
  if (idx === -1) return null;
  const data = sanitizeInput(input);
  if (!data.title) throw new ValidationError('Title is required');
  const prev = posts[idx];
  const now = new Date().toISOString();
  const updated: BlogPost = {
    ...prev,
    ...data,
    slug: uniqueSlug(data.slug, posts, id),
    updatedAt: now,
    publishedAt: data.status === 'published' ? prev.publishedAt || now : null,
  };
  posts[idx] = updated;
  writeAll(posts);
  return updated;
}

export function deletePost(id: string): boolean {
  const posts = readAll();
  const next = posts.filter((p) => p.id !== id);
  if (next.length === posts.length) return false;
  writeAll(next);
  return true;
}

// ---- Images ----
const SIGNATURES: { ext: 'png' | 'jpg' | 'webp'; test: (b: Buffer) => boolean }[] = [
  { ext: 'png', test: (b) => b.length > 8 && b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) },
  { ext: 'jpg', test: (b) => b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  { ext: 'webp', test: (b) => b.length > 12 && b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP' },
];

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export function saveImage(buf: Buffer): string {
  if (buf.length === 0 || buf.length > MAX_IMAGE_BYTES) throw new ValidationError('Image must be under 5 MB');
  const sig = SIGNATURES.find((s) => s.test(buf));
  if (!sig) throw new ValidationError('Only PNG, JPG or WEBP images are allowed');
  ensureDirs();
  const name = `${crypto.randomBytes(12).toString('hex')}.${sig.ext}`;
  fs.writeFileSync(path.join(UPLOADS_DIR, name), buf);
  return `/api/blog/media/${name}`;
}

export function readImage(file: string): { data: Buffer; type: string } | null {
  const m = /^([a-f0-9]{24})\.(png|jpg|webp)$/.exec(file);
  if (!m) return null;
  try {
    const data = fs.readFileSync(path.join(UPLOADS_DIR, file));
    const type = m[2] === 'png' ? 'image/png' : m[2] === 'jpg' ? 'image/jpeg' : 'image/webp';
    return { data, type };
  } catch {
    return null;
  }
}
