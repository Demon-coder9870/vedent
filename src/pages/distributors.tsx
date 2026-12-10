import React, { useEffect, useRef, useState } from 'react';
import { GetStaticProps } from 'next';
import Head from 'next/head';
import Link from 'next/link';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import PageHeader from '@/components/layout/PageHeader';
import SocialMeta from '@/components/common/SocialMeta';
import CtaSection from '@/components/home/CtaSection';
import { getCanonicalUrl, SITE_URL } from '@/data/seoConfig';
import { getBreadcrumbListSchema } from '@/data/schemaConfig';
import { seoOverrideProps } from '@/lib/meta-tags/store';
import styles from '@/styles/Distributors.module.css';

const PAGE_PATH = '/distributors';
const TITLE = 'Become a Distributor | Herbal Feed Additives | VEDVET';
const DESCRIPTION =
  'Partner with VEDVET to distribute herbal and natural feed additives for poultry, swine, livestock, aqua and pets, with certified quality and export support.';

const PHONE_DISPLAY = '+91 999 77 148 00';
const PHONE_LINK = '+919997714800';
const WHATSAPP_LINK = 'https://wa.me/919997714800?text=' + encodeURIComponent('Hello VEDVET, I would like to discuss a distribution partnership.');

// Key numbers: `num` counts up when the panel scrolls into view; `suffix` and `unit` stay fixed.
// Thin line icons for the key-number cards (stroke only, no fill).
const LineIcon = ({ children }: { children: React.ReactNode }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {children}
  </svg>
);
const SproutLine = () => (
  <LineIcon>
    <path d="M12 21v-9" />
    <path d="M12 12C12 8.1 9 5 5 5c0 3.9 3 7 7 7z" />
    <path d="M12 10c0-3.3 2.7-6 7-6 0 3.3-2.7 6-7 6z" />
  </LineIcon>
);
const GlobeLine = () => (
  <LineIcon>
    <circle cx="12" cy="12" r="9" />
    <path d="M3 12h18" />
    <path d="M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z" />
  </LineIcon>
);
const CalendarLine = () => (
  <LineIcon>
    <rect x="3.5" y="5" width="17" height="15.5" rx="2" />
    <path d="M3.5 9.5h17" />
    <path d="M8 3v4M16 3v4" />
    <path d="M8 13.5h2M14 13.5h2M8 17h2" />
  </LineIcon>
);
const PawLine = () => (
  <LineIcon>
    <ellipse cx="6.5" cy="10.5" rx="1.7" ry="2.2" />
    <ellipse cx="17.5" cy="10.5" rx="1.7" ry="2.2" />
    <ellipse cx="10" cy="6" rx="1.7" ry="2.2" />
    <ellipse cx="14" cy="6" rx="1.7" ry="2.2" />
    <path d="M12 12.5c-2.8 0-5.5 3.2-5.5 5.4 0 1.6 1.3 2.5 2.7 2.5 1.1 0 1.8-.5 2.8-.5s1.7.5 2.8.5c1.4 0 2.7-.9 2.7-2.5 0-2.2-2.7-5.4-5.5-5.4z" />
  </LineIcon>
);

const stats = [
  { icon: <SproutLine />, num: 52, suffix: '+', unit: '', label: 'Herbal and natural products' },
  { icon: <GlobeLine />, num: 18, suffix: '+', unit: '', label: 'Countries served' },
  { icon: <CalendarLine />, num: 12, suffix: '+', unit: 'years', label: 'Of industry experience' },
  { icon: <PawLine />, num: 5, suffix: '', unit: 'sectors', label: 'Poultry, swine, livestock, aqua and pets' },
];

/** Counts from 0 to `to` once `run` is true. Server HTML holds the final number (SEO / no-JS). */
function CountUp({ to, run }: { to: number; run: boolean }) {
  const [value, setValue] = useState(to);
  const started = useRef(false);

  useEffect(() => {
    if (!run || started.current) return;
    started.current = true;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const duration = 2400;
    let frame = 0;
    let start = 0;
    const tick = (now: number) => {
      if (!start) start = now;
      const t = Math.min((now - start) / duration, 1);
      setValue(Math.round(to * (1 - Math.pow(1 - t, 3)))); // ease-out cubic
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    setValue(0);
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [run, to]);

  return <>{value}</>;
}

/** Key-number cards; the numbers count up when scrolled into view. */
function StatsPanel() {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setVisible(true);
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          io.disconnect();
        }
      },
      { threshold: 0.3 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={ref} className={styles.statsPanel}>
      {stats.map((s, i) => (
        <div key={s.label} className={styles.statCell} style={{ ['--i' as string]: i } as React.CSSProperties}>
          <div className={styles.statInner}>
            <div className={styles.statHead}>
              <span className={styles.statIcon}>{s.icon}</span>
              <span className={styles.statIndex} aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
            </div>
            <div className={styles.statValue}>
              <CountUp to={s.num} run={visible} />
              {s.suffix}
              {s.unit && <span className={styles.statUnit}>{s.unit}</span>}
            </div>
            <span className={styles.statLine} aria-hidden="true" />
            <div className={styles.statLabel}>{s.label}</div>
          </div>
        </div>
      ))}
    </div>
  );
}

const reasons = [
  {
    icon: 'bi-grid-3x3-gap-fill',
    title: 'One Portfolio, Five Sectors',
    text: 'A single partner for 52+ herbal and natural feed additives across poultry, swine, livestock, aquaculture and companion animals, so you can serve your entire customer base from one source.',
  },
  {
    icon: 'bi-flower1',
    title: 'Natural Alternatives to Synthetics',
    text: 'Phytogenic sources of methionine, lysine and choline that help replace synthetic additives in the ration, a compelling proposition for feed mills and integrators.',
  },
  {
    icon: 'bi-patch-check-fill',
    title: 'Certified Quality Standards',
    text: 'Every formulation is produced under internationally recognised quality systems, including ISO 9001, ISO 22000, FAMI-QS, GMP, HACCP and HALAL.',
    link: { href: '/accreditations', label: 'View our accreditations' },
  },
  {
    icon: 'bi-box-seam-fill',
    title: 'Dependable Supply',
    text: 'Consistent batch quality and disciplined production planning, so you can fulfil repeat orders with confidence.',
  },
  {
    icon: 'bi-file-earmark-text-fill',
    title: 'Regulatory Support',
    text: 'Comprehensive technical dossiers to support product registration in your country, provided to confirmed partners.',
  },
  {
    icon: 'bi-megaphone-fill',
    title: 'Marketing and Technical Training',
    text: 'Product datasheets, catalogues and structured product training that equip your sales team to present the range with authority.',
  },
];

const lookingFor = [
  'Established importers and distributors of feed additives, premixes or animal health products',
  'Active sales channels to farms, feed mills, integrators or veterinary professionals',
  'Capability to manage product registration and import permits in your territory',
  'Warehousing infrastructure and reliable local distribution',
  'A sales or technical team dedicated to customer support',
];

const partnersReceive = [
  { icon: 'bi-tag-fill', text: 'Competitive distributor pricing' },
  { icon: 'bi-flask-fill', text: 'Product samples for evaluation' },
  { icon: 'bi-file-earmark-text-fill', text: 'Technical datasheets and registration dossiers' },
  { icon: 'bi-megaphone-fill', text: 'Marketing collateral and product literature' },
  { icon: 'bi-easel2-fill', text: 'Product and sales training for your team' },
  { icon: 'bi-person-fill', text: 'A dedicated point of contact at VEDVET' },
];

const steps = [
  { num: '1', title: 'Connect', desc: 'Submit your application. Our export team reviews your profile and schedules a call to understand your market and objectives.' },
  { num: '2', title: 'Finalise', desc: 'Together we agree the product portfolio, pricing, territory and registration plan, and share samples and technical documentation.' },
  { num: '3', title: 'Fulfil', desc: 'Your order is manufactured and packed under certified quality systems, complete with full export documentation.' },
  { num: '4', title: 'Deliver', desc: 'Your consignment is dispatched safely and on time, backed by ongoing training, marketing support and repeat supply.' },
];

const range = [
  { slug: 'poultry', title: 'Poultry', img: '/images/poultry-mobile.webp', text: 'Solutions for growth, gut health, liver function and amino acid nutrition.' },
  { slug: 'swine', title: 'Swine', img: '/images/swine-mobile.webp', text: 'Natural lysine sources with gut health and stress management support.' },
  { slug: 'livestock', title: 'Livestock', img: '/images/livestock-mobile.webp', text: 'Support for milk yield, fertility, rumen function and mineral balance.' },
  { slug: 'aqua', title: 'Aqua', img: '/images/aqua_fish-mobile.webp', text: 'Pond water quality, dissolved oxygen and growth performance solutions.' },
  { slug: 'pets', title: 'Pets', img: '/images/pets-mobile.webp', text: 'Digestive, liver, skin and coat, and bone health for companion animals.' },
];

const faqs = [
  {
    q: 'Is there a minimum order quantity?',
    a: 'Order quantities vary by product and market. During our initial discussion, our export team will recommend a suitable starting portfolio for your territory.',
  },
  {
    q: 'Do you offer exclusive territories?',
    a: 'Territory arrangements are agreed individually with each partner, based on market potential and registration commitment.',
  },
  {
    q: 'Can I receive samples before placing an order?',
    a: 'Yes. Evaluation samples are arranged following an initial discussion with our export team.',
  },
  {
    q: 'Will VEDVET support product registration?',
    a: 'Yes. We provide confirmed partners with the technical documentation required for product registration in their country.',
  },
  {
    q: 'Which certifications does VEDVET hold?',
    a: 'VEDVET holds HALAL, GMO, ISO 9001, ISO 22000, FAMI-QS, GMP and HACCP certifications, reflecting our commitment to quality, safety and international regulatory standards.',
  },
];

const BUSINESS_TYPES = [
  'Importer',
  'Distributor',
  'Importer and distributor',
  'Feed mill or premix manufacturer',
  'Poultry or livestock integrator',
  'Veterinary or animal health trader',
  'Other',
];
const YEARS = ['Less than 2 years', '2 to 5 years', '5 to 10 years', 'More than 10 years'];
const REGISTRATION = ['Yes, we manage registrations in-house', 'No, we would require support', 'Not required in our market'];
const SECTORS = ['Poultry', 'Swine', 'Livestock', 'Aquaculture', 'Pets'];

/** Dropdown that looks like the form's other selects but lets several sectors be ticked. */
function SectorDropdown({ selected, onToggle, labelId }: { selected: string[]; onToggle: (s: string) => void; labelId: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  // Keep the chosen sectors in the same order as the list.
  const chosen = SECTORS.filter((s) => selected.includes(s));

  return (
    <div ref={ref} className={styles.multi}>
      <button
        type="button"
        className={styles.multiButton}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-labelledby={labelId}
        data-empty={chosen.length === 0 || undefined}
        onClick={() => setOpen((o) => !o)}
      >
        <span className={styles.multiValue}>{chosen.length ? chosen.join(', ') : 'Select sectors'}</span>
        <i className={`bi bi-chevron-down ${styles.multiChevron}`} aria-hidden="true" />
      </button>
      {open && (
        <div className={styles.multiMenu} role="listbox" aria-multiselectable="true" aria-labelledby={labelId}>
          {SECTORS.map((s) => (
            <label key={s} className={styles.multiOption}>
              <input type="checkbox" checked={selected.includes(s)} onChange={() => onToggle(s)} />
              {s}
            </label>
          ))}
        </div>
      )}
    </div>
  );
}

type FormState = {
  name: string;
  company: string;
  country: string;
  city: string;
  email: string;
  phone: string;
  businessType: string;
  yearsInBusiness: string;
  sectors: string[];
  registration: string;
  products: string;
  message: string;
  consent: boolean;
  hp: string;
};

const EMPTY: FormState = {
  name: '',
  company: '',
  country: '',
  city: '',
  email: '',
  phone: '',
  businessType: '',
  yearsInBusiness: '',
  sectors: [],
  registration: '',
  products: '',
  message: '',
  consent: false,
  hp: '',
};

function pageSchema() {
  const url = getCanonicalUrl(PAGE_PATH);
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebPage',
        '@id': `${url}#webpage`,
        url,
        name: TITLE,
        description: DESCRIPTION,
        isPartOf: { '@id': `${SITE_URL}/#website` },
        about: { '@id': `${SITE_URL}/#organization` },
      },
      {
        '@type': 'FAQPage',
        '@id': `${url}#faq`,
        mainEntity: faqs.map((f) => ({
          '@type': 'Question',
          name: f.q,
          acceptedAnswer: { '@type': 'Answer', text: f.a },
        })),
      },
      getBreadcrumbListSchema([
        { label: 'Home', href: '/' },
        { label: 'Distributors', href: PAGE_PATH },
      ]),
    ],
  };
}

export default function DistributorsPage() {
  const [form, setForm] = useState<FormState>(EMPTY);
  const [status, setStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState('');
  // FAQ accordion: the first question starts open, and only one is open at a time.
  const [openFaq, setOpenFaq] = useState<number>(0);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => setForm((f) => ({ ...f, [key]: value }));
  const toggleSector = (s: string) =>
    setForm((f) => ({ ...f, sectors: f.sectors.includes(s) ? f.sectors.filter((x) => x !== s) : [...f.sectors, s] }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.sectors.length === 0) {
      setStatus('error');
      setErrorMsg('Please select at least one sector your business serves.');
      return;
    }
    setStatus('submitting');
    setErrorMsg('');
    try {
      const res = await fetch('/api/distributor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setStatus('success');
        setForm(EMPTY);
      } else {
        setStatus('error');
        setErrorMsg(data?.message || 'We could not submit your application. Please try again or email info@vedvet.com.');
      }
    } catch {
      setStatus('error');
      setErrorMsg('We could not submit your application. Please try again or email info@vedvet.com.');
    }
  };

  return (
    <>
      <Head>
        <title>{TITLE}</title>
        <meta name="description" content={DESCRIPTION} />
        <link rel="canonical" href={getCanonicalUrl(PAGE_PATH)} key="canonical" />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(pageSchema()) }} />
      </Head>
      <SocialMeta title={TITLE} description={DESCRIPTION} url={getCanonicalUrl(PAGE_PATH)} />

      <Header />

      <PageHeader
        title="Become a Distributor"
        eyebrow="Distributor Programme"
        tagline="Partner with VEDVET to bring certified herbal animal health solutions to your market."
        breadcrumbs={[{ label: 'Home', href: '/' }, { label: 'Distributors' }]}
        bgImage="/images/hero.jpg"
      />

      <main>
        {/* Intro + key numbers */}
        <section className={styles.section}>
          <div className="container-wide">
            <div className={styles.introGrid}>
              <div data-aos="fade-right">
                <span className="section-label">Partner With Us</span>
                <h2 className="section-title">Grow your business with herbal and natural feed additives</h2>
                <p className={styles.introText}>
                  VEDVET is expanding its global distribution network and invites established importers and distributors to
                  bring our herbal feed additives for poultry, swine, livestock, aquaculture and pets to their markets. We
                  manufacture to certified standards, you build the market, and our team supports you at every stage of the
                  partnership.
                </p>
                <div className={styles.introActions}>
                  <a href="#apply" className="btn-primary">
                    Apply for Partnership <i className="bi bi-arrow-right" />
                  </a>
                  <Link href="/products" className={styles.btnOutline}>
                    Explore Our Portfolio <i className="bi bi-box-seam" />
                  </Link>
                </div>
              </div>
              <StatsPanel />
            </div>
          </div>
        </section>

        {/* Why partner */}
        <section className={`${styles.sectionAlt} bg-pattern-dots`}>
          <div className="container-wide">
            <div className={styles.center} data-aos="fade-up">
              <span className="section-label">Why VEDVET</span>
              <h2 className="section-title">Why partner with VEDVET</h2>
              <p className="section-subtitle">
                As demand for natural alternatives in animal nutrition continues to grow, VEDVET offers a complete, certified
                herbal portfolio backed by the commercial and technical support you need to succeed.
              </p>
            </div>
            <div className={styles.cardGrid}>
              {reasons.map((r, i) => (
                <div key={r.title} className={styles.card} data-aos="fade-up" data-aos-delay={(i % 3) * 100}>
                  <div className={styles.cardIcon}>
                    <i className={`bi ${r.icon}`} />
                  </div>
                  <h3 className={styles.cardTitle}>{r.title}</h3>
                  <p className={styles.cardText}>
                    {r.text}
                    {r.link && (
                      <>
                        {' '}
                        <Link href={r.link.href}>{r.link.label}</Link>
                      </>
                    )}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Who we look for / what partners receive */}
        <section className={styles.section}>
          <div className="container-wide">
            <div className={styles.fit} data-aos="fade-up">
              <div className={styles.fitLeft}>
                <span className="section-label">Partner Profile</span>
                <h2 className={styles.fitTitle}>Who we are looking for</h2>
                <ul className={styles.list}>
                  {lookingFor.map((item) => (
                    <li key={item}>
                      <i className="bi bi-check-circle-fill" /> {item}
                    </li>
                  ))}
                </ul>
              </div>
              <div className={styles.fitArrow} aria-hidden="true">
                <i className="bi bi-arrow-right" />
              </div>
              <div className={styles.fitRight}>
                <h2 className={styles.fitTitle}>What our partners receive</h2>
                <ul className={styles.receiveList}>
                  {partnersReceive.map((item) => (
                    <li key={item.text}>
                      <span className={styles.receiveIcon}>
                        <i className={`bi ${item.icon}`} />
                      </span>
                      {item.text}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* How the partnership works */}
        <section className="bg-pattern-dots" style={{ backgroundColor: '#f8fafc', padding: '100px 0' }}>
          <div className="container-wide">
            <div className={styles.center} data-aos="fade-up">
              <span className="section-label">Our Process</span>
              <h2 className="section-title">How the partnership works</h2>
              <p className="section-subtitle">A clear, four-step process from first conversation to first delivery.</p>
            </div>
            {/* Outline filter: traces only the outer edge of each digit (no doubled inner lines) */}
            <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true" focusable="false">
              <filter id="process-num-outline">
                <feMorphology in="SourceGraphic" operator="dilate" radius="1" result="outer" />
                <feMorphology in="SourceGraphic" operator="erode" radius="1" result="inner" />
                <feComposite in="outer" in2="inner" operator="out" />
              </filter>
            </svg>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '30px' }}>
              {steps.map((step, index) => (
                <div key={step.num} className="process-card" data-aos="fade-up" data-aos-delay={index * 100}>
                  <div className="process-card-num process-card-num--clean">{step.num}</div>
                  <h3 className="process-card-title">{step.title}</h3>
                  <p className="process-card-desc">{step.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Product range */}
        <section className={`${styles.section} ${styles.sectionNavy}`}>
          <div className="container-wide">
            <div className={styles.center} data-aos="fade-up">
              <span className="section-label">Our Portfolio</span>
              <h2 className="section-title">The portfolio you will distribute</h2>
              <p className="section-subtitle">Herbal and natural feed additives across five key animal health sectors.</p>
            </div>
            <div className={styles.rangeGrid}>
              {range.map((r, i) => (
                <Link key={r.slug} href={`/products/${r.slug}`} className={styles.rangeCard} data-aos="fade-up" data-aos-delay={i * 80}>
                  <img
                    src={r.img}
                    alt={`VEDVET ${r.title.toLowerCase()} feed additives`} title={`VEDVET ${r.title.toLowerCase()} feed additives`}
                    className={styles.rangeImg}
                    width={400}
                    height={300}
                    loading="lazy"
                    decoding="async"
                  />
                  <div className={styles.rangeBody}>
                    <h3 className={styles.rangeTitle}>{r.title}</h3>
                    <div className={styles.rangeMore}>
                      <div className={styles.rangeMoreInner}>
                        <p className={styles.rangeText}>{r.text}</p>
                        <span className={styles.rangeLink}>
                          Explore products <i className="bi bi-arrow-right" />
                        </span>
                      </div>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* Application form */}
        <section id="apply" className={styles.sectionAlt} style={{ scrollMarginTop: '90px' }}>
          <div className="container-wide">
            <div className={styles.applyGrid}>
              <div className={styles.applyIntro} data-aos="fade-right">
                <span className="section-label">Partnership Enquiry</span>
                <h2 className="section-title">Apply to become a distributor</h2>
                <p className="section-subtitle" style={{ margin: 0 }}>
                  Share a few details about your company and the markets you serve. Our export team will review your
                  application and respond with the next steps.
                </p>
                <div className={styles.contactCard}>
                  <h3>Prefer to speak with us first?</h3>
                  <p style={{ margin: '0 0 18px', color: '#555', fontSize: '0.92rem', lineHeight: 1.6 }}>
                    Our export team is available Monday to Friday, 10:00 AM to 5:00 PM (IST).
                  </p>
                  <div className={styles.contactRow}>
                    <i className="bi bi-envelope-fill" />
                    <a href="mailto:info@vedvet.com">info@vedvet.com</a>
                  </div>
                  <div className={styles.contactRow}>
                    <i className="bi bi-telephone-fill" />
                    <a href={`tel:${PHONE_LINK}`}>{PHONE_DISPLAY}</a>
                  </div>
                  <a href={WHATSAPP_LINK} target="_blank" rel="noopener noreferrer" className={styles.whatsappBtn}>
                    <i className="bi bi-whatsapp" /> Chat on WhatsApp
                  </a>
                </div>
              </div>

              <form className={styles.form} onSubmit={handleSubmit} data-aos="fade-left">
                <div className={styles.formGrid}>
                  <div className={styles.field}>
                    <label htmlFor="d-name">Full name *</label>
                    <input id="d-name" type="text" required maxLength={100} placeholder="e.g. John Smith" value={form.name} onChange={(e) => set('name', e.target.value)} />
                  </div>
                  <div className={styles.field}>
                    <label htmlFor="d-company">Company name *</label>
                    <input id="d-company" type="text" required maxLength={150} placeholder="Registered company name" value={form.company} onChange={(e) => set('company', e.target.value)} />
                  </div>
                  <div className={styles.field}>
                    <label htmlFor="d-country">Country *</label>
                    <input id="d-country" type="text" required maxLength={80} placeholder="Country of operation" value={form.country} onChange={(e) => set('country', e.target.value)} />
                  </div>
                  <div className={styles.field}>
                    <label htmlFor="d-city">City</label>
                    <input id="d-city" type="text" maxLength={80} placeholder="Head office city" value={form.city} onChange={(e) => set('city', e.target.value)} />
                  </div>
                  <div className={styles.field}>
                    <label htmlFor="d-email">Business email *</label>
                    <input id="d-email" type="email" required maxLength={150} placeholder="name@company.com" value={form.email} onChange={(e) => set('email', e.target.value)} />
                  </div>
                  <div className={styles.field}>
                    <label htmlFor="d-phone">Phone / WhatsApp *</label>
                    <input id="d-phone" type="tel" required maxLength={40} placeholder="Include country code" value={form.phone} onChange={(e) => set('phone', e.target.value)} />
                  </div>
                  <div className={styles.field}>
                    <label htmlFor="d-type">Type of business *</label>
                    <select id="d-type" required value={form.businessType} data-empty={!form.businessType || undefined} onChange={(e) => set('businessType', e.target.value)}>
                      <option value="">Select business type</option>
                      {BUSINESS_TYPES.map((t) => (
                        <option key={t} value={t}>{t}</option>
                      ))}
                    </select>
                  </div>
                  <div className={styles.field}>
                    <label htmlFor="d-years">Years in business</label>
                    <select id="d-years" value={form.yearsInBusiness} data-empty={!form.yearsInBusiness || undefined} onChange={(e) => set('yearsInBusiness', e.target.value)}>
                      <option value="">Select experience</option>
                      {YEARS.map((t) => (
                        <option key={t} value={t}>{t}</option>
                      ))}
                    </select>
                  </div>
                  <div className={`${styles.field} ${styles.full}`}>
                    <span id="d-sectors-label" className={styles.fieldLabel}>
                      Sectors you serve * <span style={{ fontWeight: 400, color: 'var(--text-muted)' }}>(select all that apply)</span>
                    </span>
                    <SectorDropdown selected={form.sectors} onToggle={toggleSector} labelId="d-sectors-label" />
                  </div>
                  <div className={styles.field}>
                    <label htmlFor="d-reg">Do you manage product registration?</label>
                    <select id="d-reg" value={form.registration} data-empty={!form.registration || undefined} onChange={(e) => set('registration', e.target.value)}>
                      <option value="">Select an option</option>
                      {REGISTRATION.map((t) => (
                        <option key={t} value={t}>{t}</option>
                      ))}
                    </select>
                  </div>
                  <div className={styles.field}>
                    <label htmlFor="d-products">Products of interest</label>
                    <input id="d-products" type="text" maxLength={300} placeholder="e.g. VEDMETH, VEDTOX, V-CHOLINE" value={form.products} onChange={(e) => set('products', e.target.value)} />
                  </div>
                  <div className={`${styles.field} ${styles.full}`}>
                    <label htmlFor="d-message">About your business and market</label>
                    <textarea id="d-message" rows={5} maxLength={5000} placeholder="Briefly describe your current product lines, key customers, sales and technical team, warehousing and the markets you cover." value={form.message} onChange={(e) => set('message', e.target.value)} />
                  </div>
                  <div className={styles.hp} aria-hidden="true">
                    <label htmlFor="d-website">Website</label>
                    <input id="d-website" type="text" tabIndex={-1} autoComplete="off" value={form.hp} onChange={(e) => set('hp', e.target.value)} />
                  </div>
                  <label className={`${styles.consent} ${styles.full}`}>
                    <input type="checkbox" required checked={form.consent} onChange={(e) => set('consent', e.target.checked)} />
                    I consent to VEDVET storing and using the information provided to process my application and contact me regarding a distribution partnership.
                  </label>
                  <div className={styles.full}>
                    <button type="submit" className={`btn-primary ${styles.submit}`} disabled={status === 'submitting'} style={{ opacity: status === 'submitting' ? 0.7 : 1 }}>
                      {status === 'submitting' ? 'Submitting...' : 'Submit Application'} <i className="bi bi-send" />
                    </button>
                    {status === 'success' && (
                      <div className={styles.success} role="status">
                        Thank you for your interest in partnering with VEDVET. Your application has been received and our export team will be in touch shortly.
                      </div>
                    )}
                    {status === 'error' && (
                      <div className={styles.error} role="alert">
                        {errorMsg}
                      </div>
                    )}
                  </div>
                </div>
              </form>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section className={styles.section}>
          <div className="container-wide">
            <div className={styles.center} data-aos="fade-up">
              <span className="section-label">FAQ</span>
              <h2 className="section-title">Distributor FAQs</h2>
            </div>
            <div className={styles.faqList}>
              {faqs.map((f, i) => (
                <details key={f.q} className={styles.faq} open={openFaq === i}>
                  <summary
                    onClick={(e) => {
                      e.preventDefault();
                      setOpenFaq((cur) => (cur === i ? -1 : i));
                    }}
                  >
                    {f.q} <i className="bi bi-plus-lg" />
                  </summary>
                  <p>{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <CtaSection
          title={'Ready to Bring VEDVET\nto Your Market?'}
          subtitle="Ingredients by Nature, Formulations by Vedvet. Join our growing distribution network across 18+ countries. Apply today and our export team will be in touch."
          primaryLabel="Apply Now"
          primaryHref="#apply"
        />
      </main>

      <Footer />
    </>
  );
}

export const getStaticProps: GetStaticProps = async () => {
  return {
    props: { ...seoOverrideProps(PAGE_PATH) },
  };
};
