import React, { useEffect, useState } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import styles from '@/styles/Admin.module.css';

export interface Crumb {
  label: string;
  href?: string;
}

interface Props {
  title: string;
  email: string;
  crumbs?: Crumb[];
  postCount?: number;
  children: React.ReactNode;
}

const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(' ');

export default function AdminLayout({ title, email, crumbs = [], postCount, children }: Props) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const path = router.pathname;

  useEffect(() => {
    const close = () => setOpen(false);
    router.events.on('routeChangeStart', close);
    return () => router.events.off('routeChangeStart', close);
  }, [router.events]);

  const logout = async () => {
    await fetch('/api/admin/logout', { method: 'POST' }).catch(() => {});
    router.replace('/admin');
  };

  const initials = (email.split('@')[0] || 'A').slice(0, 2).toUpperCase();

  return (
    <div className={styles.page}>
      <Head>
        <title>{`${title} | VEDVET Admin`}</title>
        <meta name="robots" content="noindex, nofollow" />
      </Head>

      <div className={styles.shell}>
        {/* ---------- Sidebar ---------- */}
        <aside className={cx(styles.sidebar, open && styles.sidebarOpen)} aria-label="Admin navigation">
          <Link href="/admin" className={styles.sideBrand}>
            <img src="/images/vedvet-logo.png" alt="VEDVET" title="VEDVET" />
            <span className={styles.sideBrandText}>
              <strong>VEDVET</strong>
              <span>Admin Panel</span>
            </span>
          </Link>

          <nav className={styles.sideNav}>
            <div className={styles.sideGroup}>
              <div className={styles.sideGroupLabel}>Main</div>
              <Link href="/admin" className={cx(styles.sideLink, path === '/admin' && styles.sideLinkActive)}>
                <i className="bi bi-speedometer2" /> Dashboard
              </Link>
            </div>

            <div className={styles.sideGroup}>
              <div className={styles.sideGroupLabel}>Enquiries</div>
              <Link href="/admin/applications" className={cx(styles.sideLink, path === '/admin/applications' && styles.sideLinkActive)}>
                <i className="bi bi-briefcase" /> Distributor Applications
              </Link>
              <Link href="/admin/messages" className={cx(styles.sideLink, path === '/admin/messages' && styles.sideLinkActive)}>
                <i className="bi bi-envelope" /> Contact Messages
              </Link>
            </div>

            <div className={styles.sideGroup}>
              <div className={styles.sideGroupLabel}>Blog</div>
              <Link href="/admin/blog" className={cx(styles.sideLink, (path === '/admin/blog' || path === '/admin/blog/[id]') && styles.sideLinkActive)}>
                <i className="bi bi-journal-richtext" /> All Posts
                {typeof postCount === 'number' && <span className={styles.sideCount}>{postCount}</span>}
              </Link>
              <Link href="/admin/blog/new" className={cx(styles.sideLink, path === '/admin/blog/new' && styles.sideLinkActive)}>
                <i className="bi bi-plus-lg" /> Add New Post
              </Link>
            </div>

            <div className={styles.sideGroup}>
              <div className={styles.sideGroupLabel}>SEO</div>
              <Link href="/admin/seo" className={cx(styles.sideLink, path === '/admin/seo' && styles.sideLinkActive)}>
                <i className="bi bi-search" /> Meta Tags
              </Link>
            </div>

          </nav>

          <div className={styles.sideFoot}>
            <div className={styles.sideUser}>
              <div className={styles.avatar}>{initials}</div>
              <div className={styles.sideUserText}>
                <strong>Administrator</strong>
                <span title={email}>{email}</span>
              </div>
            </div>
            <button type="button" onClick={logout} className={styles.logoutBtn}>
              <i className="bi bi-box-arrow-right" /> Log out
            </button>
          </div>
        </aside>
        {open && <div className={styles.overlay} onClick={() => setOpen(false)} aria-hidden="true" />}

        {/* ---------- Main ---------- */}
        <div className={styles.main}>
          <header className={styles.topbar}>
            <button type="button" className={cx(styles.iconBtn, styles.menuBtn)} onClick={() => setOpen(true)} aria-label="Open menu">
              <i className="bi bi-list" />
            </button>
            <nav className={styles.crumbs} aria-label="Breadcrumb">
              <Link href="/admin">
                <i className="bi bi-house-door" />
              </Link>
              {crumbs.map((c, i) => (
                <React.Fragment key={i}>
                  <i className="bi bi-chevron-right" />
                  {c.href ? <Link href={c.href}>{c.label}</Link> : <span className={styles.crumbCurrent}>{c.label}</span>}
                </React.Fragment>
              ))}
            </nav>
            <div className={styles.topbarRight}>
              <Link href="/admin/blog/new" className={cx(styles.btn, styles.btnPrimary, styles.btnSmall, styles.hideSm)}>
                <i className="bi bi-plus-lg" /> New Post
              </Link>
              <div className={styles.avatar} title={email}>{initials}</div>
            </div>
          </header>

          <main className={styles.content}>{children}</main>
        </div>
      </div>
    </div>
  );
}
