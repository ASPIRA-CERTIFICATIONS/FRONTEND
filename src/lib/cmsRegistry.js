/**
 * Every editable website page and its built-in sections.
 * `fields` = what the admin can edit for that section. `defaults` = the current website
 * content (used until the admin saves something). Headings: wrap a word in *stars* for accent colour.
 */
const intro = (eyebrow, heading, introText, extra = {}) => ({
  key: 'intro',
  label: 'Page header',
  fields: ['eyebrow', 'heading', 'intro', ...(extra.image ? ['image', 'imageAlt'] : [])],
  defaults: (ctx) => ({ eyebrow, heading, intro: typeof introText === 'function' ? introText(ctx) : introText }),
  hideable: false,
});
const head = (key, label, eyebrow, heading, text, more = {}) => ({
  key,
  label,
  fields: ['eyebrow', 'heading', 'intro', ...(more.fields || [])],
  defaults: (ctx) => ({ eyebrow, heading, intro: text, ...(typeof more.defaults === 'function' ? more.defaults(ctx) : more.defaults || {}) }),
  itemFields: more.itemFields,
  itemLabel: more.itemLabel,
  note: more.note,
});
const cta = (title = 'Ready to get audit-ready?', text = 'Speak to our team about scope, timelines and fees. We respond to every enquiry.') => ({
  key: 'cta',
  label: 'Call-to-action band (bottom)',
  fields: ['heading', 'intro', 'buttons'],
  defaults: () => ({ heading: title, intro: text, buttons: [{ label: 'Request a quote', href: '/contact?intent=quote#enquiry' }] }),
  note: 'The phone number button is added automatically from Settings.',
});
const why = {
  key: 'why',
  label: 'Why Aspira',
  fields: ['eyebrow', 'heading', 'intro', 'items', 'buttons'],
  itemFields: ['title', 'text'],
  itemLabel: 'Reason',
  defaults: () => ({
    eyebrow: 'Why Aspira',
    heading: 'Why organisations choose Aspira',
    intro: 'Our commitments are set out in our Quality, Impartiality and Confidentiality policies, signed by our top management.',
    items: [
      { title: 'Standards-based inspections', text: 'Every audit and inspection is aligned with national and international standards and regulations.' },
      { title: 'Independent & impartial', text: 'We do not provide consultancy, training or internal audits to the clients we inspect.' },
      { title: 'Evidence-based decisions', text: 'Findings rest on objective evidence – free from commercial, financial or external influence.' },
      { title: 'Strict confidentiality', text: 'Client information is protected in line with ISO/IEC 17020 and the DPDP Act 2023.' },
      { title: 'Impartiality Committee', text: 'A dedicated committee regularly reviews and monitors impartiality risks.' },
      { title: 'Continuous improvement', text: 'Our systems, processes and resources are reviewed and improved through audits.' },
    ],
    buttons: [{ label: 'Read our policies', href: '/policies' }, { label: 'About Aspira', href: '/about' }],
  }),
};

export const CMS_PAGES = [
  {
    slug: 'home',
    label: 'Home',
    path: '/',
    sections: [
      { key: 'banner', label: 'Accreditation banner (top strip)', fields: ['body', 'buttons'], defaults: () => ({ body: 'We are a National Accreditation Board for Certification Bodies (NABCB) accredited Inspection Body (Reg No: IB 159) for green audits for educational institutions (IAF Scope 28)', buttons: [{ label: 'Verify', href: 'https://nabcb.qci.org.in/ib-159/' }] }) },
      {
        key: 'hero',
        label: 'Hero',
        fields: ['eyebrow', 'heading', 'intro', 'buttons'],
        defaults: ({ settings = {} }) => ({ eyebrow: settings.tagline || 'Audits · Inspections · Assessments', heading: settings.heroTitle || 'Audits & inspections you can rely on', intro: settings.heroSubtitle || '', buttons: [{ label: 'Request an audit quote', href: '/contact?intent=quote#enquiry' }] }),
        note: 'Wrap words in *stars* to show them in green (if there are no stars, the last two words are green). Background photos: Admin → Settings → Hero image.',
        hideable: false,
      },
      { key: 'commitments', label: 'Hero card – our commitments', fields: ['heading', 'items'], itemFields: ['title', 'text'], itemLabel: 'Commitment', defaults: () => ({ heading: 'Our commitments', items: [{ title: 'Impartial', text: 'No consultancy, training or internal audits for the clients we inspect.' }, { title: 'Independent', text: 'Type ‘A’ inspection body – free from commercial or financial influence.' }, { title: 'Confidential', text: 'Client information protected in line with ISO/IEC 17020.' }, { title: 'Evidence-based', text: 'Every finding rests on objective, verifiable evidence.' }] }) },
      { key: 'facts', label: 'Strip below the hero (How an Aspira audit works)', fields: ['heading', 'items'], itemFields: ['title', 'text'], itemLabel: 'Item (value + label)', defaults: ({ services = [] }) => ({ heading: '', items: [{ title: String(services.length || 11), text: 'Audit & inspection services' }, { title: '8', text: 'Sectors served' }, { title: 'Type ‘A’', text: 'Independent inspection body' }, { title: 'ISO/IEC 17020', text: 'Inspection standard' }] }), note: 'Numbers count up automatically.' },
      head('about', 'About Aspira', 'About Aspira', 'Independent audits you can rely on', '', {
        fields: ['body', 'image', 'imageAlt', 'items', 'buttons'],
        itemFields: ['title', 'text'],
        itemLabel: 'Service line',
        defaults: (ctx) => ({
          body: `${((ctx.settings || {}).aboutShort || '').split('\n\n')[0]}\n\nWe are a business-to-business (B2B) company – our clients are organisations, not individual consumers.`,
          image: '',
          imageAlt: 'Aspira audit team with faculty members of an institution',
          items: ['green-audits', 'hygiene-rating-audits', 'safety-audits', 'energy-audits']
            .map((slug) => (ctx.services || []).find((x) => x.slug === slug))
            .filter(Boolean)
            .map((x) => ({ title: x.title, text: x.audience || '' })),
          buttons: [{ label: 'More about us', href: '/about' }],
        }),
        note: 'Leave the service lines empty to list Green, Hygiene, Safety and Energy audits. Leave the image empty to use the company photo.',
      }),
      head('services', 'Our services', 'Our services', 'Audit & inspection services', 'Independent, standards-based audits for institutions, food businesses, workplaces and buildings.', { fields: ['buttons'], defaults: { buttons: [{ label: 'View all services', href: '/services' }] }, note: 'Service cards come from Admin → Services.' }),
      why,
      head('enquiry', 'Enquiry form', 'Get started', 'Tell us what you need', "Share a few details about your organisation and the audit or inspection you need – we'll confirm the scope, standards and timeline."),
      head('sectors', 'Who we serve', 'Who we serve', 'Sectors we work with', 'Independent audits and inspections for organisations across these sectors.', { fields: ['items'], itemFields: ['title'], itemLabel: 'Sector', defaults: { items: ['Educational institutions', 'Restaurants & food businesses', 'Hotels & hospitality', 'Builders & contractors', 'Factories & industries', 'Commercial buildings', 'Warehouses & logistics', 'Offices & workplaces'].map((title) => ({ title })) } }),
      head('gallery', 'Gallery preview', 'Gallery', 'From our audits', 'Real photos from our on-site inspection audits.', { fields: ['buttons'], defaults: { buttons: [{ label: 'View full gallery', href: '/gallery' }] } }),
      head('process', 'How it works', 'How it works', 'From enquiry to report', 'A clear, documented process for every audit and inspection.', { fields: ['items'], itemFields: ['title', 'text'], itemLabel: 'Step', defaults: ({ settings = {} }) => ({ items: (settings.process || []).slice(0, 6).map((p) => ({ title: p.title, text: p.description })) }) }),
      head('testimonials', 'Client testimonials', 'Client testimonials', 'What our clients say', 'Organisations we have audited share their experience of working with Aspira.', { fields: ['buttons'], defaults: { buttons: [{ label: 'Read all testimonials', href: '/testimonials' }] } }),
      head('founder', 'From our founder', 'From our founder', '“The places where we live, learn and eat should be cleaner, greener and safer. We exist to make sure they are.”', 'Karthiga S\nFounder & Managing Director', {
        fields: ['image', 'imageAlt', 'buttons'],
        defaults: { image: '/founder/karthiga-s.webp', imageAlt: 'Karthiga S, Founder & Managing Director of Aspira Certifications', buttons: [{ label: 'Read her story', href: 'https://karthiga-s1.netlify.app/' }] },
        note: 'Shown after the client testimonials. Heading = the quote. Intro: first line = name, second line = title. The button opens the founder page.',
      }),
      head('insights', 'Insights (latest articles)', 'Insights', 'Guides from our auditors', '', { note: 'Shown when blog posts are published.' }),
      head('faq', 'FAQ', 'FAQ', 'Frequently asked questions', '', { fields: ['items'], itemFields: ['title', 'text'], itemLabel: 'Question & answer', note: 'Leave the questions empty to show FAQs from the Green, Hygiene and Safety service pages.' }),
      cta('Planning an audit or inspection?', "Tell us about your organisation and we'll confirm the scope, standards and timeline."),
    ],
  },
  {
    slug: 'about',
    label: 'About us',
    path: '/about',
    sections: [
      { ...intro('About Aspira', 'Aspiring to improve the *quality of lives*', ({ settings = {} }) => settings.aboutShort || '', { image: true }), note: 'Leave the image empty to use the company photo (or Settings → About image).' },
      { key: 'story', label: 'Our story', fields: ['eyebrow', 'heading', 'body'], defaults: ({ settings = {} }) => ({ eyebrow: 'Our story', heading: 'Impartial. Transparent. *Technically sound.*', body: settings.aboutLong || '' }) },
      head('field', 'In the field (photos)', 'In the field', 'Our on-site *inspection audits*', '', { fields: ['buttons'], defaults: { buttons: [{ label: 'View our gallery', href: '/gallery' }] } }),
      { key: 'vision', label: 'Vision & mission', fields: ['items'], itemFields: ['title', 'text'], itemLabel: 'Card', defaults: ({ settings = {} }) => ({ items: [{ title: 'Our vision', text: settings.vision || '' }, { title: 'Our mission', text: settings.mission || '' }] }) },
      { key: 'values', label: 'Our values', fields: ['eyebrow', 'heading', 'items'], itemFields: ['title', 'text'], itemLabel: 'Value', defaults: ({ settings = {} }) => ({ eyebrow: 'Our values', heading: 'What guides every audit', items: (settings.values || []).map((v) => ({ title: v.title, text: v.description })) }) },
      { key: 'pillars', label: 'Our focus (People · Processes · Planet)', fields: ['eyebrow', 'heading', 'items'], itemFields: ['title', 'text'], itemLabel: 'Pillar', defaults: ({ settings = {} }) => ({ eyebrow: 'Our focus', heading: 'People. Processes. *Planet.*', items: (settings.pillars || []).map((v) => ({ title: v.title, text: v.description })) }) },
      why,
      cta(),
    ],
  },
  { slug: 'services', label: 'Services (list)', path: '/services', sections: [intro('Services', 'Audit & *inspection* services', 'We check whether institutions, restaurants and businesses follow the required environmental, hygiene and safety standards — with a clear report and practical recommendations.'), cta()] },
  {
    slug: 'service',
    label: 'Service detail pages',
    path: '/services/:slug',
    template: true,
    sections: [['overview', 'Overview'], ['services', 'Sub-services'], ['benefits', 'Benefits'], ['scope', 'Scope of audit'], ['standards', 'Standards'], ['fees', 'Fees table'], ['process', 'Process / flowchart'], ['photos', 'Our audit photos'], ['enquire', 'Why us + enquiry form'], ['faq', 'FAQs'], ['related', 'Related services & testimonials']]
      .map(([key, label]) => ({ key, label, fields: [], note: 'The text of this section is edited in Admin → Services. Here you can hide it or add new sections after it.' }))
      .concat([cta()]),
  },
  {
    slug: 'accreditations',
    label: 'Accreditation',
    path: '/accreditations',
    sections: [
      intro('Accreditation', 'Accreditations & *recognitions*', 'Accreditations are a mark of credibility, impartiality, and adherence to international standards.'),
      { key: 'nabcb', label: 'NABCB accreditation', fields: ['eyebrow', 'heading', 'intro', 'body'], defaults: () => ({ eyebrow: 'National Accreditation Board for Certification Bodies', heading: 'NABCB Accreditation', intro: '', body: '' }), note: 'The certificate pages come from Admin → Accreditations. "Intro" is shown as the question heading above the text.' },
      { key: 'qci', label: 'QCI recognition', fields: ['eyebrow', 'heading', 'intro', 'body', 'items', 'buttons'], itemFields: ['title'], itemLabel: 'Point', defaults: () => ({ eyebrow: 'Quality Council of India', heading: 'QCI Recognition', intro: '', body: '', items: [], buttons: [{ label: 'Hygiene rating audits', href: '/services/hygiene-rating-audits' }] }) },
    ],
  },
  { slug: 'gallery', label: 'Gallery', path: '/gallery', sections: [intro('Gallery', 'Our work in pictures', 'Real photos from our on-site inspection audits.')] },
  {
    slug: 'careers',
    label: 'Careers',
    path: '/careers',
    sections: [
      intro('Careers', 'Work with Aspira Certifications', "We are an independent, NABCB-accredited inspection body based in Chennai. If you'd like to be part of our team, see our current openings or send us your resume."),
      { key: 'openings', label: 'Current openings', fields: ['heading', 'body'], defaults: () => ({ heading: 'Current openings', body: "There are no open positions right now.\n\nYou're welcome to send your resume below – we'll keep it on file and contact you when a suitable role opens." }), note: 'The text is shown when there are no open jobs. Jobs are added in Admin → Careers.' },
      { key: 'apply', label: 'Send your resume', fields: ['heading', 'items', 'intro'], itemFields: ['title'], itemLabel: 'Step', defaults: () => ({ heading: 'Send your resume', intro: '', items: [{ title: 'Submit your details and resume using this form.' }, { title: 'We review every application we receive.' }, { title: 'We contact you if your profile matches a current or upcoming role.' }] }) },
    ],
  },
  { slug: 'policies', label: 'Policies', path: '/policies', sections: [intro('Policies', 'Our policies', 'How we work as an independent inspection body – and how we treat the information you share with us.')] },
  { slug: 'testimonials', label: 'Testimonials', path: '/testimonials', sections: [intro('Client testimonials', 'What our clients *say*', 'At Aspira Certifications, audits are conducted with a strong focus on credibility, rigor, and value. Our work supports organizations in strengthening compliance, improving systems, and advancing quality, safety, and sustainability practices. Here’s what organizations say about their experience working with us.'), cta()] },
  { slug: 'contact', label: 'Contact', path: '/contact', sections: [intro('Contact', "Let's talk about your *audit*", 'Request a quote or speak to our experts — we respond to every enquiry.')] },
  {
    slug: 'complaints',
    label: 'Complaints & appeals',
    path: '/complaints-and-appeals',
    sections: [
      intro('Impartiality', 'Complaints & *appeals*', 'Every complaint and appeal is acknowledged, recorded and handled impartially under our documented procedure.'),
      { key: 'procedure', label: 'Complaints procedure', fields: ['eyebrow', 'heading', 'intro', 'items'], itemFields: ['title', 'text'], itemLabel: 'Step', defaults: () => ({ eyebrow: 'Complaints & appeals procedure', heading: 'How we handle complaints and appeals', intro: "At Aspira Certifications Pvt. Ltd., we are committed to impartiality, fairness, and transparency in all our inspection and audit activities. We value feedback from our clients and stakeholders, and we have established a defined process for receiving, evaluating, and making decisions on complaints and appeals. Every submission is treated with seriousness, confidentiality, and integrity, ensuring that no complainant or appellant faces any form of discrimination or disadvantage.", items: [{ title: 'Raising a complaint or appeal', text: "Any client, Food Business Operator (FBO), or interested party may raise a complaint or appeal relating to Aspira Certifications Pvt. Ltd.,\u2019s inspection or audit processes and decisions. Submissions can be made by email to complaintsaspira@gmail.com, with a copy to karthiga.aspira@gmail.com. Verbal complaints received in person or over the phone are also documented within 24 hours to ensure proper tracking and timely action. Once received, all complaints and appeals are acknowledged, recorded, and handled in accordance with our documented procedure." }, { title: 'Review and investigation', text: "Each complaint or appeal is reviewed by the Quality Manager, who verifies its relevance, gathers the necessary information, and ensures impartial handling. The process guarantees that no individual involved in the original inspection or decision participates in the evaluation of the related complaint or appeal. Investigations are conducted objectively, with appropriate corrective and preventive actions taken to address the issue and avoid recurrence. Complaints concerning auditor behavior\u2014such as bias, lack of professionalism, or communication issues\u2014are independently reviewed and resolved, and repeated instances may lead to retraining, reassignment, or removal of the auditor involved." }, { title: 'Resolution', text: "Aspira Certifications Pvt. Ltd., aims to resolve all complaints and appeals within 15 working days from the date of receipt. In cases requiring additional time, the complainant or appellant is informed of the progress. Once resolved, the decision is formally communicated to the concerned party." }, { title: 'Escalation', text: "If the complainant or appellant remains unsatisfied, the issue may be escalated to the Managing Director, whose decision shall be final. All decisions are made by personnel who were not involved in the original audit or inspection activities, ensuring full impartiality." }] }), note: 'Text from the old website. Email addresses in the text become clickable links.' },
      { key: 'appeals', label: 'Hygiene rating appeals', fields: ['eyebrow', 'heading', 'body'], defaults: () => ({ eyebrow: 'Hygiene rating audits', heading: 'Appeals related to *Hygiene Rating Audits*', body: "For appeals related to the Hygiene Rating Audit (HRAA) Scheme, Aspira Certifications Pvt. Ltd., follows the process prescribed under the QCI\u2013PADD guidelines. Appeals may be submitted in writing or online by the FBO or applicant. Each appeal is acknowledged and logged with a unique reference number. The Quality Manager reviews and investigates the appeal impartially, ensuring that the personnel involved in the original audit are excluded from the process.\n\nIf the appeal cannot be resolved internally within 15 days, it is escalated to the Quality Council of India (QCI). If still unresolved or unsatisfactory, the appellant may further escalate the matter to the Food Safety and Standards Authority of India (FSSAI) within 15 days of QCI\u2019s decision. At every stage, the appellant is kept informed of the review status and final decision." }) },
      { key: 'form', label: 'Complaint form', fields: ['heading', 'intro'], defaults: () => ({ heading: 'Submit a complaint or appeal', intro: "To raise a complaint or appeal, or if you would like more information about our process, please write to us at complaintsaspira@gmail.com, copying karthiga.aspira@gmail.com. We are here to listen and respond with fairness and professionalism." }) },
    ],
  },
  {
    slug: 'certificate-status',
    label: 'Certificate status',
    path: '/certificate-status',
    sections: [
      intro('Certificate status', 'Check the status of an *Aspira certificate*', 'Fill in the details below exactly as printed on the certificate. Our team will verify the certificate and confirm its status to you by email.'),
      { key: 'howto', label: 'How it works (card)', fields: ['heading', 'items'], itemFields: ['title', 'text'], itemLabel: 'Step', defaults: () => ({ heading: 'How it works', items: [{ title: 'Enter the details', text: 'Your name, email and the certificate number exactly as printed on the certificate.' }, { title: 'We verify it', text: 'Our team checks the certificate against our records.' }, { title: 'You hear back', text: 'We confirm by email whether Aspira issued it and its current status.' }] }) },
      { key: 'form', label: 'Certificate status form', fields: ['heading', 'intro'], defaults: () => ({ heading: 'Certificate status', intro: 'Fields marked * are required.' }) },
    ],
  },
  { slug: 'resources', label: 'Insights & guides', path: '/resources', sections: [intro('Insights & guides', 'Learning resources *for audits*', 'Technical guides, checklists and reference material to help you prepare for green, hygiene and safety audits.'), cta()] },
  { slug: 'blog', label: 'Blog', path: '/blog', sections: [intro('Insights', 'Guides for institutions & *food businesses*', 'Practical articles on green audits, hygiene rating, accreditation and safety — written by the Aspira team.'), cta()] },
];

export const CUSTOM_LAYOUTS = [
  ['text', 'Text', 'Heading and paragraphs'],
  ['text-image', 'Text + image (image right)', 'Paragraphs with a photo on the right'],
  ['image-text', 'Image + text (image left)', 'Paragraphs with a photo on the left'],
  ['cards', 'Cards', 'A grid of cards – title, text, optional image and link'],
  ['list', 'Checklist', 'Points with green ticks'],
  ['faq', 'FAQ', 'Questions and answers'],
  ['gallery', 'Photo gallery', 'A grid of photos'],
  ['cta', 'Call to action', 'Dark band with heading and buttons'],
  ['quote', 'Quote', 'A highlighted quote with name'],
];
