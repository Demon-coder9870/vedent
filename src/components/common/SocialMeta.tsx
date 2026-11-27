import Head from 'next/head';
import { SITE_URL } from '@/data/seoConfig';

// Default share image (existing homepage hero image, 1920x1202)
const DEFAULT_IMAGE = '/images/slider/1.jpg';

interface SocialMetaProps {
  title: string;
  description: string;
  url: string;
  image?: string;
  imageAlt?: string;
  type?: 'website' | 'product' | 'article';
}

function toAbsoluteUrl(src: string): string {
  if (/^https?:\/\//i.test(src)) return src;
  return `${SITE_URL}${encodeURI(src.startsWith('/') ? src : `/${src}`)}`;
}

/**
 * Open Graph + Twitter Card tags for link previews (WhatsApp, LinkedIn,
 * Facebook, X). Head-only: renders nothing visible on the page.
 */
export default function SocialMeta({
  title,
  description,
  url,
  image = DEFAULT_IMAGE,
  imageAlt,
  type = 'website',
}: SocialMetaProps) {
  const imageUrl = toAbsoluteUrl(image);
  const alt = imageAlt || title;

  return (
    <Head>
      <meta property="og:site_name" content="VEDVET" key="og:site_name" />
      <meta property="og:locale" content="en_US" key="og:locale" />
      <meta property="og:type" content={type} key="og:type" />
      <meta property="og:title" content={title} key="og:title" />
      <meta property="og:description" content={description} key="og:description" />
      <meta property="og:url" content={url} key="og:url" />
      <meta property="og:image" content={imageUrl} key="og:image" />
      <meta property="og:image:alt" content={alt} key="og:image:alt" />
      <meta name="twitter:card" content="summary_large_image" key="twitter:card" />
      <meta name="twitter:title" content={title} key="twitter:title" />
      <meta name="twitter:description" content={description} key="twitter:description" />
      <meta name="twitter:image" content={imageUrl} key="twitter:image" />
      <meta name="twitter:image:alt" content={alt} key="twitter:image:alt" />
    </Head>
  );
}
