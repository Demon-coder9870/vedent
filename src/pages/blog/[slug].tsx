import React from 'react';
import type { GetServerSideProps } from 'next';
import Head from 'next/head';
import Link from 'next/link';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import PageHeader from '@/components/layout/PageHeader';
import SocialMeta from '@/components/common/SocialMeta';
import { getCanonicalUrl, SITE_URL } from '@/data/seoConfig';
import { getPublishedPostBySlug } from '@/lib/blog/store';
import { markdownToHtml, readingTimeMinutes } from '@/lib/blog/markdown';
import styles from '@/styles/Blog.module.css';

interface Props {
  post: {
    title: string;
    slug: string;
    excerpt: string;
    coverImage: string;
    category: string;
    author: string;
    seoTitle: string;
    seoDescription: string;
    focusKeyword: string;
    publishedAt: string;
    updatedAt: string;
    html: string;
    readMinutes: number;
  };
}

const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

export default function BlogPostPage({ post }: Props) {
  const url = getCanonicalUrl(`/blog/${post.slug}`);
  const title = post.seoTitle || `${post.title} | VEDVET Blog`;
  const description = post.seoDescription || post.excerpt || post.title;
  const image = post.coverImage ? `${SITE_URL}${post.coverImage}` : undefined;

  return (
    <>
      <Head>
        <title>{title}</title>
        <meta name="description" content={description} />
        <link rel="canonical" href={url} key="canonical" />
        <meta name="robots" content="index, follow" />
        <meta property="article:published_time" content={post.publishedAt} />
        <meta property="article:modified_time" content={post.updatedAt} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              '@context': 'https://schema.org',
              '@graph': [
                {
                  '@type': 'BlogPosting',
                  '@id': `${url}#article`,
                  headline: post.title,
                  description,
                  url,
                  mainEntityOfPage: url,
                  ...(image ? { image } : {}),
                  datePublished: post.publishedAt,
                  dateModified: post.updatedAt,
                  author: { '@type': 'Organization', name: post.author || 'VEDVET Team' },
                  publisher: { '@id': `${SITE_URL}/#organization` },
                  ...(post.category ? { articleSection: post.category } : {}),
                  ...(post.focusKeyword ? { keywords: post.focusKeyword } : {}),
                },
                {
                  '@type': 'BreadcrumbList',
                  itemListElement: [
                    { '@type': 'ListItem', position: 1, name: 'Home', item: getCanonicalUrl('/') },
                    { '@type': 'ListItem', position: 2, name: 'Blog', item: getCanonicalUrl('/blog') },
                    { '@type': 'ListItem', position: 3, name: post.title, item: url },
                  ],
                },
              ],
            }).replace(/</g, '\\u003c'),
          }}
        />
      </Head>
      <SocialMeta title={title} description={description} url={url} image={post.coverImage || undefined} imageAlt={post.title} type="article" />

      <Header />
      <PageHeader
        title={post.title}
        eyebrow={post.category || 'Blog'}
        breadcrumbs={[{ label: 'Home', href: '/' }, { label: 'Blog', href: '/blog' }, { label: post.title }]}
      />

      <main className={styles.section}>
        <div className={styles.container}>
          <article className={styles.article}>
            {post.coverImage && (
              <img src={post.coverImage} alt={post.title} title={post.title} className={styles.articleCover} width={1200} height={675} decoding="async" />
            )}
            <div className={styles.articleInner}>
              <div className={styles.articleMeta}>
                {post.category && <span className={styles.tag}>{post.category}</span>}
                <span>{fmtDate(post.publishedAt)}</span>
                <span>· {post.readMinutes} min read</span>
                {post.author && <span>· By {post.author}</span>}
              </div>
              <div className={styles.content} dangerouslySetInnerHTML={{ __html: post.html }} />
              <Link href="/blog" className={styles.backLink}>
                ← Back to all articles
              </Link>
            </div>
          </article>
        </div>
      </main>

      <Footer />
    </>
  );
}

export const getServerSideProps: GetServerSideProps<Props> = async ({ params, res }) => {
  const slug = typeof params?.slug === 'string' ? params.slug.toLowerCase() : '';
  const p = /^[a-z0-9-]{1,120}$/.test(slug) ? getPublishedPostBySlug(slug) : null;
  if (!p) return { notFound: true };
  res.setHeader('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=300');
  return {
    props: {
      post: {
        title: p.title,
        slug: p.slug,
        excerpt: p.excerpt,
        coverImage: p.coverImage,
        category: p.category,
        author: p.author,
        seoTitle: p.seoTitle,
        seoDescription: p.seoDescription,
        focusKeyword: p.focusKeyword || '',
        publishedAt: p.publishedAt || p.updatedAt,
        updatedAt: p.updatedAt,
        html: markdownToHtml(p.content),
        readMinutes: readingTimeMinutes(p.content),
      },
    },
  };
};
