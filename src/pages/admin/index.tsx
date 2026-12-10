import React, { useState } from 'react';
import type { GetServerSideProps } from 'next';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import styles from '@/styles/Admin.module.css';
import AdminLayout from '@/components/admin/AdminLayout';
import { adminPageHeaders, getSessionEmail, isAuthConfigured } from '@/lib/blog/auth';
import { listPosts } from '@/lib/blog/store';

const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(' ');

interface RecentPost {
  id: string;
  title: string;
  status: 'draft' | 'published';
  updatedAt: string;
  coverImage: string;
}

interface DashData {
  total: number;
  published: number;
  drafts: number;
  lastUpdated: string | null;
  recent: RecentPost[];
}

interface Props {
  loggedIn: boolean;
  configured: boolean;
  email: string;
  dash: DashData | null;
}

const fmt = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';

/* ------------------------------ Login ------------------------------ */
function LoginForm({ configured }: { configured: boolean }) {
  const router = useRouter();
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    // Read straight from the form so text typed before the page finished loading is kept.
    const form = new FormData(e.currentTarget);
    const email = String(form.get('email') || '').trim();
    const password = String(form.get('password') || '');
    setError('');
    if (!email || !password) {
      setError('Please enter your email and password.');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Login failed');
      router.replace(router.asPath);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed');
      setLoading(false);
    }
  };

  return (
    <div className={cx(styles.page, styles.loginWrap)}>
      <Head>
        <title>Admin Login | VEDVET</title>
        <meta name="robots" content="noindex, nofollow" />
      </Head>

      <div className={styles.loginBrand}>
        <img src="/images/vedvet-logo.png" alt="VEDVET" title="VEDVET" className={styles.loginBrandLogo} />
        <div>
          <h2 className={styles.loginBrandTitle}>VEDVET Admin Panel</h2>
          <p className={styles.loginBrandText}>
            Manage the VEDVET blog — write articles on animal health, publish updates and keep your content fresh for customers and Google.
          </p>
        </div>
        <div className={styles.loginBrandFoot}>© {new Date().getFullYear()} VEDVET Animal Health</div>
      </div>

      <div className={styles.loginPanel}>
        <form className={styles.loginCard} onSubmit={submit} method="post" noValidate>
          <img src="/images/vedvet-logo.png" alt="VEDVET" title="VEDVET" className={styles.loginMobileLogo} />
          <h1 className={styles.loginTitle}>Welcome back</h1>
          <p className={styles.loginSub}>Sign in to your admin account</p>
          {!configured && (
            <div className={styles.error}>
              <i className="bi bi-exclamation-circle" /> Admin login is not configured on this server yet.
            </div>
          )}
          {error && (
            <div className={styles.error} role="alert">
              <i className="bi bi-exclamation-circle" /> {error}
            </div>
          )}
          <div className={styles.field}>
            <label className={styles.label} htmlFor="email">Email address</label>
            <div className={styles.inputIconWrap}>
              <i className="bi bi-envelope" />
              <input id="email" name="email" type="email" autoComplete="username" className={styles.input} placeholder="name@example.com" required />
            </div>
          </div>
          <div className={styles.field}>
            <label className={styles.label} htmlFor="password">Password</label>
            <div className={styles.inputIconWrap}>
              <i className="bi bi-lock" />
              <input id="password" name="password" type="password" autoComplete="current-password" className={styles.input} placeholder="Enter your password" required />
            </div>
          </div>
          <button type="submit" disabled={loading} className={cx(styles.btn, styles.btnPrimary, styles.btnBlock)}>
            {loading ? 'Signing in…' : 'Sign in'} {!loading && <i className="bi bi-arrow-right" />}
          </button>
        </form>
      </div>
    </div>
  );
}

/* ------------------------------ Dashboard ------------------------------ */
function Dashboard({ email, dash }: { email: string; dash: DashData }) {
  return (
    <AdminLayout title="Dashboard" email={email} crumbs={[{ label: 'Dashboard' }]} postCount={dash.total}>
      <div className={styles.pageHead}>
        <div>
          <h1 className={styles.h1}>Dashboard</h1>
          <p className={styles.pageSub}>Overview of your website content.</p>
        </div>
      </div>

      <div className={styles.stats}>
        <div className={cx(styles.card, styles.stat)}>
          <div className={cx(styles.statIcon, styles.statBlue)}><i className="bi bi-journal-richtext" /></div>
          <div>
            <div className={styles.statValue}>{dash.total}</div>
            <div className={styles.statLabel}>Total posts</div>
          </div>
        </div>
        <div className={cx(styles.card, styles.stat)}>
          <div className={cx(styles.statIcon, styles.statGreen)}><i className="bi bi-check2-circle" /></div>
          <div>
            <div className={styles.statValue}>{dash.published}</div>
            <div className={styles.statLabel}>Published</div>
          </div>
        </div>
        <div className={cx(styles.card, styles.stat)}>
          <div className={cx(styles.statIcon, styles.statAmber)}><i className="bi bi-pencil-square" /></div>
          <div>
            <div className={styles.statValue}>{dash.drafts}</div>
            <div className={styles.statLabel}>Drafts</div>
          </div>
        </div>
        <div className={cx(styles.card, styles.stat)}>
          <div className={cx(styles.statIcon, styles.statViolet)}><i className="bi bi-clock-history" /></div>
          <div>
            <div className={styles.statSmall}>{fmt(dash.lastUpdated)}</div>
            <div className={styles.statLabel}>Last updated</div>
          </div>
        </div>
      </div>

      <div className={styles.dashGrid}>
        <div className={cx(styles.card, styles.flush)}>
          <div className={styles.cardHead}>
            <h2 className={styles.cardTitle}>Recent posts</h2>
            <Link href="/admin/blog" className={styles.cardLink}>View all</Link>
          </div>
          {dash.recent.length === 0 ? (
            <div className={styles.empty}>
              <i className={cx('bi bi-journal-richtext', styles.emptyIcon)} />
              <h3>No posts yet</h3>
              <p>Write your first article to start the VEDVET blog.</p>
              <Link href="/admin/blog/new" className={cx(styles.btn, styles.btnPrimary)}>
                <i className="bi bi-plus-lg" /> Add New Post
              </Link>
            </div>
          ) : (
            dash.recent.map((p) => (
              <Link key={p.id} href={`/admin/blog/${p.id}`} className={styles.recentItem}>
                {p.coverImage ? <img src={p.coverImage} alt="" className={styles.thumb} /> : <span className={styles.thumb}><i className="bi bi-image" /></span>}
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div className={styles.postTitle}>{p.title}</div>
                  <div className={styles.postSlug}>Updated {fmt(p.updatedAt)}</div>
                </div>
                <span className={cx(styles.badge, p.status === 'published' ? styles.badgePublished : styles.badgeDraft)}>
                  {p.status === 'published' ? 'Published' : 'Draft'}
                </span>
              </Link>
            ))
          )}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div className={cx(styles.card, styles.quickCard)}>
            <h3>Write a new article</h3>
            <p>Share animal-health tips and product insights. Regular articles help vedvet.com rank on Google.</p>
            <Link href="/admin/blog/new" className={cx(styles.btn, styles.quickBtn)}>
              <i className="bi bi-plus-lg" /> Add New Post
            </Link>
          </div>
          <div className={styles.card}>
            <h2 className={styles.sectionTitle}><i className="bi bi-lightbulb" /> Writing tips</h2>
            <ul className={styles.tipList}>
              <li>Use a clear title that matches what farmers search for.</li>
              <li>Add a cover image (1200×630) for better sharing.</li>
              <li>Link to the related VEDVET product page.</li>
              <li>Fill the SEO description (around 150 characters).</li>
            </ul>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}

export default function AdminHome({ loggedIn, configured, email, dash }: Props) {
  return loggedIn && dash ? <Dashboard email={email} dash={dash} /> : <LoginForm configured={configured} />;
}

export const getServerSideProps: GetServerSideProps<Props> = async ({ req, res }) => {
  adminPageHeaders(res);
  const email = getSessionEmail(req);
  if (!email) return { props: { loggedIn: false, configured: isAuthConfigured(), email: '', dash: null } };

  const posts = listPosts();
  const byUpdated = [...posts].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const dash: DashData = {
    total: posts.length,
    published: posts.filter((p) => p.status === 'published').length,
    drafts: posts.filter((p) => p.status !== 'published').length,
    lastUpdated: byUpdated[0]?.updatedAt || null,
    recent: byUpdated.slice(0, 5).map(({ id, title, status, updatedAt, coverImage }) => ({ id, title, status, updatedAt, coverImage })),
  };
  return { props: { loggedIn: true, configured: true, email, dash } };
};
