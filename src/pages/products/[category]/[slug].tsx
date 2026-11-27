import React from 'react';
import { GetStaticProps, GetStaticPaths } from 'next';
import { useRouter } from 'next/router';
import ProductDetail from '@/components/products/ProductDetail';
import {
  Product,
  getAllProductPaths,
  getProductBySlug,
  getRelatedProducts,
  legacySlugMap,
} from '@/lib/products';
import { getProductAllCategories, getProductPrimaryCategory } from '@/data/categoryHelpers';
import { applyCategoryContent } from '@/lib/categoryContent';

interface ProductDetailProps {
  product: Product;
  relatedProducts: Product[];
  category: string;
  canonicalCategory: string;
}

export default function CategoryProductDetailPage({
  product,
  relatedProducts,
  category,
  canonicalCategory,
}: ProductDetailProps) {
  const router = useRouter();

  if (router.isFallback) {
    return (
      <div style={{ minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        Loading...
      </div>
    );
  }

  if (!product) {
    return (
      <div style={{ minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        Product not found
      </div>
    );
  }

  return (
    <ProductDetail
      product={product}
      relatedProducts={relatedProducts}
      currentCategory={category}
      canonicalCategory={canonicalCategory}
    />
  );
}

export const getStaticPaths: GetStaticPaths = async () => {
  const paths = getAllProductPaths();

  return {
    paths,
    fallback: 'blocking',
  };
};

export const getStaticProps: GetStaticProps<ProductDetailProps> = async ({ params }) => {
  const rawCat = typeof params?.category === 'string' ? params.category : '';
  const categoryParam = rawCat.toLowerCase();
  const rawSlug = typeof params?.slug === 'string' ? params.slug : '';
  const slugLower = rawSlug.toLowerCase();
  const canonicalSlug = legacySlugMap[slugLower] || slugLower;

  // Find product by canonical slug
  const product = getProductBySlug(canonicalSlug);

  if (!product) {
    return {
      notFound: true,
    };
  }

  // Validate that the product belongs to this category
  const validCategories = getProductAllCategories(product.category);
  if (!validCategories.includes(categoryParam)) {
    return {
      notFound: true,
    };
  }

  // If the requested URL has uppercase, legacy numbers, or doesn't match clean slug, 301 redirect
  if (rawSlug !== product.slug || rawCat !== categoryParam) {
    return {
      redirect: {
        destination: `/products/${categoryParam}/${product.slug}`,
        permanent: true,
      },
    };
  }

  const relatedProducts = getRelatedProducts(product.slug, product.category, 4);

  // Poultry / Swine / Livestock pages show the content written for that category.
  // A page with its own content is its own canonical; otherwise it points to the primary category page.
  const { product: categoryProduct, hasCategoryContent } = applyCategoryContent(product, categoryParam);

  return {
    props: {
      product: categoryProduct,
      relatedProducts,
      category: categoryParam,
      canonicalCategory: hasCategoryContent ? categoryParam : getProductPrimaryCategory(product.category),
    },
  };
};
