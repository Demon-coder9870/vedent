import React, { useEffect, useRef, useState } from 'react';
import type { GetServerSideProps } from 'next';
import Head from 'next/head';
import Link from 'next/link';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import SocialMeta from '@/components/common/SocialMeta';
import { getCanonicalUrl, SITE_URL } from '@/data/seoConfig';
import { getPublishedPostBySlug, listPosts } from '@/lib/blog/store';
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
    faqs: { question: string; answer: string }[];
    publishedAt: string;
    updatedAt: string;
    html: string;
    readMinutes: number;
  };
  toc: { id: string; text: string }[];
  related: { title: string; slug: string; excerpt: string; coverImage: string; category: string; publishedAt: string; readMinutes: number }[];
}

const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

/** Gives every section heading an id and returns the list for "On this Article". */
function addHeadingIds(html: string) {
  const toc: Props['toc'] = [];
  const out = html.replace(/<h2>([\s\S]*?)<\/h2>/g, (_m, inner: string) => {
    const text = inner
      .replace(/<[^>]+>/g, '')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&amp;/g, '&');
    const id = `section-${toc.length + 1}`;
    toc.push({ id, text });
    return `<h2 id="${id}">${inner}</h2>`;
  });
  return { html: out, toc };
}

export default function BlogPostPage({ post, toc, related }: Props) {
  const contentRef = useRef<HTMLDivElement>(null);
  const [activeId, setActiveId] = useState(toc[0]?.id || '');
  const [progress, setProgress] = useState(0);
  const [tocOpen, setTocOpen] = useState(false); // phones and tablets: contents dropdown

  // Highlights the section being read and fills the reading progress bar.
  useEffect(() => {
    const onScroll = () => {
      const el = contentRef.current;
      if (!el) return;
      const { top, height } = el.getBoundingClientRect();
      const distance = Math.max(height - window.innerHeight * 0.6, 1);
      setProgress(Math.min(Math.max((140 - top) / distance, 0), 1));
      let current = toc[0]?.id || '';
      toc.forEach(({ id }) => {
        const h = document.getElementById(id);
        if (h && h.getBoundingClientRect().top <= 160) current = id;
      });
      setActiveId(current);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [toc]);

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
                ...(post.faqs.length > 0
                  ? [
                      {
                        '@type': 'FAQPage',
                        '@id': `${url}#faq`,
                        mainEntity: post.faqs.map((f) => ({
                          '@type': 'Question',
                          name: f.question,
                          acceptedAnswer: { '@type': 'Answer', text: f.answer },
                        })),
                      },
                    ]
                  : []),
              ],
            }).replace(/</g, '\\u003c'),
          }}
        />
      </Head>
      <SocialMeta title={title} description={description} url={url} image={post.coverImage || undefined} imageAlt={post.title} type="article" />

      <Header />

      <main>
        {/* Cover image behind the breadcrumbs */}
        <div className={styles.postHero} style={post.coverImage ? { backgroundImage: `url("${post.coverImage}")` } : undefined}>
          <div className={styles.postWrap}>
            <nav className={styles.crumbs} aria-label="Breadcrumb">
              <Link href="/">Home</Link>
              <i className="bi bi-chevron-right" aria-hidden="true" />
              <Link href="/blog">Blog</Link>
              <i className="bi bi-chevron-right" aria-hidden="true" />
              <span>{post.title}</span>
            </nav>
          </div>
        </div>

        <header className={styles.postHead}>
          <div className={styles.postWrap}>
            {post.category && <span className={styles.tag}>{post.category}</span>}
            <h1 className={styles.postTitle}>{post.title}</h1>
            <div className={styles.byline}>
              <img src="/favicon.svg" alt="VEDVET" title="VEDVET" className={styles.avatar} width={42} height={42} />
              <strong>{post.author || 'VEDVET Team'}</strong>
              <span className={styles.divider} aria-hidden="true" />
              <span>{fmtDate(post.publishedAt)}</span>
              <span>· {post.readMinutes} min read</span>
            </div>
          </div>
        </header>

        <div className={styles.postBody}>
          <div className={`${styles.postWrap} ${styles.postGrid}`}>
            <aside className={styles.toc}>
              {toc.length > 0 && (
                <>
                  <h2 className={styles.tocTitle}>On this Article</h2>
                  <button type="button" className={styles.tocToggle} aria-expanded={tocOpen} aria-controls="toc-list" onClick={() => setTocOpen((o) => !o)}>
                    On this Article
                    <i className="bi bi-chevron-down" aria-hidden="true" />
                  </button>
                  <ul id="toc-list" className={tocOpen ? styles.tocOpen : undefined}>
                    {toc.map((t) => (
                      <li key={t.id}>
                        <a href={`#${t.id}`} className={activeId === t.id ? styles.tocActive : undefined} onClick={() => setTocOpen(false)}>
                          {t.text}
                        </a>
                      </li>
                    ))}
                  </ul>
                </>
              )}
              <div className={styles.progressLabel}>Reading progress</div>
              <div className={styles.progressTrack}>
                <div className={styles.progressBar} style={{ transform: `scaleX(${progress})` }} />
              </div>
            </aside>

            <article className={styles.postMain}>
              <div ref={contentRef} className={styles.content} dangerouslySetInnerHTML={{ __html: post.html }} />

              {post.faqs.length > 0 && (
                <section id="faqs" className={styles.faqs}>
                  <h2>Frequently Asked Questions</h2>
                  {post.faqs.map((f, i) => (
                    <details key={i} className={styles.faqItem} open={i === 0}>
                      <summary>
                        {f.question}
                        <i className="bi bi-plus-lg" aria-hidden="true" />
                      </summary>
                      <p>{f.answer}</p>
                    </details>
                  ))}
                </section>
              )}

              <div className={styles.cta}>
                <div>
                  <h3>Need help choosing the right product?</h3>
                  <p>Talk to our team about herbal solutions for your animals and your market.</p>
                </div>
                <Link href="/contact" className={styles.ctaBtn}>
                  Contact Us
                </Link>
              </div>

              <div className={styles.authorCard}>
                <img src="/favicon.svg" alt="VEDVET" title="VEDVET" width={60} height={60} />
                <div>
                  <strong>{post.author || 'VEDVET Team'}</strong>
                  <span>VEDVET Animal Health</span>
                  <p>Sharing practical guidance on animal health and nutrition, and herbal feed additives.</p>
                </div>
              </div>

              <Link href="/blog" className={styles.backLink}>
                ← Back to all articles
              </Link>
            </article>
          </div>

          {related.length > 0 && (
            <section className={`${styles.postWrap} ${styles.related}`}>
              <div className={styles.relatedHead}>
                <h2>Related Insights</h2>
                <Link href="/blog">View all Articles →</Link>
              </div>
              <div className={styles.grid}>
                {related.map((r) => (
                  <Link key={r.slug} href={`/blog/${r.slug}`} className={styles.card}>
                    {r.coverImage ? (
                      <img src={r.coverImage} alt={r.title} title={r.title} className={styles.cardImage} width={1200} height={675} loading="lazy" decoding="async" />
                    ) : (
                      <div className={styles.cardImage} />
                    )}
                    <div className={styles.cardBody}>
                      <div className={styles.meta}>
                        {r.category && <span className={styles.tag}>{r.category}</span>}
                        <span>{fmtDate(r.publishedAt)}</span>
                        <span>· {r.readMinutes} min read</span>
                      </div>
                      <h3 className={styles.cardTitle}>{r.title}</h3>
                      <p className={styles.cardExcerpt}>{r.excerpt}</p>
                      <span className={styles.readMore}>Read More →</span>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}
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
  const { html, toc } = addHeadingIds(markdownToHtml(p.content));
  const faqs = p.faqs || [];
  if (faqs.length > 0) toc.push({ id: 'faqs', text: 'FAQs' });
  // Same category first, then the newest of the rest.
  const related = listPosts({ publishedOnly: true })
    .filter((x) => x.slug !== p.slug)
    .sort((a, b) => Number(b.category === p.category) - Number(a.category === p.category))
    .slice(0, 3)
    .map((x) => ({
      title: x.title,
      slug: x.slug,
      excerpt: x.excerpt,
      coverImage: x.coverImage,
      category: x.category,
      publishedAt: x.publishedAt || x.updatedAt,
      readMinutes: readingTimeMinutes(x.content),
    }));
  return {
    props: {
      toc,
      related,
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
        faqs,
        publishedAt: p.publishedAt || p.updatedAt,
        updatedAt: p.updatedAt,
        html,
        readMinutes: readingTimeMinutes(p.content),
      },
    },
  };
};
