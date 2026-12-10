// Every public page of the website whose meta title / description can be edited in /admin/seo.
// Built from the same data as the site, so new products appear here automatically.
import rawProducts from '@/data/products.json';
import { formatCategoryLabel, getProductAllCategories } from '@/data/categoryHelpers';

export interface SeoPage {
  path: string;
  label: string;
  group: string;
}

const CATEGORY_SLUGS = ['poultry', 'swine', 'livestock', 'aqua', 'pets'];

const MAIN_PAGES: SeoPage[] = [
  { path: '/', label: 'Home', group: 'Main pages' },
  { path: '/about/who-we-are', label: 'Who We Are', group: 'Main pages' },
  { path: '/about/what-we-do', label: 'What We Do', group: 'Main pages' },
  { path: '/products', label: 'All Products', group: 'Main pages' },
  { path: '/highlights', label: 'Highlights', group: 'Main pages' },
  { path: '/accreditations', label: 'Accreditations', group: 'Main pages' },
  { path: '/contact', label: 'Contact', group: 'Main pages' },
  { path: '/blog', label: 'Blog', group: 'Main pages' },
  { path: '/distributors', label: 'Distributors', group: 'Main pages' },
];

export function listSeoPages(): SeoPage[] {
  const pages: SeoPage[] = [...MAIN_PAGES];
  CATEGORY_SLUGS.forEach((cat) =>
    pages.push({ path: `/products/${cat}`, label: `${formatCategoryLabel(cat)} Products`, group: 'Category pages' })
  );
  CATEGORY_SLUGS.forEach((cat) => {
    (rawProducts as { name: string; slug: string; category: string }[]).forEach((p) => {
      if (!getProductAllCategories(p.category).includes(cat)) return;
      pages.push({
        path: `/products/${cat}/${p.slug.toLowerCase()}`,
        label: p.name,
        group: `${formatCategoryLabel(cat)} products`,
      });
    });
  });
  return pages;
}

export function isSeoPage(pagePath: string): boolean {
  return listSeoPages().some((p) => p.path === pagePath);
}
