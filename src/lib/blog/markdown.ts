// Minimal, safe Markdown -> HTML (no dependencies). All text is HTML-escaped first;
// only links/images with http(s) or site-relative URLs are allowed.
// Supports: # ## ### headings, paragraphs, **bold**, *italic*, [link](url),
// ![image](url), - / * bullet lists, 1. numbered lists, > quotes, --- rules,
// ++underline++, ~~strikethrough~~, ==highlight==, | tables |, extra empty lines.

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function safeUrl(url: string): string | null {
  const u = url.trim();
  if (/^https?:\/\//i.test(u) || (u.startsWith('/') && !u.startsWith('//')) || u.startsWith('#')) return u;
  return null;
}

function inline(text: string): string {
  let s = escapeHtml(text);
  // images first: ![alt](url)
  s = s.replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, (_m, alt, url) => {
    const u = safeUrl(url);
    return u ? `<img src="${u}" alt="${alt}" title="${alt}" loading="lazy" />` : alt;
  });
  // links: [text](url)
  s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_m, label, url) => {
    const u = safeUrl(url);
    if (!u) return label;
    const ext = /^https?:\/\//i.test(u) && !/^https?:\/\/(www\.)?vedvet\.com/i.test(u);
    return `<a href="${u}"${ext ? ' target="_blank" rel="noopener noreferrer"' : ''}>${label}</a>`;
  });
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  s = s.replace(/(^|[^*])\*([^*\s][^*]*)\*/g, '$1<em>$2</em>');
  s = s.replace(/\+\+(?=\S)([^+<>]*[^+<>\s])\+\+/g, '<u>$1</u>');
  s = s.replace(/~~(?=\S)([^~<>]*[^~<>\s])~~/g, '<del>$1</del>');
  s = s.replace(/==(?=\S)([^=<>]*[^=<>\s])==/g, '<mark>$1</mark>');
  return s;
}

export function markdownToHtml(md: string): string {
  const lines = (md || '').replace(/\r\n?/g, '\n').split('\n');
  const out: string[] = [];
  let para: string[] = [];
  let list: { type: 'ul' | 'ol'; start: number; items: string[] } | null = null;
  let quote: string[] = [];
  let table: string[] = [];

  const flushPara = () => {
    if (para.length) out.push(`<p>${para.map(inline).join('<br />')}</p>`);
    para = [];
  };
  const flushList = () => {
    if (list) {
      const start = list.start > 1 ? ` start="${list.start}"` : ''; // keeps 2., 3. when text sits between points
      out.push(`<${list.type}${start}>${list.items.map((i) => `<li>${inline(i)}</li>`).join('')}</${list.type}>`);
    }
    list = null;
  };
  const flushQuote = () => {
    if (quote.length) out.push(`<blockquote><p>${quote.map(inline).join('<br />')}</p></blockquote>`);
    quote = [];
  };
  // First row is the header; the |---|---| line under it is skipped.
  const flushTable = () => {
    if (!table.length) return;
    const rows = table
      .filter((r) => !/^\|[\s:|-]+\|$/.test(r))
      .map((r) => r.slice(1, -1).split('|').map((c) => inline(c.trim())));
    const [head, ...body] = rows;
    if (head) {
      out.push(
        `<div class="table-wrap"><table><thead><tr>${head.map((c) => `<th>${c}</th>`).join('')}</tr></thead><tbody>${body
          .map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`)
          .join('')}</tbody></table></div>`
      );
    }
    table = [];
  };
  const flushAll = () => {
    flushTable();
    flushPara();
    flushList();
    flushQuote();
  };

  let blanks = 0;

  for (const raw of lines) {
    const line = raw.trimEnd();
    let m: RegExpExecArray | null;
    // One empty line separates blocks; each additional one is kept as visible space.
    if (!line.trim()) {
      flushAll();
      blanks += 1;
      continue;
    }
    if (blanks > 1 && out.length) {
      flushAll();
      out.push('<br />'.repeat(blanks - 1));
    }
    blanks = 0;
    if (/^\s*\|.*\|$/.test(line)) {
      if (!table.length) flushAll();
      table.push(line.trim());
      continue;
    }
    flushTable();
    if ((m = /^(#{1,3})\s+(.*)$/.exec(line))) {
      flushAll();
      const level = Math.max(2, m[1].length); // # and ## -> h2, ### -> h3 (page already has the h1)
      out.push(`<h${level}>${inline(m[2])}</h${level}>`);
    } else if (/^(-{3,}|\*{3,})$/.test(line.trim())) {
      flushAll();
      out.push('<hr />');
    } else if ((m = /^\s*[-*]\s+(.*)$/.exec(line))) {
      flushPara();
      flushQuote();
      if (!list || list.type !== 'ul') {
        flushList();
        list = { type: 'ul', start: 1, items: [] };
      }
      list.items.push(m[1]);
    } else if ((m = /^\s*(\d+)[.)]\s+(.*)$/.exec(line))) {
      flushPara();
      flushQuote();
      if (!list || list.type !== 'ol') {
        flushList();
        list = { type: 'ol', start: Number(m[1]), items: [] };
      }
      list.items.push(m[2]);
    } else if ((m = /^>\s?(.*)$/.exec(line))) {
      flushPara();
      flushList();
      quote.push(m[1]);
    } else {
      flushList();
      flushQuote();
      para.push(line);
    }
  }
  flushAll();
  return out.join('\n');
}

export function readingTimeMinutes(md: string): number {
  const words = (md || '').split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
}
