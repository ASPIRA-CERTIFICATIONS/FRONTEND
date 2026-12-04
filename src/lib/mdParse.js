/**
 * Shared, dependency-free Markdown parser used by
 *  - the React <Markdown> component (src/lib/markdown.jsx), and
 *  - the build-time pre-renderer (scripts/prerender.mjs) that writes plain HTML pages for Google and AI tools.
 * Keeping one parser means the pre-rendered HTML and the live page always contain the same text.
 *
 * Supported: ## / ### / #### headings, paragraphs, - or * bullets, 1. numbered lists,
 * **bold**, *italic*, [link](url), > quotes / callouts (a quote that starts with **Label:** becomes a callout box),
 * | pipe | tables |, images on their own line ![alt](/path.png), and the reading-gate marker [[gate]].
 */

export const GATE = '[[gate]]';

export const slugify = (s) =>
  String(s || '').toLowerCase().replace(/<[^>]+>/g, '').replace(/\*\*?/g, '').replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);

/** Inline text → tokens: { t: 'text' | 'strong' | 'em' | 'a', v, href } */
export function inlineTokens(text) {
  const out = [];
  const re = /(\*\*([^*]+)\*\*|\*([^*]+)\*|\[([^\]]+)\]\(([^)\s]+)\))/g;
  let last = 0;
  let m;
  const s = String(text || '');
  while ((m = re.exec(s))) {
    if (m.index > last) out.push({ t: 'text', v: s.slice(last, m.index) });
    if (m[2]) out.push({ t: 'strong', v: m[2] });
    else if (m[3]) out.push({ t: 'em', v: m[3] });
    else if (m[4]) {
      const href = /^(https?:\/\/|\/|mailto:|tel:|#)/i.test(m[5]) ? m[5] : '#';
      out.push({ t: 'a', v: m[4], href });
    }
    last = re.lastIndex;
  }
  if (last < s.length) out.push({ t: 'text', v: s.slice(last) });
  return out;
}

const splitRow = (line) => line.replace(/^\|/, '').replace(/\|\s*$/, '').split('|').map((c) => c.trim());

/** Markdown text → array of blocks */
export function parseBlocks(text = '') {
  const blocks = [];
  const lines = String(text).replace(/\r/g, '').split('\n');
  let para = [];
  let list = null;
  let quote = null;
  let table = null;
  const flushPara = () => { if (para.length) blocks.push({ t: 'p', v: para.join(' ') }); para = []; };
  const flushList = () => { if (list) blocks.push(list); list = null; };
  const flushQuote = () => {
    if (quote) {
      const v = quote.join(' ');
      const lab = v.match(/^\*\*([^*]{1,80})\*\*\s*(.*)$/);
      blocks.push(lab ? { t: 'callout', label: lab[1].replace(/:$/, ''), v: lab[2] } : { t: 'quote', v });
    }
    quote = null;
  };
  const flushTable = () => { if (table) blocks.push(table); table = null; };
  const flushAll = () => { flushPara(); flushList(); flushQuote(); flushTable(); };
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) { flushAll(); continue; }
    let m;
    if (line === GATE) { flushAll(); blocks.push({ t: 'gate' }); continue; }
    if (line.startsWith('|')) {
      flushPara(); flushList(); flushQuote();
      if (/^\|?\s*:?-{2,}/.test(line.replace(/\|/g, '|'))) { continue; } // |---|---| separator row
      const cells = splitRow(line);
      if (!table) table = { t: 'table', head: cells, rows: [] };
      else table.rows.push(cells);
      continue;
    }
    flushTable();
    if ((m = line.match(/^!\[([^\]]*)\]\(([^)\s]+)\)$/))) { flushAll(); blocks.push({ t: 'img', alt: m[1], src: m[2] }); continue; }
    if ((m = line.match(/^(#{2,4})\s+(.*)$/))) { flushAll(); blocks.push({ t: `h${m[1].length}`, v: m[2], id: slugify(m[2]) }); continue; }
    if ((m = line.match(/^>\s?(.*)$/))) { flushPara(); flushList(); (quote = quote || []).push(m[1]); continue; }
    flushQuote();
    if ((m = line.match(/^[-*]\s+(.*)$/))) { flushPara(); if (!list || list.t !== 'ul') { flushList(); list = { t: 'ul', items: [] }; } list.items.push(m[1]); continue; }
    if ((m = line.match(/^\d+[.)]\s+(.*)$/))) { flushPara(); if (!list || list.t !== 'ol') { flushList(); list = { t: 'ol', items: [] }; } list.items.push(m[1]); continue; }
    flushList();
    para.push(line);
  }
  flushAll();
  return blocks;
}

/** Split blocks at the reading gate: [preview, rest]. No marker → everything is preview. */
export function splitAtGate(blocks) {
  const i = blocks.findIndex((b) => b.t === 'gate');
  return i < 0 ? [blocks, []] : [blocks.slice(0, i), blocks.slice(i + 1)];
}

/** Questions and answers under a "Frequently asked questions" heading (for FAQPage structured data). */
export function faqFromBlocks(blocks) {
  const start = blocks.findIndex((b) => b.t === 'h2' && /frequently asked|faq/i.test(b.v));
  if (start < 0) return [];
  const out = [];
  for (let i = start + 1; i < blocks.length; i++) {
    const b = blocks[i];
    if (b.t === 'h2') break;
    if (b.t === 'h3') out.push({ q: plain(b.v), a: [] });
    else if (out.length && b.t !== 'gate') out[out.length - 1].a.push(b.t === 'ul' || b.t === 'ol' ? b.items.map(plain).join('; ') : plain(b.v || ''));
  }
  return out.filter((x) => x.a.length).map((x) => ({ q: x.q, a: x.a.join(' ') }));
}

/** Markdown inline → plain text */
export const plain = (s) => inlineTokens(s).map((x) => x.v).join('');

/* ---------- HTML output (used by the pre-renderer) ---------- */
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const inlineHtml = (s) =>
  inlineTokens(s).map((x) => (x.t === 'strong' ? `<strong>${esc(x.v)}</strong>` : x.t === 'em' ? `<em>${esc(x.v)}</em>` : x.t === 'a' ? `<a href="${esc(x.href)}">${esc(x.v)}</a>` : esc(x.v))).join('');

export function blocksToHtml(blocks, imgUrl = (s) => s) {
  return blocks.map((b) => {
    switch (b.t) {
      case 'h2': case 'h3': case 'h4': return `<${b.t} id="${esc(b.id)}">${inlineHtml(b.v)}</${b.t}>`;
      case 'ul': case 'ol': return `<${b.t}>${b.items.map((it) => `<li>${inlineHtml(it)}</li>`).join('')}</${b.t}>`;
      case 'quote': return `<blockquote>${inlineHtml(b.v)}</blockquote>`;
      case 'callout': return `<aside class="md__callout"><strong class="md__callout-label">${esc(b.label)}</strong> ${inlineHtml(b.v)}</aside>`;
      case 'table': return `<div class="md__table"><table><thead><tr>${b.head.map((c) => `<th>${inlineHtml(c)}</th>`).join('')}</tr></thead><tbody>${b.rows.map((r) => `<tr>${r.map((c) => `<td>${inlineHtml(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
      case 'img': return /^(https?:\/\/|\/)/i.test(b.src) ? `<figure class="md__fig"><img src="${esc(imgUrl(b.src))}" alt="${esc(b.alt)}" loading="lazy"></figure>` : '';
      case 'gate': return '';
      default: return `<p>${inlineHtml(b.v)}</p>`;
    }
  }).join('\n');
}
