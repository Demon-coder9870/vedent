import React, { useState } from 'react';
import type { GetServerSideProps } from 'next';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import styles from '@/styles/Admin.module.css';
import AdminLayout from '@/components/admin/AdminLayout';
import { adminPageHeaders, getSessionEmail, isAuthConfigured } from '@/lib/blog/auth';
import { listPosts } from '@/lib/blog/store';
import { catalogueInfo, listEnquiries, type Enquiry } from '@/lib/enquiries/store';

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
  applications: EnquirySummary;
  messages: EnquirySummary;
  sectors: [string, number][];
  countries: [string, number][];
  catalogue: { size: number; updatedAt: string } | null;
  /** True when the saved submissions could not be read. */
  enquiryError: boolean;
}

interface EnquirySummary {
  total: number;
  week: number;
  recent: { id: string; name: string; detail: string; createdAt: string }[];
}

interface Props {
  loggedIn: boolean;
  configured: boolean;
  email: string;
  dash: DashData | null;
}

const fmt = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' }) : '—';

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
function StatCard({ href, icon, tone, value, label, note }: { href: string; icon: string; tone: string; value: number; label: string; note: string }) {
  return (
    <Link href={href} className={cx(styles.card, styles.stat, styles.statLink)}>
      <div className={cx(styles.statIcon, tone)}><i className={`bi ${icon}`} /></div>
      <div>
        <div className={styles.statValue}>{value}</div>
        <div className={styles.statLabel}>{label}</div>
        <div className={styles.statNote}>{note}</div>
      </div>
    </Link>
  );
}

function RecentEnquiries({ title, href, icon, empty, data }: { title: string; href: string; icon: string; empty: string; data: EnquirySummary }) {
  return (
    <div className={cx(styles.card, styles.flush)}>
      <div className={styles.cardHead}>
        <h2 className={styles.cardTitle}>{title}</h2>
        <Link href={href} className={styles.cardLink}>View all</Link>
      </div>
      {data.recent.length === 0 ? (
        <div className={styles.empty}>
          <i className={cx(`bi ${icon}`, styles.emptyIcon)} />
          <p>{empty}</p>
        </div>
      ) : (
        data.recent.map((e) => (
          <Link key={e.id} href={href} className={styles.recentItem}>
            <span className={styles.avatar}>{e.name.slice(0, 1).toUpperCase()}</span>
            <div style={{ minWidth: 0, flex: 1 }}>
              <div className={styles.postTitle}>{e.name}</div>
              <div className={styles.recentDetail}>{e.detail}</div>
            </div>
            <span className={styles.postSlug}>{fmt(e.createdAt)}</span>
          </Link>
        ))
      )}
    </div>
  );
}

function Breakdown({ title, icon, rows }: { title: string; icon: string; rows: [string, number][] }) {
  const max = Math.max(1, ...rows.map(([, n]) => n));
  return (
    <div className={styles.card}>
      <h2 className={styles.sectionTitle}><i className={`bi ${icon}`} /> {title}</h2>
      {rows.length === 0 ? (
        <p className={styles.muted}>Appears after the first application.</p>
      ) : (
        rows.map(([label, n]) => (
          <div key={label} className={styles.barRow}>
            <div className={styles.barHead}><span>{label}</span><strong>{n}</strong></div>
            <div className={styles.barTrack}><div className={styles.barFill} style={{ width: `${(n / max) * 100}%` }} /></div>
          </div>
        ))
      )}
    </div>
  );
}

function Dashboard({ email, dash }: { email: string; dash: DashData }) {
  return (
    <AdminLayout title="Dashboard" email={email} crumbs={[{ label: 'Dashboard' }]} postCount={dash.total}>
      <div className={styles.pageHead}>
        <div>
          <h1 className={styles.h1}>Dashboard</h1>
          <p className={styles.pageSub}>Enquiries and website content at a glance.</p>
        </div>
      </div>

      {dash.enquiryError && (
        <div className={styles.error} role="alert">
          <i className="bi bi-exclamation-circle" /> Saved applications and messages could not be read. Please contact your developer before deleting any files.
        </div>
      )}

      <div className={styles.stats}>
        <StatCard href="/admin/applications" icon="bi-briefcase" tone={styles.statBlue} value={dash.applications.total} label="Distributor applications" note={`${dash.applications.week} in the last 7 days`} />
        <StatCard href="/admin/messages" icon="bi-envelope" tone={styles.statGreen} value={dash.messages.total} label="Contact messages" note={`${dash.messages.week} in the last 7 days`} />
        <StatCard href="/admin/blog" icon="bi-journal-richtext" tone={styles.statViolet} value={dash.published} label="Published posts" note={`${dash.total} posts in total`} />
        <StatCard href="/admin/blog" icon="bi-pencil-square" tone={styles.statAmber} value={dash.drafts} label="Draft posts" note={`Last updated ${fmt(dash.lastUpdated)}`} />
      </div>

      <div className={styles.halfGrid}>
        <RecentEnquiries title="Latest distributor applications" href="/admin/applications" icon="bi-briefcase" empty="No applications yet." data={dash.applications} />
        <RecentEnquiries title="Latest contact messages" href="/admin/messages" icon="bi-envelope" empty="No messages yet." data={dash.messages} />
      </div>

      <div className={styles.thirdGrid}>
        <Breakdown title="Applications by sector" icon="bi-grid" rows={dash.sectors} />
        <Breakdown title="Top countries" icon="bi-globe" rows={dash.countries} />
        <div className={styles.card}>
          <h2 className={styles.sectionTitle}><i className="bi bi-file-earmark-pdf" /> Product catalogue</h2>
          <p className={styles.muted}>
            {dash.catalogue
              ? `Live: ${(dash.catalogue.size / 1024 / 1024).toFixed(1)} MB, uploaded ${fmt(dash.catalogue.updatedAt)}.`
              : 'Not uploaded yet, so applicants cannot download it.'}
          </p>
          <Link href="/admin/applications" className={cx(styles.btn, dash.catalogue ? styles.btnLight : styles.btnPrimary)}>
            <i className="bi bi-upload" /> {dash.catalogue ? 'Replace catalogue' : 'Upload catalogue'}
          </Link>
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

        <div className={cx(styles.card, styles.quickCard)}>
          <h3>Quick actions</h3>
          <p>Jump straight to common tasks.</p>
          <div className={styles.quickList}>
            <Link href="/admin/blog/new" className={cx(styles.btn, styles.quickBtn)}><i className="bi bi-plus-lg" /> Add New Post</Link>
            <Link href="/admin/seo" className={cx(styles.btn, styles.quickBtn)}><i className="bi bi-search" /> Edit Meta Tags</Link>
            <a href="/api/admin/enquiries/export?type=distributor" download className={cx(styles.btn, styles.quickBtn)}><i className="bi bi-download" /> Export Applications</a>
            <a href="/api/admin/enquiries/export?type=contact" download className={cx(styles.btn, styles.quickBtn)}><i className="bi bi-download" /> Export Messages</a>
            <a href="/" target="_blank" rel="noopener noreferrer" className={cx(styles.btn, styles.quickBtn)}><i className="bi bi-box-arrow-up-right" /> View Website</a>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}

export default function AdminHome({ loggedIn, configured, email, dash }: Props) {
  return loggedIn && dash ? <Dashboard email={email} dash={dash} /> : <LoginForm configured={configured} />;
}

const field = (e: Enquiry, label: string) => e.fields.find(([k]) => k === label)?.[1] || '';

function summarise(list: Enquiry[], detail: (e: Enquiry) => string): EnquirySummary {
  const weekAgo = new Date(Date.now() - 7 * 24 * 3600 * 1000).toISOString();
  return {
    total: list.length,
    week: list.filter((e) => e.createdAt >= weekAgo).length,
    recent: list.slice(0, 5).map((e) => ({ id: e.id, name: e.name, detail: detail(e).slice(0, 90), createdAt: e.createdAt })),
  };
}

/** The five most frequent values, ignoring letter case. */
function topCounts(values: string[]): [string, number][] {
  const counts = new Map<string, [string, number]>();
  values.filter(Boolean).forEach((v) => {
    const key = v.toLowerCase();
    const [label, n] = counts.get(key) || [v, 0];
    counts.set(key, [label, n + 1]);
  });
  return Array.from(counts.values()).sort((a, b) => b[1] - a[1]).slice(0, 5);
}

export const getServerSideProps: GetServerSideProps<Props> = async ({ req, res }) => {
  adminPageHeaders(res);
  const email = getSessionEmail(req);
  if (!email) return { props: { loggedIn: false, configured: isAuthConfigured(), email: '', dash: null } };

  const posts = listPosts();
  const byUpdated = [...posts].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  // A damaged submissions file must not lock the admin out of the dashboard.
  let enquiries: Enquiry[] = [];
  let enquiryError = false;
  try {
    enquiries = listEnquiries();
  } catch (error) {
    console.error('[dashboard] reading submissions failed', error);
    enquiryError = true;
  }
  const applications = enquiries.filter((e) => e.type === 'distributor');
  const messages = enquiries.filter((e) => e.type === 'contact');
  const dash: DashData = {
    applications: summarise(applications, (e) => [field(e, 'Company'), field(e, 'Country')].filter(Boolean).join(', ')),
    messages: summarise(messages, (e) => field(e, 'Message')),
    sectors: topCounts(applications.flatMap((e) => field(e, 'Sectors served').split(', '))),
    countries: topCounts(applications.map((e) => field(e, 'Country'))),
    catalogue: catalogueInfo(),
    enquiryError,
    total: posts.length,
    published: posts.filter((p) => p.status === 'published').length,
    drafts: posts.filter((p) => p.status !== 'published').length,
    lastUpdated: byUpdated[0]?.updatedAt || null,
    recent: byUpdated.slice(0, 5).map(({ id, title, status, updatedAt, coverImage }) => ({ id, title, status, updatedAt, coverImage })),
  };
  return { props: { loggedIn: true, configured: true, email, dash } };
};
