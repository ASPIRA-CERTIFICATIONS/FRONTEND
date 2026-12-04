/**
 * Insights & guides articles (/insights/:slug) – long-form HTML guides.
 *
 * Reading gate (like Medium / Substack): the part above the [[gate]] line is open; the rest fades out under a
 * short form asking for an email. Once a reader gives an email, every guide opens in full on this device.
 * The full text is always in the page (and in the pre-rendered HTML written at build time), so Google and
 * AI tools can read and quote it; the gate is marked with paywall structured data (isAccessibleForFree: false),
 * which is Google's documented way to do this without it counting as cloaking.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { ArrowRight, BookOpen, CalendarDays, Clock, Lock, Mail } from 'lucide-react';
import { useFetch, useSite } from '../context/SiteContext';
import { api, fileUrl, isApiDown } from '../lib/api';
import { MdBlocks } from '../lib/markdown';
import { parseBlocks, splitAtGate, faqFromBlocks } from '../lib/mdParse';
import { FALLBACK_POSTS } from '../lib/fallback';
import Seo, { breadcrumbSchema } from '../components/Seo';
import { Loader, Reveal } from '../components/ui';
import { imgSize } from '../components/Sections';
import NotFound from './NotFound';

const SITE = (import.meta.env.VITE_SITE_URL || (typeof window !== 'undefined' ? window.location.origin : '')).replace(/\/$/, '');
const fmt = (d) => (d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }) : '');
const READER_KEY = 'aspira_reader';
const isInsight = (p) => p?.section === 'insights';

function getReader() {
  try { return JSON.parse(localStorage.getItem(READER_KEY) || 'null'); } catch { return null; }
}
function saveReader(r) {
  try { localStorage.setItem(READER_KEY, JSON.stringify({ ...r, at: new Date().toISOString() })); } catch { /* private mode */ }
}

/** Published insights articles (falls back to the built-in copy when the API is unreachable). */
export function useInsights() {
  const { data, loading, error } = useFetch('/posts?section=insights');
  const items = data || (isApiDown(error) ? FALLBACK_POSTS.filter(isInsight) : []);
  return { items, loading };
}

export function InsightCard({ p }) {
  return (
    <Reveal as="article" className="ins-card">
      <Link to={`/insights/${p.slug}`} className="ins-card__img" tabIndex={-1} aria-hidden="true">
        {p.coverImage ? <img src={imgSize(p.coverImage, 800)} alt="" loading="lazy" width="800" height="450" /> : <span className="post-card__ph"><BookOpen size={28} /></span>}
      </Link>
      <div className="ins-card__body">
        <span className="ins-card__eyebrow">{p.series || p.category}</span>
        <h3><Link to={`/insights/${p.slug}`}>{p.title}</Link></h3>
        {p.excerpt && <p>{p.excerpt}</p>}
        <span className="ins-card__meta"><Clock size={13} /> {p.readMinutes || 5} min read · {p.author}</span>
        <Link to={`/insights/${p.slug}`} className="ins-card__more">Read the guide <ArrowRight size={15} /></Link>
      </div>
    </Reveal>
  );
}

function ReadingGate({ slug, onUnlock }) {
  const prev = getReader();
  const [email, setEmail] = useState(prev?.email || '');
  const [hp, setHp] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  async function submit(e) {
    e.preventDefault();
    setErr('');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) { setErr('Please enter a valid email address.'); return; }
    setBusy(true);
    try {
      await api(`/posts/${slug}/unlock`, { method: 'POST', body: { email: email.trim(), website: hp } });
    } catch (ex) {
      // A real validation error is shown; if the server is simply unreachable the reader still gets the guide.
      if (!isApiDown(ex) && ex?.status && ex.status < 500 && ex.status !== 404) { setErr(ex.message || 'Please check your email address.'); setBusy(false); return; }
    }
    saveReader({ email: email.trim() });
    try { sessionStorage.setItem(`aspira_read_${slug}`, '1'); } catch { /* ignore */ }
    setBusy(false);
    onUnlock();
  }
  return (
    <div className="ins-gate" role="region" aria-labelledby="ins-gate-title">
      <span className="ins-gate__icon" aria-hidden="true"><Lock size={18} /></span>
      <h2 id="ins-gate-title">Keep reading – it’s free</h2>
      <p>Enter your email to read the rest of this guide and every other Aspira guide.</p>
      <form onSubmit={submit} className="ins-gate__form" noValidate>
        <label htmlFor="ins-email" className="sr-only">Email address</label>
        <span className="ins-gate__field"><Mail size={17} aria-hidden="true" /><input id="ins-email" type="email" inputMode="email" autoComplete="email" placeholder="you@organisation.com" value={email} onChange={(e) => setEmail(e.target.value)} required aria-invalid={!!err} aria-describedby={err ? 'ins-gate-err' : undefined} /></span>
        <input type="text" name="website" value={hp} onChange={(e) => setHp(e.target.value)} tabIndex={-1} autoComplete="off" className="hp" aria-hidden="true" />
        <button type="submit" className="btn btn--green" disabled={busy}>{busy ? 'Opening…' : 'Continue reading'} <ArrowRight size={16} /></button>
      </form>
      {err && <p className="ins-gate__err" id="ins-gate-err" role="alert">{err}</p>}
      <small>No spam. We only use your email to share Aspira guides.</small>
    </div>
  );
}

export function InsightArticle() {
  const { slug } = useParams();
  const { data, loading, error } = useFetch(`/posts/${slug}`, [slug]);
  const { services } = useSite();
  const p = data || (isApiDown(error) ? FALLBACK_POSTS.find((x) => x.slug === slug) : null);
  const [unlocked, setUnlocked] = useState(() => !!getReader());
  const restRef = useRef(null);
  const { items: more } = useInsights();

  const blocks = useMemo(() => parseBlocks(p?.content || ''), [p?.content]);
  const [preview, rest] = useMemo(() => splitAtGate(blocks), [blocks]);
  const gated = p?.gate !== false && rest.length > 0;

  // returning readers: note which guide they read (once per guide per visit) – the lead list then shows real interest
  useEffect(() => {
    const r = getReader();
    if (!p || !gated || !r?.email) return;
    const k = `aspira_read_${p.slug}`;
    try { if (sessionStorage.getItem(k)) return; sessionStorage.setItem(k, '1'); } catch { return; }
    api(`/posts/${p.slug}/unlock`, { method: 'POST', body: { email: r.email } }).catch(() => {});
  }, [p, gated]);

  if (loading && !p) return <Loader />;
  if (!p) return <NotFound />;
  if (!isInsight(p)) return <Navigate to={`/blog/${p.slug}`} replace />;

  const svc = services.find((s) => s.slug === p.serviceSlug);
  const url = `${SITE}/insights/${p.slug}`;
  const faq = faqFromBlocks(blocks);
  const ld = [
    {
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: p.title,
      description: p.seo?.description || p.excerpt,
      image: p.coverImage ? [fileUrl(p.coverImage)] : undefined,
      datePublished: p.publishedAt,
      dateModified: p.updatedAt || p.publishedAt,
      author: { '@type': 'Organization', name: 'Aspira Certifications', url: SITE },
      publisher: { '@id': `${SITE}/#organization` },
      mainEntityOfPage: url,
      ...(gated ? { isAccessibleForFree: false, hasPart: { '@type': 'WebPageElement', isAccessibleForFree: false, cssSelector: '.ins-locked' } } : {}),
    },
    breadcrumbSchema([{ name: 'Home', path: '/' }, { name: 'Insights & guides', path: '/resources' }, { name: p.title, path: `/insights/${p.slug}` }]),
    ...(faq.length ? [{ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map((x) => ({ '@type': 'Question', name: x.q, acceptedAnswer: { '@type': 'Answer', text: x.a } })) }] : []),
  ];
  const others = more.filter((x) => x.slug !== p.slug).slice(0, 3);

  return (
    <>
      <Seo title={p.seo?.title || p.title} description={p.seo?.description || p.excerpt} image={p.coverImage} type="article" jsonLd={ld} path={`/insights/${p.slug}`} keywords={(p.tags || []).join(', ')} />
      <article className="ins">
        <header className="ins__head">
          <nav className="ins__crumbs" aria-label="Breadcrumb"><Link to="/resources">Insights &amp; guides</Link><span aria-hidden="true">/</span><span>{p.category}</span></nav>
          {p.series && <span className="ins__series">{p.series}</span>}
          <h1>{p.title}</h1>
          {p.subtitle && <p className="ins__sub">{p.subtitle}</p>}
          <div className="ins__byline">
            <span>By {String(p.author || "the Aspira team").replace(/^The /, "the ")}</span>
            <span><Clock size={14} /> {p.readMinutes || 5}-minute read</span>
            {p.publishedAt && <span><CalendarDays size={14} /> {fmt(p.publishedAt)}</span>}
          </div>
        </header>
        {p.coverImage && (
          <figure className="ins__cover"><img src={imgSize(p.coverImage, 1400)} alt="" width="1400" height="700" fetchPriority="high" /></figure>
        )}
        <div className="ins__body">
          <MdBlocks blocks={preview} className="md--ins" />
          {gated && (
            <>
              <div ref={restRef} className={`ins-locked${unlocked ? ' is-open' : ''}`} aria-hidden={!unlocked} {...(!unlocked ? { inert: '' } : {})}>
                <MdBlocks blocks={rest} className="md--ins" />
              </div>
              {!unlocked && <ReadingGate slug={p.slug} onUnlock={() => setUnlocked(true)} />}
            </>
          )}
          {!gated && rest.length > 0 && <MdBlocks blocks={rest} className="md--ins" />}

          {(unlocked || !gated) && svc && (
            <div className="ins__cta">
              <div><b>{svc.ctaLabel || `Enquire about ${svc.title}`}</b><span>{svc.audience || svc.shortDescription}</span></div>
              <Link to={`/services/${svc.slug}#enquire`} className="btn btn--green btn--sm">{svc.ctaLabel || 'Request a quote'} <ArrowRight size={15} /></Link>
            </div>
          )}
        </div>
      </article>
      {others.length > 0 && (
        <section className="section section--soft">
          <div className="container">
            <h2 className="ins-more__title">More guides</h2>
            <div className="ins-grid">{others.map((x) => <InsightCard key={x.slug} p={x} />)}</div>
          </div>
        </section>
      )}
    </>
  );
}
