import React, { useState } from 'react';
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

const CATEGORIES = ['Poultry', 'Swine', 'Livestock', 'Aqua', 'Pets', 'General'];
const ALL = 'All Articles';

const shortDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

export default function BlogIndex({ posts }: { posts: PostCard[] }) {
  const url = getCanonicalUrl('/blog');
  const [category, setCategory] = useState(ALL);
  const shown = category === ALL ? posts : posts.filter((p) => p.category === category);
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
            <>
              <div className={styles.filters} role="group" aria-label="Filter articles by category">
                {[ALL, ...CATEGORIES].map((c) => (
                  <button
                    key={c}
                    type="button"
                    className={c === category ? `${styles.filter} ${styles.filterActive}` : styles.filter}
                    aria-pressed={c === category}
                    onClick={() => setCategory(c)}
                  >
                    {c}
                  </button>
                ))}
              </div>

              {shown.length === 0 ? (
                <div className={styles.empty}>No articles in {category} yet. Please check back later.</div>
              ) : (
                <div className={styles.grid}>
                  {shown.map((p) => (
                    <Link key={p.slug} href={`/blog/${p.slug}`} className={styles.postCard}>
                      <div className={styles.postCardMedia}>
                        {p.coverImage && (
                          <img src={p.coverImage} alt={p.title} title={p.title} loading="lazy" decoding="async" width={1200} height={675} />
                        )}
                        {p.category && <span className={styles.postCardTag}>{p.category}</span>}
                        <span className={styles.postCardDate}>
                          <i className="bi bi-calendar3" aria-hidden="true" /> {shortDate(p.publishedAt)}
                        </span>
                        <svg className={styles.postCardWave} viewBox="0 0 100 30" preserveAspectRatio="none" aria-hidden="true">
                          <path d="M0 8 C 6 22, 24 19, 50 15 C 76 11, 94 11, 100 22 L 100 30 L 0 30 Z" />
                        </svg>
                      </div>
                      <div className={styles.postCardBody}>
                        <h2 className={styles.postCardTitle}>{p.title}</h2>
                        {p.excerpt && <p className={styles.postCardExcerpt}>{p.excerpt}</p>}
                        <span className={styles.postCardMore}>
                          Read article
                          <span className={styles.postCardArrow}>
                            <i className="bi bi-arrow-right" aria-hidden="true" />
                          </span>
                        </span>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </>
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
