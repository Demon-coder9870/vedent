// Turns formatted text pasted from Google Docs, Word or a web page into the
// Markdown the blog editor uses, so headings, bold, links, lists and tables stay.
// Browser only (uses DOMParser). Pasted images are skipped.

interface Run {
  text: string;
  bold: boolean;
  italic: boolean;
  underline: boolean;
  strike: boolean;
  href: string;
}

type Style = Omit<Run, 'text'>;

const PLAIN: Style = { bold: false, italic: false, underline: false, strike: false, href: '' };
const BLOCKS = 'p,div,ul,ol,li,table,h1,h2,h3,h4,h5,h6,blockquote,hr';

function styleOf(el: HTMLElement, parent: Style): Style {
  const s = { ...parent };
  const tag = el.tagName.toLowerCase();
  const { fontWeight, fontStyle, textDecoration, textDecorationLine } = el.style;
  const decoration = `${textDecoration} ${textDecorationLine}`;

  if (tag === 'b' || tag === 'strong') s.bold = true;
  if (fontWeight) s.bold = fontWeight === 'bold' || Number(fontWeight) >= 600; // Docs wraps all in <b style="font-weight:normal">
  if (tag === 'i' || tag === 'em' || fontStyle === 'italic') s.italic = true;
  if (tag === 'u' || decoration.includes('underline')) s.underline = true;
  if (tag === 's' || tag === 'del' || tag === 'strike' || decoration.includes('line-through')) s.strike = true;

  if (tag === 'a') {
    let href = el.getAttribute('href') || '';
    const redirect = /^https?:\/\/(?:www\.)?google\.com\/url\?(?:.*&)?q=([^&]+)/.exec(href);
    if (redirect) href = decodeURIComponent(redirect[1]);
    if (/^(https?:\/\/|\/|#)/i.test(href)) s.href = href.replace(/ /g, '%20').replace(/\(/g, '%28').replace(/\)/g, '%29');
  }
  return s;
}

function collectRuns(node: Node, style: Style, runs: Run[]) {
  if (node.nodeType === Node.TEXT_NODE) {
    const text = (node.textContent || '').replace(/[\s ]+/g, ' ');
    if (text) runs.push({ ...style, text });
    return;
  }
  if (!(node instanceof HTMLElement)) return;
  if (node.tagName === 'BR') {
    runs.push({ ...PLAIN, text: '\n' });
    return;
  }
  if (/^(STYLE|SCRIPT|IMG)$/.test(node.tagName)) return;
  const next = styleOf(node, style);
  node.childNodes.forEach((c) => collectRuns(c, next, runs));
}

/** Puts a mark around the words, leaving the surrounding spaces outside it. */
function mark(text: string, symbol: string) {
  const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(text)!;
  return m[2] ? `${m[1]}${symbol}${m[2]}${symbol}${m[3]}` : text;
}

function runsToMarkdown(runs: Run[], heading = false): string {
  // Join neighbouring pieces that look the same (a space never breaks a link or bold apart).
  const merged: Run[] = [];
  runs.forEach((r, i) => {
    const prev = merged[merged.length - 1];
    const next = runs[i + 1];
    const run = { ...r, bold: heading ? false : r.bold, underline: r.href || heading ? false : r.underline };
    if (prev && run.text !== '\n' && !run.text.trim() && (!next || next.href !== prev.href || !prev.href)) {
      prev.text += run.text;
      return;
    }
    if (
      prev &&
      run.text !== '\n' &&
      prev.text !== '\n' &&
      (!run.text.trim() ||
        (prev.href === run.href && prev.bold === run.bold && prev.italic === run.italic && prev.underline === run.underline && prev.strike === run.strike))
    ) {
      prev.text += run.text;
      return;
    }
    merged.push(run);
  });

  const format = (r: Run) => {
    if (r.text === '\n') return '\n';
    let t = r.text;
    if (r.underline) t = mark(t, '++');
    if (r.strike) t = mark(t, '~~');
    if (r.italic) t = mark(t, '*');
    if (r.bold) t = mark(t, '**');
    return t;
  };

  let out = '';
  for (let i = 0; i < merged.length; ) {
    const { href } = merged[i];
    let j = i;
    let text = '';
    while (j < merged.length && merged[j].href === href) text += format(merged[j++]);
    if (href && text.trim()) {
      const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(text)!;
      out += `${m[1]}[${m[2].replace(/[[\]]/g, '')}](${href})${m[3]}`;
    } else {
      out += text;
    }
    i = j;
  }
  return out
    .split('\n')
    .map((l) => l.replace(/ {2,}/g, ' ').trim())
    .filter(Boolean)
    .join('\n');
}

function inlineMarkdown(el: Node, heading = false): string {
  const runs: Run[] = [];
  collectRuns(el, PLAIN, runs);
  return runsToMarkdown(runs, heading);
}

/** Returns Markdown, or null when the pasted HTML has no structure worth keeping. */
export function htmlToMarkdown(html: string): string | null {
  const body = new DOMParser().parseFromString(html, 'text/html').body;
  if (!body.querySelector('h1,h2,h3,h4,h5,h6,p,ul,ol,table,a[href],strong')) return null;

  const blocks: string[] = [];
  let loose: Run[] = [];
  let number = 0; // last number used since the previous heading

  const flush = () => {
    const text = runsToMarkdown(loose);
    if (text) blocks.push(text);
    loose = [];
  };

  const heading = (el: Element, prefix = '') => {
    const level = Number(el.tagName[1]);
    const text = inlineMarkdown(el, true).replace(/\n/g, ' ');
    if (text) blocks.push(`${level <= 2 ? '##' : '###'} ${prefix}${text}`);
  };

  const list = (el: Element) => {
    const ordered = el.tagName === 'OL';
    // Docs splits one numbered list into several when text sits between the points.
    const start = Number(el.getAttribute('start'));
    let n = start || number + 1;
    let lines: string[] = [];
    const push = () => {
      if (lines.length) blocks.push(lines.join('\n'));
      lines = [];
    };
    Array.from(el.children).forEach((item) => {
      if (item.tagName === 'UL' || item.tagName === 'OL') {
        push();
        list(item);
        return;
      }
      const copy = item.cloneNode(true) as Element;
      const nested = Array.from(copy.querySelectorAll('ul,ol'));
      nested.forEach((x) => x.remove());
      const title = copy.querySelector('h1,h2,h3,h4,h5,h6');
      if (title) {
        push();
        heading(title, ordered ? `${n}. ` : '');
      } else {
        const text = inlineMarkdown(copy).replace(/\n/g, ' ');
        if (!text) return;
        lines.push(ordered ? `${n}. ${text}` : `- ${text}`);
      }
      if (ordered) number = n++;
      if (nested.length) {
        push();
        nested.forEach(list);
      }
    });
    push();
  };

  const table = (el: Element) => {
    const rows = Array.from(el.querySelectorAll('tr')).map((tr) =>
      Array.from(tr.children).map((c) => inlineMarkdown(c).replace(/\n/g, ' ').replace(/\|/g, '/'))
    );
    if (!rows.length) return;
    const line = (cells: string[]) => `| ${cells.join(' | ')} |`;
    blocks.push([line(rows[0]), line(rows[0].map(() => '---')), ...rows.slice(1).map(line)].join('\n'));
  };

  const walk = (node: Node, style: Style) => {
    if (!(node instanceof HTMLElement)) {
      collectRuns(node, style, loose);
      return;
    }
    const tag = node.tagName;
    if (/^H[1-6]$/.test(tag)) {
      flush();
      number = 0;
      heading(node);
    } else if (tag === 'UL' || tag === 'OL') {
      flush();
      list(node);
    } else if (tag === 'TABLE') {
      flush();
      table(node);
    } else if (tag === 'HR') {
      flush();
      blocks.push('---');
    } else if (tag === 'BLOCKQUOTE') {
      flush();
      const text = inlineMarkdown(node);
      if (text) blocks.push(text.split('\n').map((l) => `> ${l}`).join('\n'));
    } else if (node.querySelector(BLOCKS)) {
      // A wrapper around other blocks: go inside.
      const next = styleOf(node, style);
      node.childNodes.forEach((c) => walk(c, next));
    } else if (tag === 'P' || tag === 'DIV' || tag === 'LI') {
      flush();
      collectRuns(node, style, loose);
      flush();
    } else {
      collectRuns(node, style, loose);
    }
  };

  body.childNodes.forEach((c) => walk(c, PLAIN));
  flush();
  return blocks.join('\n\n') || null;
}
