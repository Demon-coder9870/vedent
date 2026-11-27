import React, { useMemo, useState } from 'react';
import type { GetServerSideProps } from 'next';
import Link from 'next/link';
import { useRouter } from 'next/router';
import styles from '@/styles/Admin.module.css';
import AdminLayout from '@/components/admin/AdminLayout';
import { adminPageHeaders, getSessionEmail } from '@/lib/blog/auth';
import { listPosts, type BlogPost } from '@/lib/blog/store';

const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(' ');

type Row = Pick<BlogPost, 'id' | 'title' | 'slug' | 'status' | 'category' | 'coverImage' | 'updatedAt' | 'publishedAt'>;
type Filter = 'all' | 'published' | 'draft';

const fmt = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';

export default function AdminBlogList({ email, posts: initial }: { email: string; posts: Row[] }) {
  const router = useRouter();
  const [posts, setPosts] = useState(initial);
  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const counts = {
    all: posts.length,
    published: posts.filter((p) => p.status === 'published').length,
    draft: posts.filter((p) => p.status !== 'published').length,
  };

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return posts.filter(
      (p) =>
        (filter === 'all' || (filter === 'published' ? p.status === 'published' : p.status !== 'published')) &&
        (!q || p.title.toLowerCase().includes(q) || p.slug.includes(q) || p.category.toLowerCase().includes(q))
    );
  }, [posts, filter, query]);

  const remove = async (p: Row) => {
    if (!window.confirm(`Delete "${p.title}"?\n\nThis cannot be undone.`)) return;
    setError('');
    setNotice('');
    const res = await fetch(`/api/admin/posts/${p.id}`, { method: 'DELETE' });
    if (res.status === 401) return router.replace('/admin');
    if (!res.ok) return setError('Could not delete the post. Please try again.');
    setPosts((list) => list.filter((x) => x.id !== p.id));
    setNotice(`"${p.title}" was deleted.`);
  };

  const tabs: { key: Filter; label: string }[] = [
    { key: 'all', label: 'All' },
    { key: 'published', label: 'Published' },
    { key: 'draft', label: 'Drafts' },
  ];

  return (
    <AdminLayout title="All Posts" email={email} crumbs={[{ label: 'Blog', href: '/admin/blog' }, { label: 'All Posts' }]} postCount={posts.length}>
      <div className={styles.pageHead}>
        <div>
          <h1 className={styles.h1}>Blog Posts</h1>
          <p className={styles.pageSub}>Create, edit and publish articles for the VEDVET blog.</p>
        </div>
        <Link href="/admin/blog/new" className={cx(styles.btn, styles.btnPrimary)}>
          <i className="bi bi-plus-lg" /> Add New Post
        </Link>
      </div>

      {error && (
        <div className={styles.error} role="alert">
          <i className="bi bi-exclamation-circle" /> {error}
        </div>
      )}
      {notice && (
        <div className={styles.success} role="status">
          <i className="bi bi-check2-circle" /> {notice}
        </div>
      )}

      <div className={cx(styles.card, styles.flush)}>
        <div className={styles.toolbar}>
          <div className={styles.tabs} role="tablist">
            {tabs.map((t) => (
              <button key={t.key} type="button" role="tab" aria-selected={filter === t.key} className={cx(styles.tab, filter === t.key && styles.tabActive)} onClick={() => setFilter(t.key)}>
                {t.label} <span className={styles.tabCount}>{counts[t.key]}</span>
              </button>
            ))}
          </div>
          <div className={styles.search}>
            <i className="bi bi-search" />
            <input className={styles.input} placeholder="Search posts…" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search posts" />
          </div>
        </div>

        {posts.length === 0 ? (
          <div className={styles.empty}>
            <i className={cx('bi bi-journal-richtext', styles.emptyIcon)} />
            <h3>No posts yet</h3>
            <p>Write your first article to start the VEDVET blog.</p>
            <Link href="/admin/blog/new" className={cx(styles.btn, styles.btnPrimary)}>
              <i className="bi bi-plus-lg" /> Add New Post
            </Link>
          </div>
        ) : visible.length === 0 ? (
          <div className={styles.empty}>
            <i className={cx('bi bi-search', styles.emptyIcon)} />
            <h3>No matching posts</h3>
            <p>Try a different search or filter.</p>
          </div>
        ) : (
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Post</th>
                <th>Category</th>
                <th>Status</th>
                <th>Date</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((p) => (
                <tr key={p.id}>
                  <td>
                    <div className={styles.postCell}>
                      {p.coverImage ? <img src={p.coverImage} alt="" className={styles.thumb} /> : <span className={styles.thumb}><i className="bi bi-image" /></span>}
                      <div style={{ minWidth: 0 }}>
                        <Link href={`/admin/blog/${p.id}`} className={styles.postTitle}>{p.title}</Link>
                        <div className={styles.postSlug}>/blog/{p.slug}</div>
                      </div>
                    </div>
                  </td>
                  <td>{p.category ? <span className={styles.chip}>{p.category}</span> : <span className={cx(styles.muted, styles.hideSm)}>—</span>}</td>
                  <td>
                    <span className={cx(styles.badge, p.status === 'published' ? styles.badgePublished : styles.badgeDraft)}>
                      {p.status === 'published' ? 'Published' : 'Draft'}
                    </span>
                  </td>
                  <td className={styles.muted}>
                    {p.status === 'published' ? 'Published' : 'Updated'} {fmt(p.status === 'published' ? p.publishedAt : p.updatedAt)}
                  </td>
                  <td>
                    <div className={styles.rowActions}>
                      <Link href={`/admin/blog/${p.id}`} className={styles.iconBtn} title="Edit" aria-label={`Edit ${p.title}`}>
                        <i className="bi bi-pencil-square" />
                      </Link>
                      {p.status === 'published' && (
                        <a href={`/blog/${p.slug}`} target="_blank" rel="noopener noreferrer" className={styles.iconBtn} title="View on website" aria-label={`View ${p.title}`}>
                          <i className="bi bi-eye" />
                        </a>
                      )}
                      <button type="button" onClick={() => remove(p)} className={cx(styles.iconBtn, styles.iconBtnDanger)} title="Delete" aria-label={`Delete ${p.title}`}>
                        <i className="bi bi-trash3" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </AdminLayout>
  );
}

export const getServerSideProps: GetServerSideProps = async ({ req, res }) => {
  adminPageHeaders(res);
  const email = getSessionEmail(req);
  if (!email) return { redirect: { destination: '/admin', permanent: false } };
  const posts: Row[] = listPosts().map(({ id, title, slug, status, category, coverImage, updatedAt, publishedAt }) => ({
    id, title, slug, status, category, coverImage, updatedAt, publishedAt,
  }));
  return { props: { email, posts } };
};
