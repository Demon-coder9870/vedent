// Category-specific product content (Poultry / Swine / Livestock).
// Source: the client's per-category product PDFs, stored in src/data/categoryContent.json
// as { [productSlug]: { [category]: content } }. Each entry comes from exactly one PDF
// (one product x one category), so content is never shared between categories.
// Aqua and Pets are intentionally not covered.
import categoryContent from '@/data/categoryContent.json';
import type { Product } from '@/types/product';

const SUPPORTED_CATEGORIES = ['poultry', 'swine', 'livestock'];

type ContentEntry = {
  tagline: string;
  shortDescription: string;
  fullDescription: string;
  benefits: { title: string; text: string }[];
  indications: string[];
  dosage: { methods: { name: string; dosages: { target: string; amount: string }[] }[]; note?: string };
  presentation: string;
  metaTitle?: string;
  metaDescription?: string;
};

const CONTENT = categoryContent as unknown as Record<string, Record<string, ContentEntry>>;

export function getCategoryContent(slug: string, category: string): ContentEntry | null {
  const cat = category.toLowerCase();
  if (!SUPPORTED_CATEGORIES.includes(cat)) return null;
  return CONTENT[slug]?.[cat] || null;
}

/**
 * Returns the product with its text replaced by the content written for this category.
 * Images, composition, featured badge and all other fields stay exactly as they are.
 */
export function applyCategoryContent(product: Product, category: string): { product: Product; hasCategoryContent: boolean } {
  const entry = getCategoryContent(product.slug, category);
  if (!entry) return { product, hasCategoryContent: false };
  const merged = {
    ...product,
    tagline: entry.tagline,
    shortDescription: entry.shortDescription,
    fullDescription: entry.fullDescription,
    benefits: entry.benefits,
    indications: entry.indications,
    dosage: entry.dosage,
    presentation: entry.presentation,
    ...(entry.metaTitle ? { metaTitle: entry.metaTitle } : {}),
    ...(entry.metaDescription ? { metaDescription: entry.metaDescription } : {}),
  } as unknown as Product;
  return { product: merged, hasCategoryContent: true };
}
