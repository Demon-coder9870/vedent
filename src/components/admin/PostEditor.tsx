import React, { useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import styles from '@/styles/Admin.module.css';
import { markdownToHtml } from '@/lib/blog/markdown';

export interface EditablePost {
  id?: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  coverImage: string;
  category: string;
  author: string;
  status: 'draft' | 'published';
  seoTitle: string;
  seoDescription: string;
  focusKeyword: string;
}

export const EMPTY_POST: EditablePost = {
  title: '',
  slug: '',
  excerpt: '',
  content: '',
  coverImage: '',
  category: '',
  author: 'VEDVET Team',
  status: 'draft',
  seoTitle: '',
  seoDescription: '',
  focusKeyword: '',
};

const CATEGORIES = ['Poultry', 'Swine', 'Livestock', 'Aqua', 'Pets', 'General'];
const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(' ');

function slugify(text: string) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 90);
}

export default function PostEditor({ initial }: { initial: EditablePost }) {
  const router = useRouter();
  const [post, setPost] = useState<EditablePost>(initial);
  const [slugTouched, setSlugTouched] = useState(Boolean(initial.id));
  const [tab, setTab] = useState<'write' | 'preview'>('write');
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const fileRef = useRef<HTMLInputElement | null>(null);

  const previewHtml = useMemo(() => markdownToHtml(post.content), [post.content]);

  // Live focus-keyword checklist
  const keywordChecks = useMemo(() => {
    const kw = post.focusKeyword.trim().toLowerCase();
    if (!kw) return [];
    const has = (s: string) => s.toLowerCase().includes(kw);
    const kwSlug = slugify(kw);
    return [
      { label: 'In SEO title', ok: has(post.seoTitle || post.title) },
      { label: 'In URL', ok: Boolean(kwSlug) && post.slug.includes(kwSlug) },
      { label: 'In meta description', ok: has(post.seoDescription || post.excerpt) },
      { label: 'In content', ok: has(post.content) },
    ];
  }, [post.focusKeyword, post.seoTitle, post.title, post.slug, post.seoDescription, post.excerpt, post.content]);

  const set = <K extends keyof EditablePost>(key: K, value: EditablePost[K]) =>
    setPost((p) => ({ ...p, [key]: value }));

  const onTitle = (value: string) => {
    setPost((p) => ({ ...p, title: value, slug: slugTouched ? p.slug : slugify(value) }));
  };

  const uploadCover = async (file: File) => {
    setError('');
    if (!/^image\/(png|jpeg|webp)$/.test(file.type)) {
      setError('Please choose a PNG, JPG or WEBP image.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('Image must be under 5 MB.');
      return;
    }
    setUploading(true);
    try {
      const dataUrl: string = await new Promise((resolve, reject) => {
        const r = new FileReader();
        r.onload = () => resolve(String(r.result));
        r.onerror = () => reject(new Error('read failed'));
        r.readAsDataURL(file);
      });
      const res = await fetch('/api/admin/upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dataUrl }),
      });
      if (res.status === 401) {
        router.replace('/admin');
        return;
      }
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Upload failed');
      set('coverImage', data.url);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Upload failed');
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const save = async (status: 'draft' | 'published') => {
    setError('');
    setMessage('');
    if (!post.title.trim()) {
      setError('Please enter a title.');
      return;
    }
    setSaving(true);
    try {
      const res = await fetch(post.id ? `/api/admin/posts/${post.id}` : '/api/admin/posts', {
        method: post.id ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...post, status }),
      });
      if (res.status === 401) {
        router.replace('/admin');
        return;
      }
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Save failed');
      const saved = data.post as EditablePost;
      setPost(saved);
      setSlugTouched(true);
      setMessage(status === 'published' ? 'Published! The post is now live on the blog.' : 'Draft saved. It is not visible on the website.');
      if (!post.id && saved.id) router.replace(`/admin/blog/${saved.id}`, undefined, { scroll: false });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const isPublished = post.status === 'published';
  const busy = saving || uploading;

  return (
    <>
      <div className={styles.pageHead}>
        <div>
          <h1 className={styles.h1}>{post.id ? 'Edit Post' : 'Add New Post'}</h1>
          <p className={styles.pageSub}>{post.id ? 'Update the article and click Update to save changes.' : 'Write a new article for the VEDVET blog.'}</p>
        </div>
        <div className={styles.actionsBar}>
          <Link href="/admin/blog" className={cx(styles.btn, styles.btnLight)}>
            <i className="bi bi-arrow-left" /> All Posts
          </Link>
          {isPublished && post.slug && (
            <a className={cx(styles.btn, styles.btnLight)} href={`/blog/${post.slug}`} target="_blank" rel="noopener noreferrer">
              <i className="bi bi-eye" /> View Live
            </a>
          )}
        </div>
      </div>

      {error && (
        <div className={styles.error} role="alert">
          <i className="bi bi-exclamation-circle" /> {error}
        </div>
      )}
      {message && (
        <div className={styles.success} role="status">
          <i className="bi bi-check2-circle" /> {message}
        </div>
      )}

      <div className={styles.editorGrid}>
        {/* ---------- Main column ---------- */}
        <div className={styles.card}>
          <div className={styles.field}>
            <label className={styles.label} htmlFor="title">Post title *</label>
            <input id="title" className={styles.input} value={post.title} onChange={(e) => onTitle(e.target.value)} maxLength={200} placeholder="e.g. How to prevent coccidiosis in poultry" />
          </div>

          <div className={styles.field}>
            <label className={styles.label} htmlFor="slug">
              URL <span className={styles.hint}>· vedvet.com/blog/{post.slug || 'your-post-url'}</span>
            </label>
            <input
              id="slug"
              className={styles.input}
              value={post.slug}
              onChange={(e) => {
                setSlugTouched(true);
                set('slug', slugify(e.target.value));
              }}
              maxLength={90}
            />
          </div>

          <div className={styles.field}>
            <label className={styles.label} htmlFor="excerpt">
              Short summary <span className={styles.hint}>· shown on the blog page</span>
            </label>
            <textarea id="excerpt" className={styles.textarea} value={post.excerpt} onChange={(e) => set('excerpt', e.target.value)} maxLength={400} rows={3} />
            <div className={styles.counter}>{post.excerpt.length}/400</div>
          </div>

          <div className={styles.field} style={{ marginBottom: 12 }}>
            <span className={styles.label}>Content</span>
            <div className={styles.editorTabs}>
              <button type="button" className={cx(styles.tab, tab === 'write' && styles.tabActive)} onClick={() => setTab('write')}>
                <i className="bi bi-pencil" /> Write
              </button>
              <button type="button" className={cx(styles.tab, tab === 'preview' && styles.tabActive)} onClick={() => setTab('preview')}>
                <i className="bi bi-eye" /> Preview
              </button>
            </div>
            {tab === 'write' ? (
              <textarea
                aria-label="Content"
                className={cx(styles.textarea, styles.contentArea)}
                value={post.content}
                onChange={(e) => set('content', e.target.value)}
                placeholder={'## Heading\n\nWrite your paragraph here. Use **bold** for important words.\n\n- Bullet point\n- Another point\n\n[Link to VEDTOX](/products/poultry/vedtox)'}
              />
            ) : (
              <div className={styles.preview} dangerouslySetInnerHTML={{ __html: previewHtml || '<p style="color:#94a3b8">Nothing to preview yet.</p>' }} />
            )}
          </div>

          <div className={styles.helpBox}>
            <strong>Formatting:</strong> <code>## Heading</code> <code>### Sub-heading</code> <code>**bold**</code> <code>*italic*</code> <code>- bullet</code>{' '}
            <code>1. numbered</code> <code>&gt; quote</code> <code>[text](https://link)</code> <code>![alt](image-url)</code> — leave an empty line between paragraphs.
          </div>
        </div>

        {/* ---------- Sidebar ---------- */}
        <div className={styles.editorSide}>
          <div className={styles.card}>
            <h2 className={styles.sectionTitle}>
              <i className="bi bi-send" /> Publish
            </h2>
            <div className={styles.statusRow}>
              <span className={styles.muted}>Status</span>
              <span className={cx(styles.badge, isPublished ? styles.badgePublished : styles.badgeDraft)}>{isPublished ? 'Published' : 'Draft'}</span>
            </div>
            <div className={styles.actionsBar}>
              <button type="button" disabled={busy} className={cx(styles.btn, styles.btnPrimary)} style={{ flex: 1 }} onClick={() => save('published')}>
                <i className="bi bi-check2-circle" /> {saving ? 'Saving…' : isPublished ? 'Update' : 'Publish'}
              </button>
              <button type="button" disabled={busy} className={cx(styles.btn, styles.btnLight)} style={{ flex: 1 }} onClick={() => save('draft')}>
                {isPublished ? 'Unpublish' : 'Save Draft'}
              </button>
            </div>
          </div>

          <div className={styles.card}>
            <h2 className={styles.sectionTitle}>
              <i className="bi bi-image" /> Cover Image
            </h2>
            {post.coverImage ? (
              <img src={post.coverImage} alt="Cover preview" title="Cover preview" className={cx(styles.coverBox, styles.coverImg)} />
            ) : (
              <button type="button" className={styles.coverBox} onClick={() => fileRef.current?.click()} style={{ cursor: 'pointer' }}>
                <i className="bi bi-image" />
                Click to upload
              </button>
            )}
            <input
              ref={fileRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              style={{ display: 'none' }}
              onChange={(e) => e.target.files?.[0] && uploadCover(e.target.files[0])}
            />
            <div className={styles.actionsBar}>
              <button type="button" disabled={uploading} className={cx(styles.btn, styles.btnLight, styles.btnSmall)} onClick={() => fileRef.current?.click()}>
                <i className="bi bi-upload" /> {uploading ? 'Uploading…' : post.coverImage ? 'Change' : 'Upload'}
              </button>
              {post.coverImage && (
                <button type="button" className={cx(styles.btn, styles.btnDanger, styles.btnSmall)} onClick={() => set('coverImage', '')}>
                  <i className="bi bi-trash3" /> Remove
                </button>
              )}
            </div>
            <p className={styles.hint} style={{ margin: '10px 0 0' }}>PNG, JPG or WEBP · max 5 MB · best size 1200×630</p>
          </div>

          <div className={styles.card}>
            <h2 className={styles.sectionTitle}>
              <i className="bi bi-tags" /> Details
            </h2>
            <div className={styles.field}>
              <label className={styles.label} htmlFor="category">Category</label>
              <select id="category" className={styles.select} value={post.category} onChange={(e) => set('category', e.target.value)}>
                <option value="">— None —</option>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div className={styles.field} style={{ marginBottom: 0 }}>
              <label className={styles.label} htmlFor="author">Author</label>
              <input id="author" className={styles.input} value={post.author} onChange={(e) => set('author', e.target.value)} maxLength={80} />
            </div>
          </div>

          <div className={styles.card}>
            <h2 className={styles.sectionTitle}>
              <i className="bi bi-search" /> SEO <span className={styles.hint}>(optional)</span>
            </h2>
            <div className={styles.field}>
              <label className={styles.label} htmlFor="focusKeyword">
                Focus keyword <span className={styles.hint}>· main search phrase for this post</span>
              </label>
              <div className={styles.inputIconWrap}>
                <i className="bi bi-key" />
                <input
                  id="focusKeyword"
                  className={styles.input}
                  value={post.focusKeyword}
                  onChange={(e) => set('focusKeyword', e.target.value)}
                  maxLength={100}
                  placeholder="e.g. coccidiosis in poultry"
                />
              </div>
              {keywordChecks.length > 0 && (
                <ul className={styles.kwList} aria-label="Focus keyword checks">
                  {keywordChecks.map((c) => (
                    <li key={c.label} className={c.ok ? styles.kwOk : styles.kwNo}>
                      <i className={c.ok ? 'bi bi-check-circle-fill' : 'bi bi-circle'} /> {c.label}
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div className={styles.field}>
              <label className={styles.label} htmlFor="seoTitle">SEO title <span className={styles.hint}>· defaults to post title</span></label>
              <input id="seoTitle" className={styles.input} value={post.seoTitle} onChange={(e) => set('seoTitle', e.target.value)} maxLength={200} />
              <div className={styles.counter}>{post.seoTitle.length}/60 recommended</div>
            </div>
            <div className={styles.field} style={{ marginBottom: 0 }}>
              <label className={styles.label} htmlFor="seoDescription">Meta description <span className={styles.hint}>· defaults to summary</span></label>
              <textarea id="seoDescription" className={styles.textarea} value={post.seoDescription} onChange={(e) => set('seoDescription', e.target.value)} maxLength={320} rows={3} />
              <div className={styles.counter}>{post.seoDescription.length}/160 recommended</div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
