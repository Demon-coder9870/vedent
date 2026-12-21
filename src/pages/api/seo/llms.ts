// Served as /llms.txt (see next.config.js): public/llms.txt plus a list of published blog posts.
import fs from 'fs';
import path from 'path';
import type { NextApiRequest, NextApiResponse } from 'next';
import { getCanonicalUrl } from '@/data/seoConfig';
import { listPosts } from '@/lib/blog/store';

export default function handler(_req: NextApiRequest, res: NextApiResponse) {
  const base = fs.readFileSync(path.join(process.cwd(), 'public', 'llms.txt'), 'utf8');
  const lines = listPosts({ publishedOnly: true }).map((p) => {
    const title = p.title.replace(/[[\]\r\n]+/g, ' ').trim();
    const excerpt = (p.excerpt || '').replace(/\s+/g, ' ').trim();
    return `- [${title}](${getCanonicalUrl(`/blog/${p.slug}`)})${excerpt ? `: ${excerpt}` : ''}`;
  });
  const section = lines.length ? `## Blog Posts\n\n${lines.join('\n')}\n\n` : '';

  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=300');
  res.send(base.includes('## Optional') ? base.replace('## Optional', () => `${section}## Optional`) : `${base}\n${section}`);
}
