import React, { useEffect, useMemo, useState } from 'react';
import type { GetServerSideProps } from 'next';
import { useRouter } from 'next/router';
import styles from '@/styles/Admin.module.css';
import AdminLayout from '@/components/admin/AdminLayout';
import { adminPageHeaders, getSessionEmail } from '@/lib/blog/auth';
import { listSeoPages, type SeoPage } from '@/lib/meta-tags/pages';
import { getSeoDefault, readSeoOverrides } from '@/lib/meta-tags/store';
import { SEO_DESCRIPTION_MAX, SEO_KEYWORDS_MAX, SEO_TITLE_MAX, type SeoOverride } from '@/lib/meta-tags/constants';

const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(' ');

type SeoMap = Record<string, SeoOverride>;
type Filter = 'all' | 'custom' | 'default';

interface Props {
  email: string;
  pages: SeoPage[];
  defaults: SeoMap;
  overrides: SeoMap;
}

const EMPTY: SeoOverride = { title: '', description: '', keywords: '' };

export default function AdminSeo({ email, pages, defaults, overrides: initial }: Props) {
  const router = useRouter();
  const [overrides, setOverrides] = useState<SeoMap>(initial);
  const [filter, setFilter] = useState<Filter>('all');
  const [group, setGroup] = useState('');
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState<string | null>(null);
  const [form, setForm] = useState<SeoOverride>(EMPTY);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const groups = useMemo(() => Array.from(new Set(pages.map((p) => p.group))), [pages]);
  const isCustom = (path: string) => Boolean(overrides[path]);

  /** What the page shows now: custom value where set, otherwise the page's default. */
  const effective = (path: string): SeoOverride => {
    const d = defaults[path] || EMPTY;
    const o = overrides[path] || EMPTY;
    return { title: o.title || d.title, description: o.description || d.description, keywords: o.keywords || d.keywords };
  };

  const counts = {
    all: pages.length,
    custom: pages.filter((p) => isCustom(p.path)).length,
    default: pages.filter((p) => !isCustom(p.path)).length,
  };

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return pages.filter((p) => {
      const custom = Boolean(overrides[p.path]);
      if (filter === 'custom' && !custom) return false;
      if (filter === 'default' && custom) return false;
      if (group && p.group !== group) return false;
      if (!q) return true;
      const d = defaults[p.path] || EMPTY;
      const o = overrides[p.path] || EMPTY;
      const e = { title: o.title || d.title, description: o.description || d.description, keywords: o.keywords || d.keywords };
      return [p.label, p.path, e.title, e.description, e.keywords].some((s) => s.toLowerCase().includes(q));
    });
  }, [pages, defaults, overrides, filter, group, query]);

  const openEditor = (path: string) => {
    if (editing === path) return setEditing(null);
    setEditing(path);
    setError('');
    setForm(effective(path));
  };

  const set = (k: keyof SeoOverride, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const editingPage = editing ? pages.find((p) => p.path === editing) || null : null;
  const editingDefault = (editing && defaults[editing]) || EMPTY;
  const closeEditor = () => {
    if (saving) return;
    setEditing(null);
    setError('');
  };

  // Popup: close with Esc, and stop the page behind from scrolling while it is open.
  useEffect(() => {
    if (!editing) return;
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape' && !saving) {
        setEditing(null);
        setError('');
      }
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [editing, saving]);

  const save = async (path: string, values: SeoOverride) => {
    setSaving(true);
    setError('');
    try {
      const res = await fetch('/api/admin/seo', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ path, ...values }),
      });
      if (res.status === 401) return router.replace('/admin');
      const data = await res.json().catch(() => ({}));
      if (!res.ok) return setError(data.error || 'Could not save. Please try again.');
      setOverrides((all) => {
        const next = { ...all };
        if (data.override) next[path] = data.override;
        else delete next[path];
        return next;
      });
      setEditing(null);
    } catch {
      setError('Could not save. Please check your connection and try again.');
    } finally {
      setSaving(false);
    }
  };

  const tabs: { key: Filter; label: string }[] = [
    { key: 'all', label: 'All pages' },
    { key: 'custom', label: 'Custom' },
    { key: 'default', label: 'Default' },
  ];

  return (
    <AdminLayout title="SEO Meta Tags" email={email} crumbs={[{ label: 'SEO' }, { label: 'Meta Tags' }]}>
      <div className={styles.pageHead}>
        <div>
          <h1 className={styles.h1}>SEO Meta Tags</h1>
          <p className={styles.pageSub}>
            Meta title, description and keywords for every page of the website. Click a page to edit; changes go live immediately.
            Blog posts are edited in their own post editor.
          </p>
        </div>
      </div>

      {error && !editing && (
        <div className={styles.error} role="alert">
          <i className="bi bi-exclamation-circle" /> {error}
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
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <select className={styles.select} value={group} onChange={(e) => setGroup(e.target.value)} aria-label="Filter by section">
              <option value="">All sections</option>
              {groups.map((g) => (
                <option key={g} value={g}>{g}</option>
              ))}
            </select>
            <div className={styles.search}>
              <i className="bi bi-search" />
              <input className={styles.input} placeholder="Search pages, titles, keywords…" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search pages" />
            </div>
          </div>
        </div>

        {visible.length === 0 ? (
          <div className={styles.empty}>
            <i className={cx('bi bi-search', styles.emptyIcon)} />
            <h3>No matching pages</h3>
            <p>Try a different search or filter.</p>
          </div>
        ) : (
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Page</th>
                <th>Meta title &amp; description</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((p) => {
                const e = effective(p.path);
                const custom = isCustom(p.path);
                return (
                  <React.Fragment key={p.path}>
                    <tr>
                      <td>
                        <div style={{ minWidth: 0 }}>
                          <button type="button" onClick={() => openEditor(p.path)} className={styles.postTitle} style={{ background: 'none', border: 0, padding: 0, cursor: 'pointer', textAlign: 'left' }}>
                            {p.label}
                          </button>
                          <div className={styles.postSlug}>{p.path}</div>
                        </div>
                      </td>
                      <td style={{ maxWidth: 520 }}>
                        <div style={{ fontWeight: 500 }}>{e.title || <span className={styles.muted}>—</span>}</div>
                        <div className={styles.muted} style={{ fontSize: 13, marginTop: 2 }}>{e.description || '—'}</div>
                      </td>
                      <td>
                        <span className={cx(styles.badge, custom ? styles.badgePublished : styles.badgeDraft)}>{custom ? 'Custom' : 'Default'}</span>
                      </td>
                      <td>
                        <div className={styles.rowActions}>
                          <button type="button" onClick={() => openEditor(p.path)} className={styles.iconBtn} title="Edit meta tags" aria-label={`Edit meta tags for ${p.label}`}>
                            <i className="bi bi-pencil-square" />
                          </button>
                          <a href={p.path} target="_blank" rel="noopener noreferrer" className={styles.iconBtn} title="View on website" aria-label={`View ${p.label}`}>
                            <i className="bi bi-eye" />
                          </a>
                        </div>
                      </td>
                    </tr>
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {editingPage && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="seo-modal-title"
          onClick={closeEditor}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1000,
            background: 'rgba(15, 23, 42, 0.45)',
            backdropFilter: 'blur(6px)',
            WebkitBackdropFilter: 'blur(6px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
          }}
        >
          <div
            className={styles.card}
            onClick={(ev) => ev.stopPropagation()}
            style={{ width: '100%', maxWidth: 680, maxHeight: 'calc(100vh - 32px)', overflowY: 'auto', padding: 24, boxShadow: '0 24px 60px rgba(15, 23, 42, 0.3)' }}
          >
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12, marginBottom: 18 }}>
              <div style={{ minWidth: 0 }}>
                <h2 id="seo-modal-title" className={styles.cardTitle} style={{ margin: 0 }}>Edit meta tags · {editingPage.label}</h2>
                <div className={styles.postSlug} style={{ marginTop: 4 }}>{editingPage.path}</div>
              </div>
              <button type="button" className={styles.iconBtn} onClick={closeEditor} aria-label="Close" title="Close">
                <i className="bi bi-x-lg" />
              </button>
            </div>

            {error && (
              <div className={styles.error} role="alert" style={{ marginBottom: 16 }}>
                <i className="bi bi-exclamation-circle" /> {error}
              </div>
            )}

            <div style={{ display: 'grid', gap: 16 }}>
              <div className={styles.field}>
                <label className={styles.label} htmlFor="seo-title">Meta title</label>
                <input id="seo-title" autoFocus className={styles.input} value={form.title} maxLength={SEO_TITLE_MAX} onChange={(ev) => set('title', ev.target.value)} placeholder={editingDefault.title} />
                <div className={styles.counter}>{form.title.length}/60 recommended</div>
              </div>

              <div className={styles.field}>
                <label className={styles.label} htmlFor="seo-desc">Meta description</label>
                <textarea id="seo-desc" className={styles.textarea} rows={3} value={form.description} maxLength={SEO_DESCRIPTION_MAX} onChange={(ev) => set('description', ev.target.value)} placeholder={editingDefault.description} />
                <div className={styles.counter}>{form.description.length}/160 recommended</div>
              </div>

              <div className={styles.field}>
                <label className={styles.label} htmlFor="seo-kw">Meta keywords <span className={styles.hint}>· separate with commas</span></label>
                <textarea id="seo-kw" className={styles.textarea} rows={3} value={form.keywords} maxLength={SEO_KEYWORDS_MAX} onChange={(ev) => set('keywords', ev.target.value)} placeholder={editingDefault.keywords} />
                <div className={styles.counter}>
                  {form.keywords.split(',').map((k) => k.trim()).filter(Boolean).length} keywords
                </div>
              </div>

              <div className={styles.hint}>An empty field uses the page&apos;s original value.</div>

              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                {isCustom(editingPage.path) && (
                  <button type="button" className={cx(styles.btn, styles.btnLight)} disabled={saving} onClick={() => save(editingPage.path, EMPTY)} style={{ marginRight: 'auto' }}>
                    <i className="bi bi-arrow-counterclockwise" /> Reset to original
                  </button>
                )}
                <button type="button" className={cx(styles.btn, styles.btnLight)} disabled={saving} onClick={closeEditor}>
                  Cancel
                </button>
                <button type="button" className={cx(styles.btn, styles.btnPrimary)} disabled={saving} onClick={() => save(editingPage.path, form)}>
                  <i className="bi bi-check2" /> {saving ? 'Saving…' : 'Save'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}

export const getServerSideProps: GetServerSideProps<Props> = async ({ req, res }) => {
  adminPageHeaders(res);
  const email = getSessionEmail(req);
  if (!email) return { redirect: { destination: '/admin', permanent: false } };
  const pages = listSeoPages();
  const stored = readSeoOverrides();
  const defaults: SeoMap = {};
  const overrides: SeoMap = {};
  pages.forEach((p) => {
    defaults[p.path] = getSeoDefault(p.path);
    const o = stored[p.path];
    if (o && (o.title || o.description || o.keywords)) {
      overrides[p.path] = { title: o.title || '', description: o.description || '', keywords: o.keywords || '' };
    }
  });
  return { props: { email, pages, defaults, overrides } };
};
