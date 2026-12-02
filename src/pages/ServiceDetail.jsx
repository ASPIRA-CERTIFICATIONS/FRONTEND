import { useEffect, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowRight, ArrowUpRight, Download, Phone, Mail, MessageCircle, CheckCircle2, BadgeCheck, FileCheck2, Scale, Lock,
  ClipboardList, BookOpenCheck, Building, Sparkles, Target, TrendingUp, ShieldCheck, Award, Leaf, Users,
} from 'lucide-react';
import { useFetch, useSite, localService } from '../context/SiteContext';
import { fileUrl, isApiDown } from '../lib/api';
import { Icon } from '../lib/icons';
import { waLink } from '../lib/whatsapp';
import Seo, { breadcrumbSchema, faqSchema, serviceSchema } from '../components/Seo';
import { Faq, Loader, Reveal, BADGE_SRC, PageHero } from '../components/ui';
import { usePageCtx, Paras } from '../lib/cms';
import { CmsSlot } from '../components/Cms';
import { Testimonials, CtaBand, ServiceAccreditation, imgSize } from '../components/Sections';
import EnquiryForm from '../components/EnquiryForm';
import GreenAuditFlow from '../components/GreenAuditFlow';
import { COMPANY_PHOTOS, photo } from '../lib/companyPhotos';
import NotFound from './NotFound';

const cap = (t = '') => t.charAt(0).toUpperCase() + t.slice(1);
const BENEFIT_ICONS = [TrendingUp, ShieldCheck, Award, Leaf, Target, Sparkles, Users, BadgeCheck];
const TONES = ['blue', 'green', 'amber', 'violet', 'teal', 'rose'];

const SECTIONS = [
  ['overview', 'Overview'],
  ['services', 'Audit types'],
  ['benefits', 'Benefits'],
  ['scope', 'Scope'],
  ['standards', 'Standards'],
  ['fees', 'Fees'],
  ['process', 'Process'],
  ['photos', 'Photos'],
  ['faq', 'FAQs'],
  ['enquire', 'Enquire'],
];

function useScrollSpy(ids) {
  const [active, setActive] = useState(ids[0]);
  useEffect(() => {
    const els = ids.map((id) => document.getElementById(id)).filter(Boolean);
    if (!els.length || !('IntersectionObserver' in window)) return undefined;
    const io = new IntersectionObserver((entries) => entries.forEach((e) => e.isIntersecting && setActive(e.target.id)), { rootMargin: '-35% 0px -55% 0px' });
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ids.join(',')]);
  return active;
}

export default function ServiceDetail() {
  const { slug } = useParams();
  const remote = useFetch(`/services/${slug}`, [slug]);
  const apiDown = isApiDown(remote.error);
  const s = remote.data || (apiDown ? localService(slug) : null);
  const { settings, services, accreditations } = useSite();
  const c = settings.contact || {};
  const wa = c.whatsapp;
  const nabcb = accreditations.find((a) => a.shortName === 'NABCB');

  const isEnergy = s?.slug === 'energy-audits'; // own photo: auditors checking rooftop solar panels
  const isGreen = s?.slug === 'green-audits'; // Aspira's NABCB scope – official flowchart + own photos
  const has = {
    overview: true,
    services: !!s?.children?.length,
    benefits: !!(s?.purpose || s?.benefits?.length),
    scope: !!s?.scope?.length,
    standards: !!s?.standards?.length && !isGreen,
    process: !!s?.process?.length || isGreen,
    photos: isGreen,
    fees: !!s?.fees?.rows?.length,
    faq: !!s?.faqs?.length,
    enquire: true,
  };
  const pg = usePageCtx();
  if (pg) Object.keys(has).forEach((k) => { if (pg.hidden(k)) has[k] = false; });
  const visible = SECTIONS.filter(([id]) => has[id]);
  const active = useScrollSpy(visible.map(([id]) => id));

  if (remote.loading && !s) return <Loader />;
  if (!s) return <NotFound />;

  const parent = s.parentSlug ? services.find((x) => x.slug === s.parentSlug) : null;
  const inScope = s.slug === 'green-audits';
  const waMsg = s.whatsappMessage || `Hello Aspira, I would like to enquire about ${s.title}.`;
  const cta = s.ctaLabel || 'Request an audit quote';
  const cp = s.copy || {}; // page headings & short texts from the client's content doc
  const childByTitle = Object.fromEntries((s.children || []).map((ch) => [ch.title.toLowerCase().replace(/s$/, ''), ch]));
  const gallery = (s.gallery || []).filter(Boolean);
  const overviewImg = isGreen ? null : gallery[0] || s.image;
  // scope photo: a gallery image not already shown in the hero or overview (doc: "the image is repeated")
  const scopeImg = gallery.find((g) => g !== s.image && g !== overviewImg) || null;
  const ld = [
    serviceSchema(s),
    breadcrumbSchema([{ name: 'Home', path: '/' }, { name: 'Services', path: '/services' }, ...(parent ? [{ name: parent.title, path: `/services/${parent.slug}` }] : []), { name: s.title, path: `/services/${s.slug}` }]),
    faqSchema(s.faqs),
  ].filter(Boolean);

  return (
    <>
      <Seo title={s.seo?.title || s.title} description={s.seo?.description || s.shortDescription} image={s.image} jsonLd={ld} />
      {s.seo?.title && (
        <Helmet>
          <title>{s.seo.title}</title>
          <meta property="og:title" content={s.seo.title} />
          <meta name="twitter:title" content={s.seo.title} />
        </Helmet>
      )}

      {/* ================= HERO ================= */}
      <PageHero
        crumbs={[{ label: 'Services', to: '/services' }, ...(parent ? [{ label: parent.title, to: `/services/${parent.slug}` }] : []), { label: s.title }]}
        eyebrow={<><Icon name={s.icon} size={14} /> {cp.heroEyebrow ? cap(cp.heroEyebrow.toLowerCase()) : s.audience || s.category}</>}
        title={cp.heroTitle || s.title}
        intro={cp.heroIntro || s.shortDescription}
        image={isGreen ? photo('01').image : s.image || undefined}
        primary={{ href: '#enquire', label: cta, wa: waMsg }}
        accrText={inScope && nabcb ? `NABCB accredited for green audits · ${nabcb.registrationNo}` : s.slug === 'hygiene-rating-audits' ? 'QCI-recognised Hygiene Rating Audit Agency (HRAA)' : undefined}
        cards={
          <>
            {inScope && nabcb ? (
              <div className="phero__card">
                <img src={BADGE_SRC} alt="NABCB Accredited Inspection Body – Reg. No. IB 159" width="52" height="56" />
                <div><b>Within our NABCB scope</b><span>Type ‘A’ Inspection Body · {nabcb.registrationNo}</span></div>
              </div>
            ) : (
              <div className="phero__card">
                <span className="phero__card-ic"><Icon name={s.icon} size={22} /></span>
                <div><b>Independent third-party audit</b><span>{s.category}</span></div>
              </div>
            )}
            {s.scope?.length > 0 && (
              <div className="phero__card phero__card--sm">
                <span className="phero__card-num">{s.scope.length}</span>
                <div><b>Areas assessed</b><span>Clear report & recommendations</span></div>
              </div>
            )}
          </>
        }
      />

      {/* sticky in-page nav */}
      <nav className="svc-tabs" aria-label="On this page">
        <div className="container">
          {visible.map(([id, label]) => <a key={id} href={`#${id}`} className={active === id ? 'on' : ''}>{label}</a>)}
          <a href="#enquire" className="svc-tabs__cta">{cta}</a>
        </div>
      </nav>

      {/* ================= OVERVIEW ================= */}
      {has.overview && <section className="section svc-sec" id="overview">
        <div className="container svc-overview">
          <Reveal className="svc-overview__text">
            <span className="eyebrow">Overview</span>
            <h2>{cp.overviewTitle || `About our ${s.title.toLowerCase()}`}</h2>
            {!cp.heroTitle && s.audience && <p className="audience-line"><strong>Who it’s for:</strong> {s.audience.replace(/^For /, '')}</p>}
            <Paras text={s.intro} qHeads />
            <ServiceAccreditation slug={s.slug} copy={cp} />
          </Reveal>
          <Reveal className="svc-overview__media" delay={0.08}>
            {isGreen && <img src={photo('04').image} alt="Aspira green audit team inspecting campus green cover" loading="lazy" width={photo('04').width} height={photo('04').height} className="svc-own-photo" />}
            {overviewImg && <img src={imgSize(overviewImg, 900)} alt="" loading="lazy" width="900" height="700" />}
            {s.industries?.length > 0 && (
              <div className="svc-who">
                <h3><Building size={17} /> {cp.industriesTitle || 'Who we audit'}</h3>
                <ul>{s.industries.map((x) => <li key={x}><CheckCircle2 size={15} /> {x}</li>)}</ul>
              </div>
            )}
          </Reveal>
        </div>
      </section>}

      <CmsSlot pg={pg} after="overview" />

      {/* ================= SUB-SERVICES ================= */}
      {has.services && (
        <section className="section section--white svc-sec" id="services">
          <div className="container">
            <div className="svc-head"><span className="eyebrow">Audit types</span><h2>Specialised {s.title.toLowerCase()}</h2></div>
            <div className="svc-subs">
              {s.children.map((ch, i) => (
                <Reveal key={ch.slug} delay={i * 0.05} className="svc-sub">
                  {ch.image && <img src={imgSize(ch.image, 600)} alt="" loading="lazy" width="600" height="380" />}
                  <div>
                    <span className="svc-sub__ic"><Icon name={ch.icon} size={20} /></span>
                    <h3>{ch.title}</h3>
                    <p>{ch.shortDescription}</p>
                    <span className="svc-card__more">Learn more <ArrowUpRight size={14} /></span>
                  </div>
                  <Link to={`/services/${ch.slug}`} className="svc-card__link" aria-label={ch.title} />
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}

      <CmsSlot pg={pg} after="services" />

      {/* ================= BENEFITS ================= */}
      {has.benefits && (
        <section className="section svc-sec svc-benefits-sec" id="benefits">
          <div className="container">
            <div className="svc-head svc-head--split">
              <div><span className="eyebrow">{cp.benefitsEyebrow || 'Purpose & benefits'}</span><h2>{cp.benefitsTitle || 'Why it matters'}</h2></div>
              {s.purpose && <p>{s.purpose}</p>}
            </div>
            {s.benefits?.length > 0 && (
              <div className="svc-benefits">
                {s.benefits.map((b, i) => {
                  const I = BENEFIT_ICONS[i % BENEFIT_ICONS.length];
                  return (
                    <Reveal key={i} delay={(i % 4) * 0.05} className={`svc-benefit tone-${TONES[i % TONES.length]}`}>
                      <span className="svc-benefit__ic"><I size={20} /></span>
                      {(() => { const [bt, ...bd] = String(b).split(/\s–\s/); return bd.length ? <p><b>{bt}</b>{bd.join(' – ')}</p> : <p>{b}</p>; })()}
                    </Reveal>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      )}

      <CmsSlot pg={pg} after="benefits" />

      {/* ================= SCOPE ================= */}
      {has.scope && (
        <section className="section section--white svc-sec" id="scope">
          <div className="container svc-scope-wrap">
            <div className={`svc-scope-side ${s.scope.length <= 5 ? 'svc-scope-side--few' : ''}`}>
              <span className="eyebrow">Scope of audit</span>
              <h2>{cp.scopeTitle || 'What we assess'}</h2>
              <p className="muted-p">{cp.scopeIntro || `Every engagement is scoped to your site. A typical ${s.title.toLowerCase().replace(/s$/, '')} covers:`}</p>
              {(isGreen || isEnergy || scopeImg) && (
                <figure className="svc-scope-photo">
                  {isGreen
                    ? <img src={photo('03').image} width={photo('03').width} height={photo('03').height} alt="Aspira auditor taking an on-site environmental measurement" loading="lazy" decoding="async" />
                    : isEnergy
                    ? <img src={photo('13').image} width={photo('13').width} height={photo('13').height} alt="Aspira auditors reviewing rooftop solar panels during an energy audit" loading="lazy" decoding="async" />
                    : <img src={imgSize(scopeImg, 900)} alt="" loading="lazy" width="900" height="675" />}
                  {isGreen && <figcaption>{cp.scopeBadge || <><b>{s.scope.length}</b> areas assessed on site</>}</figcaption>}
                </figure>
              )}
              <div className="svc-scope-cta">
                <p>{cp.scopeNote || `Not sure what your ${isGreen ? 'campus' : 'site'} needs? We’ll confirm the scope with you before the audit.`}</p>
                <a href="#enquire" className="btn btn--green btn--sm">{cta} <ArrowRight size={15} /></a>
              </div>
            </div>
            <ol className={`svc-scope ${s.scope.length <= 5 ? 'svc-scope--few' : ''}`}>
              {s.scope.map((x, i) => {
                const [head, ...rest] = String(x).split(/\s[–-]\s/);
                const sub = childByTitle[head.toLowerCase().replace(/s$/, '')]; // safety audits: link each card to its page
                return (
                  <Reveal as="li" key={i} delay={(i % 4) * 0.04}>
                    <span className="n">{String(i + 1).padStart(2, '0')}</span>
                    <div><b>{sub ? <Link to={`/services/${sub.slug}`} className="svc-scope__link">{head} <ArrowRight size={14} /></Link> : head}</b>{rest.length > 0 && <span>{cap(rest.join(' – '))}</span>}</div>
                  </Reveal>
                );
              })}
            </ol>
          </div>
        </section>
      )}

      <CmsSlot pg={pg} after="scope" />

      {/* ================= STANDARDS ================= */}
      {has.standards && (
        <section className="section svc-sec" id="standards">
          <div className="container">
            <div className={`svc-head ${cp.standardsIntro ? 'svc-head--split' : ''}`}><div><span className="eyebrow">{cp.standardsEyebrow || 'Standards & regulations'}</span><h2>{cp.standardsTitle || 'Standards we work to'}</h2></div>{cp.standardsIntro && <p>{cp.standardsIntro}</p>}</div>
            <div className="svc-standards">
              {s.standards.map((st, i) => (
                <Reveal key={i} delay={(i % 3) * 0.05} className="svc-standard">
                  <span className="svc-standard__ic"><BookOpenCheck size={20} /></span>
                  <div><b>{st.name}</b>{st.description && <p>{st.description}</p>}</div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}

      <CmsSlot pg={pg} after="standards" />

      {/* ================= FEES (published fee table, e.g. hygiene rating audits) ================= */}
      {has.fees && (
        <section className="section section--white svc-sec" id="fees">
          <div className="container fees">
            <div className="fees__head">
              <span className="eyebrow">Fees</span>
              <h2>{cp.feesTitle || s.fees.title || 'Fee structure'}</h2>
              {(cp.feesIntro || s.fees.intro) && <p>{cp.feesIntro || s.fees.intro}</p>}
            </div>
            <Reveal className="fees__table-wrap">
              <table className="fees__table">
                <thead><tr>{(s.fees.columns || []).map((c) => <th key={c} scope="col">{c}</th>)}</tr></thead>
                <tbody>
                  {s.fees.rows.map((r, i) => (
                    <tr key={i}>{r.map((c, k) => (k === 0 ? <th key={k} scope="row">{c}</th> : <td key={k} className={k === r.length - 1 ? 'fees__amt' : ''}>{k === r.length - 1 && !String(c).includes('₹') ? <>₹ {c}</> : c}</td>))}</tr>
                  ))}
                </tbody>
              </table>
              {s.fees.footnote && <p className="fees__foot">{s.fees.footnote}</p>}
            </Reveal>
            {(cp.feesNotes || s.fees.notes)?.length > 0 && (
              <div className="fees__notes">
                <h3>Please note</h3>
                <ul>{(cp.feesNotes || s.fees.notes).map((n, i) => <li key={i}><CheckCircle2 size={16} /> <span>{n}</span></li>)}</ul>
              </div>
            )}
          </div>
        </section>
      )}

      <CmsSlot pg={pg} after="fees" />

      {/* ================= PROCESS ================= */}
      {has.process && (
        <section className="section svc-sec svc-process-sec" id="process">
          <div className="container">
            {isGreen ? (
              <>
                <div className="svc-head svc-head--center"><span className="eyebrow">Inspection process</span><h2>Green audit inspection flow</h2></div>
                <GreenAuditFlow />
              </>
            ) : (
              <>
                <div className="svc-head svc-head--center"><span className="eyebrow">{cp.processEyebrow || 'Audit process'}</span><h2>{cp.processTitle || 'How the audit works'}</h2>{cp.processIntro && <p>{cp.processIntro}</p>}</div>
                <ol className="svc-process">
                  {s.process.map((p, i) => (
                    <Reveal as="li" key={i} delay={i * 0.06}>
                      <span className="n">{i + 1}</span>
                      <h3>{p.title}</h3>
                      {p.description && <p>{p.description}</p>}
                    </Reveal>
                  ))}
                </ol>
              </>
            )}
          </div>
        </section>
      )}

      <CmsSlot pg={pg} after="process" />

      {/* ================= OWN AUDIT PHOTOS (green audits) ================= */}
      {has.photos && (
        <section className="section section--white svc-sec" id="photos">
          <div className="container">
            <div className="svc-head svc-photos__head">
              <div><span className="eyebrow">From our audits</span><h2>{cp.photosTitle || 'Green audits in the field'}</h2>{cp.photosIntro && <p className="muted-p">{cp.photosIntro}</p>}</div>
              <Link to="/gallery" className="btn btn--outline">View full gallery <ArrowRight size={16} /></Link>
            </div>
            <div className="svc-photos">
              {['01', '02', '11', '04', '05', '06', '07', '08', '09'].map(photo).map((ph, i) => (
                <Reveal key={ph._id} delay={i * 0.04} as={Link} to="/gallery" className="svc-photos__item">
                  <img src={ph.thumb} srcSet={`${ph.thumb} 720w, ${ph.image} ${ph.width}w`} sizes="(max-width: 700px) 50vw, 25vw" width={ph.width} height={ph.height} alt={ph.title} loading="lazy" decoding="async" />
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}

      <CmsSlot pg={pg} after="photos" />

      {/* ================= WHY + ENQUIRY ================= */}
      {has.enquire && <section className="section svc-sec" id="enquire">
        <div className="container svc-enquire">
          <Reveal className="svc-why">
            <span className="eyebrow">{cp.whyEyebrow || 'Why choose Aspira'}</span>
            <h2>{cp.whyTitle || (s.formType === 'institution' ? 'Trusted by institutions preparing for NAAC' : s.formType === 'restaurant' ? 'A hygiene audit that helps your restaurant improve' : 'Independent audits you can rely on')}</h2>
            {cp.whyIntro && <p className="muted-p">{cp.whyIntro}</p>}
            {s.whyChoose?.length > 0 && (
              <ul className="svc-why__list">{s.whyChoose.map((w) => <li key={w}><CheckCircle2 size={18} /> {w}</li>)}</ul>
            )}
            <div className="svc-contact">
              <h3>Talk to our experts</h3>
              {(c.phones || []).slice(0, 2).map((p) => <a key={p} href={`tel:${p.replace(/[^+\d]/g, '')}`}><Phone size={16} /> {p}</a>)}
              {c.emails?.[0] && <a href={`mailto:${c.emails[0]}`}><Mail size={16} /> {c.emails[0]}</a>}
              {wa && <a href={waLink(wa, waMsg)} target="_blank" rel="noopener noreferrer"><MessageCircle size={16} /> Chat on WhatsApp</a>}
              {s.brochure && <a href={fileUrl(s.brochure)} target="_blank" rel="noopener noreferrer"><Download size={16} /> Download brochure</a>}
            </div>
          </Reveal>
          <Reveal delay={0.08}>
            <EnquiryForm
              title={cp.formTitle || cta}
              subtitle={cp.formIntro || (s.formType === 'institution' ? 'For schools, colleges, universities and other educational institutions.' : s.formType === 'restaurant' ? 'For restaurants, hotels, cafes and food outlets.' : "Share a few details and we'll get back to you with scope, timelines and fees.")}
              service={s.title}
              serviceSlug={s.slug}
              category={s.category}
              variant={s.formType || 'default'}
              lockService
              intent="quote"
              config={cp.form}
            />
          </Reveal>
        </div>
      </section>}

      <CmsSlot pg={pg} after="enquire" />

      {/* ================= FAQ ================= */}
      {has.faq && (
        <section className="section section--white svc-sec" id="faq">
          <div className="container svc-faq">
            <div>
              <span className="eyebrow">FAQs</span>
              <h2>{cp.faqTitle || 'Frequently asked questions'}</h2>
              <p className="muted-p">{cp.faqIntro || 'Can’t find your answer? Ask us directly — we reply quickly.'}</p>
              <div className="svc-faq__actions">
                <button className="btn btn--sm" onClick={() => window.dispatchEvent(new Event('aspira:open-chat'))}><ClipboardList size={15} /> Ask in chat</button>
                {wa && <a href={waLink(wa, waMsg)} className="btn btn--wa btn--sm" target="_blank" rel="noopener noreferrer"><MessageCircle size={15} /> WhatsApp</a>}
              </div>
            </div>
            <Faq items={s.faqs} />
          </div>
        </section>
      )}

      <CmsSlot pg={pg} after="faq" />

      {/* ================= RELATED ================= */}
      {s.related?.length > 0 && (
        <section className="section section--tight">
          <div className="container">
            <div className="svc-head"><span className="eyebrow">Related services</span><h2>You may also need</h2></div>
            <div className="svc-related">
              {s.related.map((r) => (
                <Link key={r.slug} to={`/services/${r.slug}`} className="svc-related__item">
                  <span className="svc-sub__ic"><Icon name={r.icon} size={18} /></span>
                  <span><b>{r.title}</b><small>{r.shortDescription}</small></span>
                  <ArrowUpRight size={16} />
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      <Testimonials serviceSlug={s.slug} />
      <CmsSlot pg={pg} after="related" />
      <CtaBand service={s.title} title={cta} text={s.audience ? `${s.audience}. Talk to us about scope, timelines and fees.` : undefined} />
    </>
  );
}
