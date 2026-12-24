import React, { useState } from 'react';
import { useRouter } from 'next/router';
import styles from '@/styles/Admin.module.css';
import AdminLayout from '@/components/admin/AdminLayout';
import type { Enquiry, EnquiryType } from '@/lib/enquiries/store';

const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(' ');

type Catalogue = { size: number; updatedAt: string } | null;

// India time, so the server and the browser print the same thing.
const fmt = (iso: string) =>
  new Date(iso).toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' });

const PAGES = {
  distributor: { title: 'Distributor Applications', sub: 'Applications sent through the Become a Distributor form.', noun: 'application' },
  contact: { title: 'Contact Messages', sub: 'Messages sent through the Contact Us form.', noun: 'message' },
};

// Columns of the distributor table: one for each field on the form, always shown.
const COLUMNS = ['Full name', 'Company', 'Country', 'City', 'Business email', 'Phone / WhatsApp', 'Type of business', 'Years in business', 'Sectors served'];

interface Props {
  type: EnquiryType;
  email: string;
  items: Enquiry[];
  /** Only used on the distributor page. */
  catalogue?: Catalogue;
}

export default function SubmissionsList({ type, email, items: initial, catalogue: initialCatalogue = null }: Props) {
  const { title, sub, noun } = PAGES[type];
  const router = useRouter();
  const [items, setItems] = useState(initial);
  const [catalogue, setCatalogue] = useState(initialCatalogue);
  const [uploading, setUploading] = useState(false);
  const [query, setQuery] = useState('');
  const [openId, setOpenId] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const q = query.trim().toLowerCase();
  const visible = items.filter((e) => !q || e.fields.some(([, v]) => v.toLowerCase().includes(q)));

  // Any other saved field gets a column too, as soon as one application has a value for it.
  const columns = [
    ...COLUMNS,
    ...Array.from(new Set(items.flatMap((e) => e.fields.filter(([k, v]) => !COLUMNS.includes(k) && v !== '—').map(([k]) => k)))),
  ];

  const clear = () => {
    setError('');
    setNotice('');
  };

  const remove = async (item: Enquiry) => {
    if (!window.confirm(`Delete the ${noun} from "${item.name}"?\n\nThis cannot be undone.`)) return;
    clear();
    const res = await fetch(`/api/admin/enquiries/${item.id}`, { method: 'DELETE' });
    if (res.status === 401) return router.replace('/admin');
    if (!res.ok) return setError('Could not delete it. Please try again.');
    setItems((list) => list.filter((x) => x.id !== item.id));
    setNotice(`The ${noun} from "${item.name}" was deleted.`);
  };

  const upload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const input = e.target;
    const file = input.files?.[0];
    if (!file) return;
    clear();
    setUploading(true);
    try {
      const res = await fetch('/api/admin/catalogue', { method: 'POST', headers: { 'Content-Type': 'application/pdf' }, body: file });
      if (res.status === 401) return void router.replace('/admin');
      if (res.status === 413) throw new Error('The PDF is too large for the server. Please use a smaller file.');
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Upload failed.');
      setCatalogue(data.catalogue);
      setNotice('Catalogue uploaded. Applicants can now download it.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
      input.value = '';
    }
  };

  return (
    <AdminLayout title={title} email={email} crumbs={[{ label: title }]}>
      <div className={styles.pageHead}>
        <div>
          <h1 className={styles.h1}>{title}</h1>
          <p className={styles.pageSub}>{sub}</p>
        </div>
        <a href={`/api/admin/enquiries/export?type=${type}`} download className={cx(styles.btn, styles.btnPrimary)}>
          <i className="bi bi-download" /> Export to Excel (CSV)
        </a>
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

      {type === 'distributor' && (
        <div className={cx(styles.card, styles.catalogueCard)}>
          <div>
            <h2 className={styles.cardTitle}>Product catalogue (PDF)</h2>
            <p className={styles.pageSub}>
              {catalogue
                ? `${(catalogue.size / 1024 / 1024).toFixed(1)} MB, uploaded ${fmt(catalogue.updatedAt)}. Applicants are offered this file after they apply.`
                : 'No catalogue uploaded yet. The download button appears after an application only once you upload one.'}
            </p>
          </div>
          <div className={styles.actionsBar}>
            {catalogue && (
              <a href="/api/catalogue" download className={cx(styles.btn, styles.btnLight)}>
                <i className="bi bi-file-earmark-pdf" /> Download
              </a>
            )}
            <label className={cx(styles.btn, styles.btnPrimary)}>
              <i className="bi bi-upload" /> {uploading ? 'Uploading…' : catalogue ? 'Replace PDF' : 'Upload PDF'}
              <input type="file" accept="application/pdf" onChange={upload} disabled={uploading} className={styles.fileInput} />
            </label>
          </div>
        </div>
      )}

      <div className={cx(styles.card, styles.flush)}>
        <div className={styles.listBar}>
          <span className={styles.muted}>
            {items.length} {items.length === 1 ? noun : `${noun}s`}
          </span>
          <div className={styles.search}>
            <i className="bi bi-search" />
            <input className={styles.input} placeholder={`Search ${noun}s…`} value={query} onChange={(e) => setQuery(e.target.value)} aria-label={`Search ${noun}s`} />
          </div>
        </div>

        {visible.length === 0 ? (
          <div className={styles.empty}>
            <i className={cx('bi bi-inbox', styles.emptyIcon)} />
            <h3>{items.length === 0 ? `No ${noun}s yet` : `No matching ${noun}s`}</h3>
            <p>{items.length === 0 ? `New ${noun}s will appear here.` : 'Try a different search.'}</p>
          </div>
        ) : type === 'distributor' ? (
          <div className={styles.tableScroll}>
            <table className={styles.wideTable}>
              <thead>
                <tr>
                  <th>Received (IST)</th>
                  {columns.map((c) => (
                    <th key={c}>{c}</th>
                  ))}
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((item) => {
                  const values = new Map(item.fields);
                  return (
                    <tr key={item.id}>
                      <td>{fmt(item.createdAt)}</td>
                      {columns.map((c) => (
                        <td key={c}>{c === 'Business email' ? <a href={`mailto:${item.email}`}>{item.email}</a> : values.get(c) || '—'}</td>
                      ))}
                      <td>
                        <button type="button" onClick={() => remove(item)} className={cx(styles.iconBtn, styles.iconBtnDanger)} title="Delete" aria-label={`Delete ${noun} from ${item.name}`}>
                          <i className="bi bi-trash3" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <table className={styles.table}>
            <thead>
              <tr>
                <th>From</th>
                <th>Received (IST)</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((item) => (
                <React.Fragment key={item.id}>
                  <tr>
                    <td>
                      <div className={styles.postTitle}>{item.name}</div>
                      <a href={`mailto:${item.email}`} className={styles.postSlug}>{item.email}</a>
                    </td>
                    <td className={styles.muted}>{fmt(item.createdAt)}</td>
                    <td>
                      <div className={styles.rowActions}>
                        <button type="button" onClick={() => setOpenId(openId === item.id ? '' : item.id)} className={cx(styles.btn, styles.btnLight, styles.btnSmall)} aria-expanded={openId === item.id}>
                          {openId === item.id ? 'Hide' : 'View'}
                        </button>
                        <button type="button" onClick={() => remove(item)} className={cx(styles.iconBtn, styles.iconBtnDanger)} title="Delete" aria-label={`Delete ${noun} from ${item.name}`}>
                          <i className="bi bi-trash3" />
                        </button>
                      </div>
                    </td>
                  </tr>
                  {openId === item.id && (
                    <tr>
                      <td colSpan={3}>
                        <dl className={styles.details}>
                          {item.fields.map(([label, value]) => (
                            <React.Fragment key={label}>
                              <dt>{label}</dt>
                              <dd>{value}</dd>
                            </React.Fragment>
                          ))}
                        </dl>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </AdminLayout>
  );
}
