import { fileUrl } from './api';
import { parseBlocks, inlineTokens } from './mdParse';
/**
 * Safe Markdown renderer for blog, insights and case-study content (no raw HTML is ever injected).
 * Parsing lives in ./mdParse.js so the build-time pre-renderer produces exactly the same text.
 * Supports: ## / ### headings, paragraphs, - / 1. lists, **bold**, *italic*, [links](url),
 * > quotes (a quote starting with **Label:** becomes a callout box), | tables |, images ![alt](/x.png).
 */
import { Fragment } from 'react';

export function inline(text, keyBase = '') {
  return inlineTokens(text).map((x, i) => {
    const k = `${keyBase}-${i}`;
    if (x.t === 'strong') return <strong key={k}>{x.v}</strong>;
    if (x.t === 'em') return <em key={k}>{x.v}</em>;
    if (x.t === 'a') {
      const ext = /^https?:/i.test(x.href);
      return <a key={k} href={x.href} {...(ext ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>{x.v}</a>;
    }
    return <Fragment key={k}>{x.v}</Fragment>;
  });
}

/** Render already-parsed blocks (used by the insights article page to split at the reading gate). */
export function MdBlocks({ blocks = [], className = '' }) {
  return (
    <div className={`md ${className}`.trim()}>
      {blocks.map((b, i) => {
        if (b.t === 'ul' || b.t === 'ol') {
          const L = b.t;
          return <L key={i}>{b.items.map((it, j) => <li key={j}>{inline(it, `${i}-${j}`)}</li>)}</L>;
        }
        if (b.t === 'img') {
          if (!/^(https?:\/\/|\/)/i.test(b.src)) return null;
          return (
            <figure key={i} className="md__fig">
              <img src={fileUrl(b.src)} alt={b.alt} loading="lazy" decoding="async" onError={(e) => { e.currentTarget.closest('figure').style.display = 'none'; }} />
            </figure>
          );
        }
        if (b.t === 'table') {
          return (
            <div key={i} className="md__table" role="region" aria-label="Table" tabIndex={0}>
              <table>
                <thead><tr>{b.head.map((c, j) => <th key={j} scope="col">{inline(c, `${i}h${j}`)}</th>)}</tr></thead>
                <tbody>{b.rows.map((r, j) => <tr key={j}>{r.map((c, k) => (k === 0 ? <th key={k} scope="row">{inline(c, `${i}-${j}-${k}`)}</th> : <td key={k}>{inline(c, `${i}-${j}-${k}`)}</td>))}</tr>)}</tbody>
              </table>
            </div>
          );
        }
        if (b.t === 'callout') return <aside key={i} className="md__callout"><strong className="md__callout-label">{b.label}</strong> {inline(b.v, i)}</aside>;
        if (b.t === 'quote') return <blockquote key={i}>{inline(b.v, i)}</blockquote>;
        if (b.t === 'gate') return null;
        if (b.t === 'h2') return <h2 key={i} id={b.id}>{inline(b.v, i)}</h2>;
        if (b.t === 'h3') return <h3 key={i} id={b.id}>{inline(b.v, i)}</h3>;
        if (b.t === 'h4') return <h4 key={i} id={b.id}>{inline(b.v, i)}</h4>;
        return <p key={i}>{inline(b.v, i)}</p>;
      })}
    </div>
  );
}

export function Markdown({ text = '' }) {
  return <MdBlocks blocks={parseBlocks(text)} />;
}
export default Fragment;
