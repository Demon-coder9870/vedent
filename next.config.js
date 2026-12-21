/** @type {import('next').NextConfig} */
const products = require('./src/data/products.json');

function getPrimaryCategory(cat) {
  const l = (cat || '').toLowerCase();
  if (l.includes('aqua')) return 'aqua';
  if (l.includes('pet')) return 'pets';
  if (l.includes('poultry')) return 'poultry';
  if (l.includes('livestock')) return 'livestock';
  if (l.includes('swine')) return 'swine';
  return 'poultry';
}

const slugAliases = {
  'clean-care-shampoo-and-powder': 'clean-and-care',
  'ved-selvit-e': 'vedselvit-e',
  'ved-meth': 'vedmeth',
  'vedcal-b12': 'vedcal-b-twelve',
  'vedresp-2': 'vedresp',
  'vedworm-2': 'vedworm',
  'vedprovib': 'vedprovib-aq',
  'vita-mv-ved': 'ved-mv',
  'oxy-ved': 'oxyved-aq',
  'v-choline-90': 'v-choline',
  'o2ved-aq': 'o-two-ved-aq',
  'ved-crd': 'ved-crd-herb',
  'vedcrd': 'ved-crd-herb',
  'ved-crd-powder': 'ved-crd-herb',
  'vedliv': 'vedliv-herb',
  'vedkidney': 'ved-kidney-power',
};

const categoryMap = {
  poultry: '/products/poultry',
  swine: '/products/swine',
  livestock: '/products/livestock',
  aqua: '/products/aqua',
  pets: '/products/pets',
};

const nextConfig = {
  reactStrictMode: true,
  swcMinify: true,
  images: {
    formats: ['image/avif', 'image/webp'],
  },
  async headers() {
    return [
      {
        source: '/images/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=2592000, stale-while-revalidate=86400',
          },
        ],
      },
      {
        source: '/(.*)',
        headers: [
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'X-Frame-Options',
            value: 'SAMEORIGIN',
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=()',
          },
        ],
      },
    ];
  },
  // Blog posts are added from the admin panel, so these two files are generated on request.
  async rewrites() {
    return {
      beforeFiles: [
        { source: '/sitemap.xml', destination: '/api/seo/sitemap' },
        { source: '/llms.txt', destination: '/api/seo/llms' },
      ],
    };
  },
  async redirects() {
    const redirectsList = [
      // 0. Canonical host redirect: vedvet.com -> www.vedvet.com
      {
        source: '/:path*',
        has: [{ type: 'host', value: 'vedvet.com' }],
        destination: 'https://www.vedvet.com/:path*',
        permanent: true,
      },
      // 0.1 Query param category redirects: /products?category=Livestock -> /products/livestock
      {
        source: '/products',
        has: [{ type: 'query', key: 'category', value: 'livestock' }],
        destination: '/products/livestock',
        permanent: true,
      },
      {
        source: '/products',
        has: [{ type: 'query', key: 'category', value: 'Livestock' }],
        destination: '/products/livestock',
        permanent: true,
      },
      {
        source: '/products',
        has: [{ type: 'query', key: 'category', value: 'poultry' }],
        destination: '/products/poultry',
        permanent: true,
      },
      {
        source: '/products',
        has: [{ type: 'query', key: 'category', value: 'Poultry' }],
        destination: '/products/poultry',
        permanent: true,
      },
      {
        source: '/products',
        has: [{ type: 'query', key: 'category', value: 'swine' }],
        destination: '/products/swine',
        permanent: true,
      },
      {
        source: '/products',
        has: [{ type: 'query', key: 'category', value: 'Swine' }],
        destination: '/products/swine',
        permanent: true,
      },
      {
        source: '/products',
        has: [{ type: 'query', key: 'category', value: 'aqua' }],
        destination: '/products/aqua',
        permanent: true,
      },
      {
        source: '/products',
        has: [{ type: 'query', key: 'category', value: 'Aqua' }],
        destination: '/products/aqua',
        permanent: true,
      },
      {
        source: '/products',
        has: [{ type: 'query', key: 'category', value: 'pets' }],
        destination: '/products/pets',
        permanent: true,
      },
      {
        source: '/products',
        has: [{ type: 'query', key: 'category', value: 'Pets' }],
        destination: '/products/pets',
        permanent: true,
      },
      {
        source: '/products',
        has: [{ type: 'query', key: 'category', value: 'all' }],
        destination: '/products',
        permanent: true,
      },
      {
        source: '/products',
        has: [{ type: 'query', key: 'category', value: 'All' }],
        destination: '/products',
        permanent: true,
      },
      // 0.2 Product removed from a category: send its old category page to the poultry page
      {
        source: '/products/swine/vedblotnil',
        destination: '/products/poultry/vedblotnil',
        permanent: true,
      },
      {
        source: '/products/livestock/vedph',
        destination: '/products/poultry/vedph',
        permanent: true,
      },
      // 1. Static legacy page redirects
      {
        source: '/company-accreditions',
        destination: '/accreditations',
        permanent: true,
      },
      {
        source: '/company-accreditions/:path*',
        destination: '/accreditations',
        permanent: true,
      },
      {
        source: '/contacts',
        destination: '/contact',
        permanent: true,
      },
      {
        source: '/contacts/:path*',
        destination: '/contact',
        permanent: true,
      },
      {
        source: '/shop',
        destination: '/products',
        permanent: true,
      },
      {
        source: '/shop/:path*',
        destination: '/products',
        permanent: true,
      },
      // Old WordPress/hosting URLs (/wp-admin, /wp-content, /wp-includes, /wp-json,
      // /cgi-sys, /donation-failed) are intentionally NOT redirected: they return 404
      // so Google drops them instead of flagging a redirect to the homepage as Soft 404.
    ];

    // Build product lookup map
    const productBySlug = new Map();
    for (const p of products) {
      productBySlug.set(p.slug.toLowerCase(), p);
    }

    // 2. Specific alias redirects (/product/:alias, /products/:alias, /product-tag/:alias)
    for (const [alias, targetSlug] of Object.entries(slugAliases)) {
      const p = productBySlug.get(targetSlug.toLowerCase());
      const cat = p ? getPrimaryCategory(p.category) : 'poultry';
      const targetUrl = `/products/${cat}/${targetSlug}`;

      redirectsList.push({
        source: `/product/${alias}`,
        destination: targetUrl,
        permanent: true,
      });
      redirectsList.push({
        source: `/products/${alias}`,
        destination: targetUrl,
        permanent: true,
      });
      redirectsList.push({
        source: `/product-tag/${alias}`,
        destination: targetUrl,
        permanent: true,
      });
    }

    // 3. All standard products (/product/:slug, /products/:slug, /product-tag/:slug)
    for (const p of products) {
      const cat = getPrimaryCategory(p.category);
      const targetUrl = `/products/${cat}/${p.slug}`;

      redirectsList.push({
        source: `/product/${p.slug}`,
        destination: targetUrl,
        permanent: true,
      });
      redirectsList.push({
        source: `/products/${p.slug}`,
        destination: targetUrl,
        permanent: true,
      });
      redirectsList.push({
        source: `/product-tag/${p.slug}`,
        destination: targetUrl,
        permanent: true,
      });
    }

    // 4. Known category redirects (/product-category/:cat, /product-tag/:cat)
    for (const [catSlug, targetUrl] of Object.entries(categoryMap)) {
      redirectsList.push({
        source: `/product-category/${catSlug}`,
        destination: targetUrl,
        permanent: true,
      });
      redirectsList.push({
        source: `/product-tag/${catSlug}`,
        destination: targetUrl,
        permanent: true,
      });
    }

    // 5. Fallback catch-all redirects for discontinued/unmatched products, tags, and categories
    redirectsList.push({
      source: '/product-category/:slug*',
      destination: '/products',
      permanent: true,
    });
    redirectsList.push({
      source: '/product-tag/:slug*',
      destination: '/products',
      permanent: true,
    });
    redirectsList.push({
      source: '/product/:slug*',
      destination: '/products',
      permanent: true,
    });

    return redirectsList;
  },
};

module.exports = nextConfig;
