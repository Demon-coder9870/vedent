import { useEffect } from 'react';
import Head from 'next/head';
import Script from 'next/script';
import type { AppProps } from 'next/app';
import { Jost, Playfair_Display } from 'next/font/google';
import ErrorBoundary from '@/components/common/ErrorBoundary';
import { DEFAULT_META_KEYWORDS } from '@/lib/meta-tags/constants';
import '@/styles/globals.css';
import '@/styles/contact-info.css';
import '@/styles/process-card.css';
import '@/styles/certifications.css';
import '@/styles/accreditations.css';
import '@/styles/products.css';
import '@/styles/ProductDetail.css';
import '@/styles/highlights.css';
import '@/styles/counter.css';
import '@/styles/bootstrap-icons-custom.css';
import 'aos/dist/aos.css';

const jost = Jost({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  display: 'swap',
  variable: '--font-jost',
});

const playfair = Playfair_Display({
  subsets: ['latin'],
  weight: ['400', '600', '700', '800'],
  display: 'swap',
  variable: '--font-playfair',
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

  useEffect(() => {
    const initAos = async () => {
      try {
        const AOS = (await import('aos')).default;
        AOS.init({
          duration: 800,
          once: true,
          easing: 'ease-out-cubic',
          offset: 50,
        });
      } catch (e) {
        // Fallback gracefully if AOS fails to load
      }
    };

    if (typeof window !== 'undefined') {
      if ('requestIdleCallback' in window) {
        window.requestIdleCallback(initAos, { timeout: 1500 });
      } else {
        setTimeout(initAos, 300);
      }
    }
  }, []);

  return (
    <div className={`${jost.variable} ${playfair.variable}`}>
      {/* globals.css builds --font-text / --font-heading on :root from these variables,
          so they must also be defined on :root (not only on this wrapper) for the fonts to apply. */}
      <style jsx global>{`
        :root {
          --font-jost: ${jost.style.fontFamily};
          --font-playfair: ${playfair.style.fontFamily};
        }
      `}</style>
      <Head>
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <meta name="keywords" content={pageProps?.seoOverride?.keywords || DEFAULT_META_KEYWORDS} />
      </Head>
      <ErrorBoundary>
        <Component {...pageProps} />
      </ErrorBoundary>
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
