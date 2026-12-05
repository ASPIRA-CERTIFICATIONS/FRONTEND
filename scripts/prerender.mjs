/**
 * Build-time pre-rendering for search engines and AI tools (runs after `vite build`).
 *
 * The website is a React app: without JavaScript, a page is an empty <div id="root">. Google renders
 * JavaScript, but most AI crawlers (ChatGPT, Perplexity, Claude…) and link previews do not. This script
 * writes a real HTML file for every Insights guide and blog article, with the full text, title,
 * description, canonical link and structured data, so anyone fetching the page gets the content.
 * When a visitor opens the page, the React app loads and takes over as usual.
 *
 *   dist/insights/<slug>/index.html   dist/blog/<slug>/index.html   dist/sitemap.xml   dist/robots.txt
 *
 * Articles come from the live API (VITE_API_URL) when it is reachable, otherwise from src/lib/fallback.js.
 * Content edited in the admin reaches these files on the next deploy (Vercel → Redeploy).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseBlocks, splitAtGate, blocksToHtml, faqFromBlocks } from '../src/lib/mdParse.js';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');
const API = String(process.env.VITE_API_URL || '').replace(/\/$/, '');
const SITE = String(
  process.env.VITE_SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL && `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`) ||
  'https://aspiracertifications.com'
).replace(/\/$/, '');

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const abs = (p) => (!p ? '' : /^https?:/.test(p) ? p : p.startsWith('/uploads') && API ? `${API}${p}` : `${SITE}${p}`);
const fmt = (d) => (d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }) : '');

async function getJson(url, ms = 30000) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), ms);
  try {
    const r = await fetch(url, { signal: ctl.signal, headers: { Accept: 'application/json' } });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return await r.json();
  } finally { clearTimeout(t); }
}

async function loadData() {
  const fb = await import(path.join(ROOT, 'src/lib/fallback.js'));
  const local = { posts: fb.FALLBACK_POSTS || [], services: fb.FALLBACK_SERVICES || [], policies: fb.FALLBACK_POLICIES || [] };
  if (!API) { console.log('[prerender] no VITE_API_URL – using the built-in content'); return local; }
  try {
    const [blog, guides, services, policies] = await Promise.all([
      getJson(`${API}/api/posts?limit=50`),
      getJson(`${API}/api/posts?section=insights&limit=50`),
      getJson(`${API}/api/services`).catch(() => local.services),
      getJson(`${API}/api/policies`).catch(() => local.policies),
    ]);
    // de-duplicate by slug (an older API ignores ?section= and returns every post twice)
    const seen = new Set();
    const list = [...(Array.isArray(guides) ? guides : []), ...(Array.isArray(blog) ? blog : [])].filter((p) => p?.slug && !seen.has(p.slug) && seen.add(p.slug));
    const posts = [];
    for (const p of list) {
      try { posts.push(await getJson(`${API}/api/posts/${encodeURIComponent(p.slug)}`)); } catch { /* skip one bad article */ }
    }
    if (!posts.length) throw new Error('no articles returned');
    console.log(`[prerender] using live content from ${API}`);
    return { posts, services: Array.isArray(services) ? services : local.services, policies: Array.isArray(policies) ? policies : local.policies };
  } catch (e) {
    console.log(`[prerender] API not reachable (${e.message}) – using the built-in content`);
    return local;
  }
}

/** Replace a <meta>/<title> in the template, or add it before </head>. */
function setHead(html, { title, description, url, image, type, jsonLd }) {
  const tag = (re, val) => { html = re.test(html) ? html.replace(re, val) : html.replace('</head>', `    ${val}\n  </head>`); };
  tag(/<title>[\s\S]*?<\/title>/, `<title>${esc(title)}</title>`);
  tag(/<meta name="description"[^>]*>/, `<meta name="description" content="${esc(description)}" />`);
  tag(/<link rel="canonical"[^>]*>/, `<link rel="canonical" href="${esc(url)}" data-pre />`);
  tag(/<meta property="og:type"[^>]*>/, `<meta property="og:type" content="${esc(type)}" />`);
  tag(/<meta property="og:url"[^>]*>/, `<meta property="og:url" content="${esc(url)}" />`);
  tag(/<meta property="og:title"[^>]*>/, `<meta property="og:title" content="${esc(title)}" />`);
  tag(/<meta property="og:description"[^>]*>/, `<meta property="og:description" content="${esc(description)}" />`);
  tag(/<meta name="twitter:title"[^>]*>/, `<meta name="twitter:title" content="${esc(title)}" />`);
  tag(/<meta name="twitter:description"[^>]*>/, `<meta name="twitter:description" content="${esc(description)}" />`);
  if (image) {
    tag(/<meta property="og:image" [^>]*>/, `<meta property="og:image" content="${esc(image)}" />`);
    tag(/<meta property="og:image:secure_url"[^>]*>/, `<meta property="og:image:secure_url" content="${esc(image)}" />`);
    tag(/<meta name="twitter:image"[^>]*>/, `<meta name="twitter:image" content="${esc(image)}" />`);
    html = html.replace(/\s*<meta property="og:image:(type|width|height)"[^>]*>/g, '');
  }
  const ld = jsonLd.map((o) => `<script type="application/ld+json" data-pre>${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`).join('\n    ');
  return html.replace('</head>', `    ${ld}\n  </head>`);
}

function articlePage(tpl, p) {
  const guide = p.section === 'insights';
  const base = guide ? 'insights' : 'blog';
  const url = `${SITE}/${base}/${p.slug}`;
  const blocks = parseBlocks(p.content || '');
  const [preview, rest] = splitAtGate(blocks);
  const gated = guide && p.gate !== false && rest.length > 0;
  const faq = faqFromBlocks(blocks);
  const title = p.seo?.title || `${p.title} | Aspira Certifications`;
  const description = p.seo?.description || p.excerpt || '';
  const image = p.coverImage ? abs(p.coverImage) : '';
  const crumbsName = guide ? 'Insights & guides' : 'Blog';
  const crumbsPath = guide ? '/resources' : '/blog';
  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': guide ? 'Article' : 'BlogPosting',
      headline: p.title,
      description,
      ...(image ? { image: [image] } : {}),
      datePublished: p.publishedAt,
      dateModified: p.updatedAt || p.publishedAt,
      author: { '@type': 'Organization', name: 'Aspira Certifications', url: SITE },
      publisher: { '@type': 'Organization', name: 'Aspira Certifications', url: SITE, logo: { '@type': 'ImageObject', url: `${SITE}/brand/aspira-logo.png` } },
      mainEntityOfPage: url,
      ...(gated ? { isAccessibleForFree: false, hasPart: { '@type': 'WebPageElement', isAccessibleForFree: false, cssSelector: '.ins-locked' } } : {}),
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE}/` },
        { '@type': 'ListItem', position: 2, name: crumbsName, item: `${SITE}${crumbsPath}` },
        { '@type': 'ListItem', position: 3, name: p.title, item: url },
      ],
    },
    ...(faq.length ? [{ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map((x) => ({ '@type': 'Question', name: x.q, acceptedAnswer: { '@type': 'Answer', text: x.a } })) }] : []),
  ];
  const byline = [p.author ? `By ${esc(String(p.author).replace(/^The /, 'the '))}` : '', p.readMinutes ? `${p.readMinutes}-minute read` : '', fmt(p.publishedAt)].filter(Boolean).join(' · ');
  const body = `
      <article class="prerender ins">
        <nav aria-label="Breadcrumb"><a href="/">Home</a> / <a href="${crumbsPath}">${esc(crumbsName)}</a></nav>
        ${p.series ? `<p class="ins__series">${esc(p.series)}</p>` : ''}
        <h1>${esc(p.title)}</h1>
        ${p.subtitle ? `<p class="ins__sub">${esc(p.subtitle)}</p>` : ''}
        <p class="ins__byline">${byline}</p>
        ${image ? `<img src="${esc(image)}" alt="" width="1400" height="700" style="max-width:100%;height:auto">` : ''}
        <div class="md md--ins">
${blocksToHtml(preview, abs)}
        ${gated ? `<div class="ins-locked">\n${blocksToHtml(rest, abs)}\n        </div>` : blocksToHtml(rest, abs)}
        </div>
        <p><a href="${guide ? '/resources' : '/blog'}">More from Aspira Certifications</a> · <a href="/contact">Contact us</a></p>
      </article>`;
  let html = setHead(tpl, { title, description, url, image, type: 'article', jsonLd });
  html = html.replace('<div id="root"></div>', `<div id="root">${body}\n    </div>`);
  const dir = path.join(DIST, base, p.slug);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), html);
  return `/${base}/${p.slug}`;
}

function sitemap(paths) {
  const today = new Date().toISOString().slice(0, 10);
  const urls = paths.map(([p, pr, lastmod]) => `  <url><loc>${esc(SITE + p)}</loc><lastmod>${(lastmod ? new Date(lastmod) : new Date()).toISOString().slice(0, 10) || today}</lastmod><priority>${pr}</priority></url>`);
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`;
}

const STATIC = [['/', '1.0'], ['/about', '0.8'], ['/services', '0.9'], ['/accreditations', '0.8'], ['/industries', '0.7'], ['/certificate-status', '0.6'], ['/complaints-and-appeals', '0.5'], ['/contact', '0.8'], ['/blog', '0.7'], ['/resources', '0.8'], ['/careers', '0.6'], ['/gallery', '0.5'], ['/policies', '0.5'], ['/testimonials', '0.6']];

(async () => {
  const tplFile = path.join(DIST, 'index.html');
  if (!fs.existsSync(tplFile)) { console.error('[prerender] dist/index.html not found – run vite build first'); process.exit(1); }
  const tpl = fs.readFileSync(tplFile, 'utf8');
  const { posts, services, policies } = await loadData();
  const done = [];
  for (const p of posts) {
    if (!p?.slug || p.status === 'draft') continue;
    done.push([articlePage(tpl, p), p.section === 'insights' ? '0.8' : '0.6', p.updatedAt || p.publishedAt]);
  }
  const svc = services.filter((s) => s.slug && s.status !== 'draft').map((s) => [`/services/${s.slug}`, '0.9', s.updatedAt]);
  const pol = policies.filter((x) => x.slug && x.published !== false).map((x) => [`/policies/${x.slug}`, '0.4', x.updatedAt]);
  // Founder page (public/founder/index.html, also served on founder.aspiracertifications.com)
  const founderFile = path.join(DIST, 'founder', 'index.html');
  const founder = fs.existsSync(founderFile) ? [['/founder/', '0.6']] : [];
  if (founder.length) {
    const fh = fs.readFileSync(founderFile, 'utf8');
    if (!fh.includes('rel="canonical"')) fs.writeFileSync(founderFile, fh.replace('</title>', `</title>\n<link rel="canonical" href="${SITE}/founder/">`));
  }
  fs.writeFileSync(path.join(DIST, 'sitemap.xml'), sitemap([...STATIC, ...founder, ...svc, ...done, ...pol]));
  if (!fs.existsSync(path.join(DIST, 'robots.txt'))) {
    fs.writeFileSync(path.join(DIST, 'robots.txt'), `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\n\nSitemap: ${SITE}/sitemap.xml\n`);
  }
  console.log(`[prerender] wrote ${done.length} article pages, sitemap.xml (${STATIC.length + svc.length + done.length + pol.length} URLs) and robots.txt`);
})().catch((e) => {
  // never fail the deploy because of pre-rendering – the site still works without these files
  console.error('[prerender] skipped:', e.message);
});
