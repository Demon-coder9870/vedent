import React from 'react';
import type { GetServerSideProps } from 'next';
import Head from 'next/head';
import Link from 'next/link';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import PageHeader from '@/components/layout/PageHeader';
import SocialMeta from '@/components/common/SocialMeta';
import { getCanonicalUrl } from '@/data/seoConfig';
import { listPosts } from '@/lib/blog/store';
import { readingTimeMinutes } from '@/lib/blog/markdown';
import styles from '@/styles/Blog.module.css';
import { seoOverrideProps } from '@/lib/meta-tags/store';

interface PostCard {
  title: string;
  slug: string;
  excerpt: string;
  coverImage: string;
  category: string;
  publishedAt: string;
  readMinutes: number;
}

const TITLE = 'Animal Health Blog | Poultry, Livestock & Aqua Insights | VEDVET';
const DESCRIPTION =
  'Expert articles from VEDVET on poultry, swine, livestock, aqua and pet health: common problems, prevention tips and natural herbal solutions.';

const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

export default function BlogIndex({ posts }: { posts: PostCard[] }) {
  const url = getCanonicalUrl('/blog');
  return (
    <>
      <Head>
        <title>{TITLE}</title>
        <meta name="description" content={DESCRIPTION} />
        <link rel="canonical" href={url} key="canonical" />
        <meta name="robots" content="index, follow" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              '@context': 'https://schema.org',
              '@type': 'Blog',
              name: 'VEDVET Animal Health Blog',
              url,
              publisher: { '@id': `${getCanonicalUrl('/')}/#organization` },
              blogPost: posts.slice(0, 20).map((p) => ({
                '@type': 'BlogPosting',
                headline: p.title,
                url: getCanonicalUrl(`/blog/${p.slug}`),
                datePublished: p.publishedAt,
              })),
            }).replace(/</g, '\\u003c'),
          }}
        />
      </Head>
      <SocialMeta title={TITLE} description={DESCRIPTION} url={url} />

      <Header />
      <PageHeader
        title="Blog"
        eyebrow="Insights"
        tagline="Animal health tips, common farm problems and natural solutions from the VEDVET team."
        breadcrumbs={[{ label: 'Home', href: '/' }, { label: 'Blog' }]}
      />

      <main className={styles.section}>
        <div className={styles.container}>
          {posts.length === 0 ? (
            <div className={styles.empty}>New articles are coming soon. Please check back later.</div>
          ) : (
            <div className={styles.grid}>
              {posts.map((p) => (
                <Link key={p.slug} href={`/blog/${p.slug}`} className={styles.card}>
                  {p.coverImage ? (
                    <img src={p.coverImage} alt={p.title} title={p.title} className={styles.cardImage} loading="lazy" decoding="async" width={1200} height={675} />
                  ) : (
                    <div className={styles.cardImage} aria-hidden="true" />
                  )}
                  <div className={styles.cardBody}>
                    <div className={styles.meta}>
                      {p.category && <span className={styles.tag}>{p.category}</span>}
                      <span>{fmtDate(p.publishedAt)}</span>
                      <span>· {p.readMinutes} min read</span>
                    </div>
                    <h2 className={styles.cardTitle}>{p.title}</h2>
                    {p.excerpt && <p className={styles.cardExcerpt}>{p.excerpt}</p>}
                    <span className={styles.readMore}>Read article →</span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </main>

      <Footer />
    </>
  );
}

export const getServerSideProps: GetServerSideProps = async ({ res }) => {
  res.setHeader('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=300');
  const posts: PostCard[] = listPosts({ publishedOnly: true }).map((p) => ({
    title: p.title,
    slug: p.slug,
    excerpt: p.excerpt,
    coverImage: p.coverImage,
    category: p.category,
    publishedAt: p.publishedAt || p.updatedAt,
    readMinutes: readingTimeMinutes(p.content),
  }));
  return { props: { posts, ...seoOverrideProps('/blog') } };
};
