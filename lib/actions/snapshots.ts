"use server";

import { ROUTES } from "@/lib/constants";
import { PRODUCTS_TAG } from "@/lib/products";
import { ensureUniqueProductSlug } from "@/lib/product-slug";
import { sql } from "@/lib/utils";
import { ProductSnapshot } from "@/types/global";
import { auth, currentUser } from "@clerk/nextjs/server";
import { randomUUID } from "crypto";
import { revalidatePath, revalidateTag } from "next/cache";

const allowedRoles = ["admin", "superadmin"];

// #region 1. Get All Snapshots
export async function getSnapshots(): Promise<ProductSnapshot[]> {
  try {
    const data = await sql`
      SELECT
        id,
        original_product_id,
        title,
        slug,
        short_desc,
        long_desc,
        price,
        category_id,
        features,
        image_url,
        file_url,
        file_format,
        file_size,
        created_at,
        deleted_at
      FROM product_snapshots
      ORDER BY deleted_at DESC
    `;
    return data as ProductSnapshot[];
  } catch (error) {
    console.error("Gagal mengambil data snapshot:", error);
    return [];
  }
}
// #endregion

// #region 2. Restore Product Dari Snapshot
/**
 * Pulihkan produk dari arsip.
 *
 * File tidak disalin ulang: snapshot menyimpan URL yang sama dengan produk
 * asli, jadi produk yang dipulihkan langsung memakai file tersebut. Slug
 * dipertahankan agar alamat publik tidak berubah.
 */
export async function restoreSnapshotAction(snapshotId: string) {
  await auth.protect();
  const user = await currentUser();
  if (!user || !allowedRoles.includes(user.publicMetadata.role as string)) {
    return { success: false, message: "Anda tidak punya akses untuk tindakan ini." };
  }

  try {
    const snapshotRows = (await sql`
      SELECT * FROM product_snapshots WHERE id = ${snapshotId}
    `) as Array<ProductSnapshot & { slug?: string | null; file_format?: string | null; file_size?: string | null }>;

    if (snapshotRows.length === 0) {
      return { success: false, message: "Data arsip tidak ditemukan." };
    }

    const snap = snapshotRows[0];
    const slug = await ensureUniqueProductSlug(snap.slug || snap.title);
    const newProductId = `prod_${randomUUID().substring(0, 8)}`;
    const featuresJson = Array.isArray(snap.features)
      ? JSON.stringify(snap.features)
      : (snap.features || "[]");

    // Produk dipulihkan sebagai draf (is_active = false) dan memakai URL file
    // yang sama dengan snapshot.
    await sql`
      INSERT INTO products (
        id, title, slug, price, is_active, category_id,
        short_desc, long_desc, features, image_url, file_url,
        file_format, file_size
      ) VALUES (
        ${newProductId}, ${snap.title}, ${slug}, ${snap.price}, false,
        ${snap.category_id}, ${snap.short_desc}, ${snap.long_desc},
        ${featuresJson}::jsonb, ${snap.image_url}, ${snap.file_url},
        ${snap.file_format ?? null}, ${snap.file_size ?? null}
      )
    `;

    // Kembalikan semua order yang sebelumnya menunjuk ke snapshot ini.
    await sql`
      UPDATE orders
      SET product_id = ${newProductId}, product_snapshot_id = NULL
      WHERE product_snapshot_id = ${snapshotId}
    `;

    await sql`DELETE FROM product_snapshots WHERE id = ${snapshotId}`;

    revalidateTag(PRODUCTS_TAG, { expire: 0 });
    revalidatePath(ROUTES.PRODUCTS);
    revalidatePath(ROUTES.DASHBOARD.HOME);
    revalidatePath(ROUTES.DASHBOARD.ORDER_PRODUCTS);
    revalidatePath(ROUTES.DASHBOARD.ADMIN);

    return {
      success: true,
      message:
        "Produk berhasil dipulihkan. Produk kembali sebagai draf (tidak tampil di daftar produk).",
      productId: newProductId,
    };
  } catch (error) {
    console.error("Gagal memulihkan snapshot:", error);
    return { success: false, message: "Gagal memulihkan produk dari arsip." };
  }
}
// #endregion
