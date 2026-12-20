import { unstable_cache } from "next/cache";
import type { Product } from "@/types/global";
import { sql } from "@/lib/utils";

/** Tag revalidasi katalog produk; dipakai server action setelah admin menyimpan. */
export const PRODUCTS_TAG = "products";

type ProductRow = Omit<Product, "features" | "price"> & {
  price: number | string;
  features: unknown;
};

/** `features` disimpan sebagai jsonb; pastikan selalu berupa array string. */
function normalizeFeatures(raw: unknown): string[] {
  if (Array.isArray(raw)) {
    return raw.filter((item): item is string => typeof item === "string");
  }

  if (typeof raw === "string") {
    try {
      const parsed: unknown = JSON.parse(raw || "[]");
      return Array.isArray(parsed)
        ? parsed.filter((item): item is string => typeof item === "string")
        : [];
    } catch {
      return [];
    }
  }

  return [];
}

function normalizeProduct(row: ProductRow): Product {
  return {
    ...row,
    price: Number(row.price),
    features: normalizeFeatures(row.features),
  };
}

/** Baca katalog produk aktif langsung dari database (tanpa cache). */
async function readActiveProducts(): Promise<Product[]> {
  try {
    const rows = (await sql`
      SELECT
        p.*,
        CASE
          WHEN c.id IS NOT NULL THEN to_jsonb(c.*)
          ELSE null
        END as category
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      WHERE p.is_active = true
      ORDER BY p.created_at DESC
    `) as ProductRow[];

    return rows.map(normalizeProduct);
  } catch (error) {
    console.error("[Products] gagal membaca katalog produk:", error);
    return [];
  }
}

/** Katalog aktif untuk halaman publik, di-cache agar tidak query tiap request. */
const loadActiveProducts = unstable_cache(
  readActiveProducts,
  ["active-products"],
  { tags: [PRODUCTS_TAG], revalidate: 3600 },
);

export function getActiveProducts(): Promise<Product[]> {
  return loadActiveProducts();
}

export type ProductCategoryLink = {
  name: string;
  slug: string;
};

/** Kategori unik dari daftar produk aktif, dipakai untuk tautan footer. */
export function collectProductCategories(
  products: Pick<Product, "category">[],
): ProductCategoryLink[] {
  const categories = new Map<string, ProductCategoryLink>();

  for (const product of products) {
    const category = product.category;
    if (!category?.slug || categories.has(category.slug)) continue;

    categories.set(category.slug, {
      name: category.name.trim(),
      slug: category.slug,
    });
  }

  return Array.from(categories.values());
}

export async function getActiveProductCategories(): Promise<ProductCategoryLink[]> {
  return collectProductCategories(await getActiveProducts());
}

/**
 * Detail satu produk aktif berdasarkan slug publik.
 * `id` tetap diterima sebagai cadangan untuk produk lama yang belum punya slug.
 *
 * Diturunkan dari katalog aktif yang di-cache supaya halaman detail dan OG
 * tidak perlu query database terpisah.
 */
export async function getProductBySlug(slug: string): Promise<Product | null> {
  if (!slug) return null;

  try {
    const products = await getActiveProducts();
    return products.find((product) => product.slug === slug || product.id === slug) ?? null;
  } catch (error) {
    console.error("[Products] gagal membaca detail produk:", error);
    return null;
  }
}

/** Produk aktif lain di kategori yang sama untuk bagian "Produk terkait". */
export async function getRelatedProducts(
  productId: string,
  categoryId: string | null | undefined,
  limit = 3,
): Promise<Product[]> {
  if (!categoryId) return [];

  try {
    const products = await getActiveProducts();
    return products
      .filter((product) => product.category_id === categoryId && product.id !== productId)
      .slice(0, limit);
  } catch (error) {
    console.error("[Products] gagal membaca produk terkait:", error);
    return [];
  }
}

/** Apakah user sudah pernah membeli produk ini dengan status sukses. */
export async function userOwnsProduct(
  userId: string,
  productId: string,
): Promise<boolean> {
  if (!userId || !productId) return false;

  try {
    const rows = await sql`
      SELECT 1
      FROM orders
      WHERE user_id = ${userId}
        AND product_id = ${productId}
        AND status = 'success'
      LIMIT 1
    `;

    return rows.length > 0;
  } catch (error) {
    console.error("[Products] gagal memeriksa kepemilikan produk:", error);
    return false;
  }
}
