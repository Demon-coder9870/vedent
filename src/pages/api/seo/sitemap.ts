// Served as /sitemap.xml (see next.config.js): the build-time sitemap plus every published blog post.
import fs from 'fs';
import path from 'path';
import type { NextApiRequest, NextApiResponse } from 'next';
import { getCanonicalUrl } from '@/data/seoConfig';
import { listPosts } from '@/lib/blog/store';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export default function handler(_req: NextApiRequest, res: NextApiResponse) {
  const base = fs.readFileSync(path.join(process.cwd(), 'public', 'sitemap.xml'), 'utf8');
  const posts = listPosts({ publishedOnly: true })
    .map(
      (p) =>
        `  <url>\n    <loc>${esc(getCanonicalUrl(`/blog/${p.slug}`))}</loc>\n    <lastmod>${p.updatedAt.slice(0, 10)}</lastmod>\n    <changefreq>monthly</changefreq>\n    <priority>0.7</priority>\n  </url>\n`
    )
    .join('');

  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.setHeader('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=300');
  res.send(base.replace('</urlset>', () => `${posts}</urlset>`));
}
