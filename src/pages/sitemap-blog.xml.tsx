import type { GetServerSideProps } from 'next';
import { getCanonicalUrl } from '@/data/seoConfig';
import { listPosts } from '@/lib/blog/store';

// Dynamic sitemap for blog posts: https://www.vedvet.com/sitemap-blog.xml
// New posts appear here automatically — submit this URL once in Google Search Console.
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export const getServerSideProps: GetServerSideProps = async ({ res }) => {
  const posts = listPosts({ publishedOnly: true });
  const day = (iso: string) => iso.slice(0, 10);
  const latest = posts[0] ? day(posts[0].updatedAt) : new Date().toISOString().slice(0, 10);

  const urls = [
    `  <url>\n    <loc>${esc(getCanonicalUrl('/blog'))}</loc>\n    <lastmod>${latest}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>0.8</priority>\n  </url>`,
    ...posts.map(
      (p) =>
        `  <url>\n    <loc>${esc(getCanonicalUrl(`/blog/${p.slug}`))}</loc>\n    <lastmod>${day(p.updatedAt)}</lastmod>\n    <changefreq>monthly</changefreq>\n    <priority>0.7</priority>\n  </url>`
    ),
  ];

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`;

  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.setHeader('Cache-Control', 'public, s-maxage=600, stale-while-revalidate=3600');
  res.write(xml);
  res.end();
  return { props: {} };
};

export default function SitemapBlog() {
  return null;
}
