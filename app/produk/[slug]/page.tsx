import { ProductDetail } from "@/components/products/product-detail";
import {
  getActiveProducts,
  getProductBySlug,
  getRelatedProducts,
} from "@/lib/products";
import { isWorksheetCategory } from "@/lib/product-categories";
import { createPageMetadata, truncateSeoTitle } from "@/lib/seo";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

export const revalidate = 3600;

export async function generateStaticParams() {
  const products = await getActiveProducts();
  return products.map((product) => ({ slug: product.slug || product.id }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);

  if (!product) {
    // Panggil di sini juga supaya status HTTP tetap 404, bukan hanya UI-nya.
    notFound();
  }

  const path = `/produk/${product.slug || product.id}`;
  const isWorksheet = isWorksheetCategory(product.category?.slug);
  const fallbackDescription = isWorksheet
    ? "Lembar kerja anak siap cetak."
    : "Template digital siap pakai untuk kebutuhan lamaran kerja.";

  // Gambar OG dibuat oleh `opengraph-image.tsx` di folder ini supaya semua
  // pratinjau tautan produk memakai template neo-brutalis yang sama. Jangan
  // menimpa `images` di sini, karena metadata akan mengalahkan file convention.
  return createPageMetadata({
    title: truncateSeoTitle(product.title, 60),
    description: `${
      product.short_desc || product.long_desc || fallbackDescription
    } Unduh dan pakai sesuai kebutuhanmu.`,
    path,
    ogImage: `${path}/opengraph-image`,
    keywords: [
      truncateSeoTitle(product.title, 60),
      product.category?.name?.trim() || "template cv",
      isWorksheet ? "lembar kerja anak" : "template cv",
      isWorksheet ? "worksheet anak" : "template surat lamaran",
    ],
  });
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);

  if (!product) notFound();

  const related = await getRelatedProducts(product.id, product.category_id);

  return <ProductDetail product={product} related={related} />;
}
