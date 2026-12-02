// Shared by the admin page (browser) and the SEO store (server).
export const SEO_TITLE_MAX = 200;
export const SEO_DESCRIPTION_MAX = 320;
export const SEO_KEYWORDS_MAX = 500;

// Site-wide meta keywords (used on every page that has no custom keywords).
export const DEFAULT_META_KEYWORDS =
  'Veterinary Healthcare, Animal Nutrition, Poultry Feed Supplements, Swine Feed Additives, Feed Additives Exporter Germany, Poultry Supplements Dubai UAE, Swine Additives Bangkok Thailand, Animal Health Turkey, Veterinary Feed Egypt Jordan Taiwan Iran Asia';

export interface SeoOverride {
  title: string;
  description: string;
  keywords: string;
}
