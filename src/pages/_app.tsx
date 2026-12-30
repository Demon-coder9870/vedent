import { useEffect } from 'react';
import Head from 'next/head';
import Script from 'next/script';
import type { AppProps } from 'next/app';
import localFont from 'next/font/local';
import ErrorBoundary from '@/components/common/ErrorBoundary';
import FloatingContact from '@/components/common/FloatingContact';
import { DEFAULT_META_KEYWORDS } from '@/lib/meta-tags/constants';
import '@/styles/globals.css';
import '@/styles/process-card.css';
import '@/styles/certifications.css';
import '@/styles/accreditations.css';
import '@/styles/products.css';
import '@/styles/ProductDetail.css';
import '@/styles/highlights.css';
import '@/styles/counter.css';
import '@/styles/bootstrap-icons-custom.css';
import 'aos/dist/aos.css';

// Font files live in the repo so the build never depends on Google Fonts being reachable.
const jost = localFont({
  src: '../fonts/jost-latin.woff2',
  weight: '400 700',
  display: 'swap',
  variable: '--font-jost',
});

const playfair = localFont({
  src: '../fonts/playfair-display-latin.woff2',
  weight: '400 800',
  display: 'swap',
  variable: '--font-playfair',
  adjustFontFallback: 'Times New Roman',
});

// Google Analytics 4. Page views on in-site navigation are recorded by GA4's enhanced measurement
// ("page changes based on browser history events", on by default in the GA4 data stream).
const GA_MEASUREMENT_ID = 'G-591F1CDRKS';

/**
 * Custom meta title / description set in the admin panel (/admin/seo), passed by each page's
 * getStaticProps as `seoOverride`. Rendered after the page, so it replaces the page's default tags.
 * Renders nothing when no custom value is set, so pages keep their own title/description.
 * (Meta keywords are rendered once in MyApp below: custom keywords, or the site-wide default.)
 */
function SeoOverrideHead({ seo }: { seo?: { title?: string; description?: string } | null }) {
  if (!seo || (!seo.title && !seo.description)) return null;
  return (
    <Head>
      {seo.title && <title>{seo.title}</title>}
      {seo.title && <meta property="og:title" content={seo.title} key="og:title" />}
      {seo.title && <meta name="twitter:title" content={seo.title} key="twitter:title" />}
      {seo.description && <meta name="description" content={seo.description} />}
      {seo.description && <meta property="og:description" content={seo.description} key="og:description" />}
      {seo.description && <meta name="twitter:description" content={seo.description} key="twitter:description" />}
    </Head>
  );
}

function MyApp({ Component, pageProps, router }: AppProps) {
  // Admin panel visits are not tracked, so they don't count as website visitors.
  const trackAnalytics = !router.pathname.startsWith('/admin');

  // Scroll animations. Every [data-aos] element starts hidden (opacity: 0) until AOS marks it,
  // so AOS must start right away, rescan after client-side navigation, and — if it can't load —
  // a fallback class reveals everything so sections never stay invisible.
  useEffect(() => {
    let cancelled = false;
    let aos: { refreshHard: () => void } | null = null;
    const reveal = () => document.documentElement.classList.add('aos-fallback');

    // Safety net: if AOS isn't running within 2.5s (slow network, failed chunk), show all content.
    const fallbackTimer = window.setTimeout(() => {
      if (!aos) reveal();
    }, 2500);

    import('aos')
      .then(({ default: AOS }) => {
        if (cancelled) return;
        AOS.init({
          duration: 800,
          once: true,
          easing: 'ease-out-cubic',
          offset: 50,
        });
        aos = AOS;
        window.clearTimeout(fallbackTimer);
      })
      .catch(reveal);

    // New page via link: pick up its [data-aos] elements (they were not in the DOM at init).
    const onRouteDone = () => {
      if (aos) window.requestAnimationFrame(() => aos?.refreshHard());
    };
    router.events.on('routeChangeComplete', onRouteDone);

    return () => {
      cancelled = true;
      window.clearTimeout(fallbackTimer);
      router.events.off('routeChangeComplete', onRouteDone);
    };
  }, [router.events]);

  return (
    <div className={`${jost.variable} ${playfair.variable}`}>
      {/* globals.css builds --font-text / --font-heading on :root from these variables,
          so they must also be defined on :root (not only on this wrapper) for the fonts to apply. */}
      <style jsx global>{`
        :root {
          --font-jost: ${jost.style.fontFamily};
          --font-playfair: ${playfair.style.fontFamily};
        }
        /* AOS could not start: show every animated element instead of leaving it hidden */
        html.aos-fallback [data-aos] {
          opacity: 1 !important;
          transform: none !important;
        }
      `}</style>
      <Head>
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <meta name="keywords" content={pageProps?.seoOverride?.keywords || DEFAULT_META_KEYWORDS} />
      </Head>
      <ErrorBoundary>
        <Component {...pageProps} />
      </ErrorBoundary>
      <FloatingContact />
      <SeoOverrideHead seo={pageProps?.seoOverride} />
      {trackAnalytics && (
        <>
          <Script src={`https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`} strategy="afterInteractive" />
          <Script id="ga4-init" strategy="afterInteractive">
            {`window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());
gtag('config', '${GA_MEASUREMENT_ID}');`}
          </Script>
        </>
      )}
    </div>
  );
}

export default MyApp;
