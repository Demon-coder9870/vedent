import React, { useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import styles from '@/styles/Admin.module.css';
import { markdownToHtml, readingTimeMinutes } from '@/lib/blog/markdown';
import { htmlToMarkdown } from '@/lib/blog/fromHtml';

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
  faqs: { question: string; answer: string }[];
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
  faqs: [],
};

const CATEGORIES = ['Poultry', 'Swine', 'Livestock', 'Aqua', 'Pets', 'General'];
const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(' ');

type Tool = { icon: string; label: string; text?: string; run: () => void } | 'gap';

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
  const bodyRef = useRef<HTMLTextAreaElement | null>(null);
  const bodyImageRef = useRef<HTMLInputElement | null>(null);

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

  const setFaq = (index: number, key: 'question' | 'answer', value: string) =>
    setPost((p) => ({ ...p, faqs: p.faqs.map((f, i) => (i === index ? { ...f, [key]: value } : f)) }));

  const onTitle = (value: string) => {
    setPost((p) => ({ ...p, title: value, slug: slugTouched ? p.slug : slugify(value) }));
  };

  /** Uploads an image and returns its URL, or null if it failed. */
  const uploadImage = async (file: File): Promise<string | null> => {
    setError('');
    if (!/^image\/(png|jpeg|webp)$/.test(file.type)) {
      setError('Please choose a PNG, JPG or WEBP image.');
      return null;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('Image must be under 5 MB.');
      return null;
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
        return null;
      }
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Upload failed');
      return data.url as string;
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Upload failed');
      return null;
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
      if (bodyImageRef.current) bodyImageRef.current.value = '';
    }
  };

  const uploadCover = async (file: File) => {
    const url = await uploadImage(file);
    if (url) set('coverImage', url);
  };

  // ---------- Content toolbar ----------

  /** Replaces text in the content box (keeps Ctrl+Z working), then selects `from`–`to`. */
  const replaceText = (start: number, end: number, text: string, from: number, to = from) => {
    const el = bodyRef.current;
    if (!el) return;
    el.focus();
    el.setSelectionRange(start, end);
    if (!document.execCommand('insertText', false, text)) {
      set('content', el.value.slice(0, start) + text + el.value.slice(end));
    }
    window.requestAnimationFrame(() => el.setSelectionRange(from, to));
  };

  /** Puts marks around the selected words, e.g. **bold**. */
  const wrap = (mark: string, sample: string) => {
    const el = bodyRef.current;
    if (!el) return;
    const { selectionStart: s, selectionEnd: e, value } = el;
    const picked = value.slice(s, e).trim() || sample;
    const lead = /^\s*/.exec(value.slice(s, e))![0];
    const trail = value.slice(s, e).trim() ? /\s*$/.exec(value.slice(s, e))![0] : '';
    const from = s + lead.length + mark.length;
    replaceText(s, e, `${lead}${mark}${picked}${mark}${trail}`, from, from + picked.length);
  };

  /** Turns the selected lines into headings, lists or quotes (click again to undo). */
  const prefixLines = (kind: 'h2' | 'h3' | 'ul' | 'ol' | 'quote') => {
    const el = bodyRef.current;
    if (!el) return;
    const { selectionStart: s, selectionEnd: e, value } = el;
    const start = value.lastIndexOf('\n', s - 1) + 1;
    const nextBreak = value.indexOf('\n', e);
    const end = nextBreak === -1 ? value.length : nextBreak;
    const lines = value.slice(start, end).split('\n');
    const prefix = (i: number) => ({ h2: '## ', h3: '### ', ul: '- ', ol: `${i + 1}. `, quote: '> ' })[kind];
    const own = { h2: /^## /, h3: /^### /, ul: /^[-*] /, ol: /^\d+[.)] /, quote: /^> / }[kind];
    const remove = lines.every((l) => own.test(l));
    const text = lines
      .map((l, i) => {
        if (remove) return l.replace(own, '');
        return prefix(i) + l.replace(/^(#{1,3} |[-*] |\d+[.)] |> )/, '');
      })
      .join('\n');
    replaceText(start, end, text, start + text.length);
  };

  /** Inserts a block (image, table, divider) on its own lines. */
  const insertBlock = (block: string) => {
    const el = bodyRef.current;
    if (!el) return;
    const { selectionEnd: e, value } = el;
    const before = value.slice(0, e);
    const lead = !before || before.endsWith('\n\n') ? '' : before.endsWith('\n') ? '\n' : '\n\n';
    const text = `${lead}${block}\n\n`;
    replaceText(e, e, text, e + text.length);
  };

  /** Keeps headings, bold, links and lists when pasting from Google Docs or Word. */
  const onBodyPaste = (ev: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const html = ev.clipboardData.getData('text/html');
    const text = html ? htmlToMarkdown(html) : null;
    if (!text) return; // plain text pastes as usual
    ev.preventDefault();
    const { selectionStart: s, selectionEnd: e } = ev.currentTarget;
    replaceText(s, e, text, s + text.length);
  };

  const addLink = () => {
    const el = bodyRef.current;
    if (!el) return;
    const { selectionStart: s, selectionEnd: e, value } = el;
    const url = window.prompt('Paste the link (for example https://example.com or /contact)', 'https://')?.trim();
    if (!url || url === 'https://') return;
    const label = value.slice(s, e).trim() || 'link text';
    replaceText(s, e, `[${label}](${url.replace(/ /g, '%20')})`, s + 1, s + 1 + label.length);
  };

  const addBodyImage = async (file: File) => {
    const url = await uploadImage(file);
    if (!url) return;
    const alt = (window.prompt('Describe the image in a few words (helps Google)', '') || 'Blog image').replace(/[[\]]/g, '');
    insertBlock(`![${alt}](${url})`);
  };

  /** Enter continues a list; Enter on an empty item ends it. Ctrl+B / I / U / K shortcuts. */
  const onBodyKey = (ev: React.KeyboardEvent<HTMLTextAreaElement>) => {
    const el = ev.currentTarget;
    if (ev.ctrlKey || ev.metaKey) {
      const key = ev.key.toLowerCase();
      const action = { b: () => wrap('**', 'bold text'), i: () => wrap('*', 'italic text'), u: () => wrap('++', 'underlined text'), k: addLink }[key];
      if (action) {
        ev.preventDefault();
        action();
      }
      return;
    }
    if (ev.key !== 'Enter' || ev.shiftKey || el.selectionStart !== el.selectionEnd) return;
    const pos = el.selectionStart;
    const start = el.value.lastIndexOf('\n', pos - 1) + 1;
    const m = /^([-*]|(\d+)[.)]) (.*)$/.exec(el.value.slice(start, pos));
    if (!m) return;
    ev.preventDefault();
    if (!m[3].trim()) {
      replaceText(start, pos, '', start);
      return;
    }
    const next = `\n${m[2] ? `${Number(m[2]) + 1}.` : m[1]} `;
    replaceText(pos, pos, next, pos + next.length);
  };

  const tools: Tool[] = [
    { icon: 'bi-type-h2', text: 'H2', label: 'Heading', run: () => prefixLines('h2') },
    { icon: 'bi-type-h3', text: 'H3', label: 'Sub-heading', run: () => prefixLines('h3') },
    'gap',
    { icon: 'bi-type-bold', label: 'Bold (Ctrl+B)', run: () => wrap('**', 'bold text') },
    { icon: 'bi-type-italic', label: 'Italic (Ctrl+I)', run: () => wrap('*', 'italic text') },
    { icon: 'bi-type-underline', label: 'Underline (Ctrl+U)', run: () => wrap('++', 'underlined text') },
    { icon: 'bi-type-strikethrough', label: 'Strikethrough', run: () => wrap('~~', 'crossed text') },
    { icon: 'bi-highlighter', label: 'Highlight', run: () => wrap('==', 'highlighted text') },
    'gap',
    { icon: 'bi-list-ul', label: 'Bullet points', run: () => prefixLines('ul') },
    { icon: 'bi-list-ol', label: 'Numbered list', run: () => prefixLines('ol') },
    { icon: 'bi-quote', label: 'Quote / tip box', run: () => prefixLines('quote') },
    'gap',
    { icon: 'bi-link-45deg', label: 'Add link (Ctrl+K)', run: addLink },
    { icon: 'bi-image', label: 'Add image', run: () => bodyImageRef.current?.click() },
    { icon: 'bi-table', label: 'Add table', run: () => insertBlock('| Column 1 | Column 2 |\n| --- | --- |\n| Text | Text |\n| Text | Text |') },
    { icon: 'bi-hr', label: 'Divider line', run: () => insertBlock('---') },
  ];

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
            {tab === 'write' && (
              <div className={styles.toolbar} role="toolbar" aria-label="Text formatting">
                {tools.map((t, i) =>
                  t === 'gap' ? (
                    <span key={i} className={styles.toolGap} aria-hidden="true" />
                  ) : (
                    <button
                      key={t.label}
                      type="button"
                      className={styles.tool}
                      title={t.label}
                      aria-label={t.label}
                      disabled={uploading}
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={t.run}
                    >
                      {t.text ? <strong>{t.text}</strong> : <i className={`bi ${t.icon}`} aria-hidden="true" />}
                    </button>
                  )
                )}
                <input
                  ref={bodyImageRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  style={{ display: 'none' }}
                  onChange={(e) => e.target.files?.[0] && addBodyImage(e.target.files[0])}
                />
              </div>
            )}
            {tab === 'write' ? (
              <textarea
                ref={bodyRef}
                aria-label="Content"
                className={cx(styles.textarea, styles.contentArea)}
                onKeyDown={onBodyKey}
                onPaste={onBodyPaste}
                value={post.content}
                onChange={(e) => set('content', e.target.value)}
                placeholder={'## Heading\n\nWrite your paragraph here. Use **bold** for important words.\n\n- Bullet point\n- Another point\n\n[Link to VEDTOX](/products/poultry/vedtox)'}
              />
            ) : (
              <div className={styles.preview} dangerouslySetInnerHTML={{ __html: previewHtml || '<p style="color:#94a3b8">Nothing to preview yet.</p>' }} />
            )}
          </div>

          <div className={styles.helpBox}>
            <strong>Tip:</strong> you can paste straight from Google Docs or Word and the headings, bold text, links and lists stay. To format by hand, select your text, then click a button above to format it. Leave an empty line between paragraphs. Click <strong>Preview</strong> to see how it will look.
            <br />
            {post.content.split(/\s+/).filter(Boolean).length} words · {readingTimeMinutes(post.content)} min read
          </div>

          <div style={{ marginTop: 28, paddingTop: 22, borderTop: '1px solid #e2e8f0' }}>
            <h2 className={styles.sectionTitle}>
              <i className="bi bi-question-circle" /> FAQs <span className={styles.hint}>(FAQ schema)</span>
            </h2>
            <p className={styles.hint} style={{ margin: '0 0 14px' }}>
              These show at the bottom of the blog post and are added as FAQ schema for Google. Fill both the question and the answer, otherwise it is not saved.
            </p>
            {post.faqs.map((faq, i) => (
              <div key={i} style={{ border: '1px solid #e2e8f0', borderRadius: 10, padding: 14, marginBottom: 12 }}>
                <div className={styles.field}>
                  <label className={styles.label} htmlFor={`faq-q-${i}`}>Question {i + 1}</label>
                  <input id={`faq-q-${i}`} className={styles.input} value={faq.question} onChange={(e) => setFaq(i, 'question', e.target.value)} maxLength={300} placeholder="e.g. What causes poor gut health in poultry?" />
                </div>
                <div className={styles.field} style={{ marginBottom: 10 }}>
                  <label className={styles.label} htmlFor={`faq-a-${i}`}>Answer</label>
                  <textarea id={`faq-a-${i}`} className={styles.textarea} value={faq.answer} onChange={(e) => setFaq(i, 'answer', e.target.value)} maxLength={2000} rows={3} />
                </div>
                <button type="button" className={cx(styles.btn, styles.btnDanger, styles.btnSmall)} onClick={() => set('faqs', post.faqs.filter((_, x) => x !== i))}>
                  <i className="bi bi-trash3" /> Remove
                </button>
              </div>
            ))}
            {post.faqs.length < 20 && (
              <button type="button" className={cx(styles.btn, styles.btnLight)} onClick={() => set('faqs', [...post.faqs, { question: '', answer: '' }])}>
                <i className="bi bi-plus-lg" /> Add FAQ
              </button>
            )}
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
