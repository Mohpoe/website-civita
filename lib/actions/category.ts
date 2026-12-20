"use server";

import { ROUTES } from "@/lib/constants";
import { PRODUCTS_TAG } from "@/lib/products";
import { getErrorCode, getErrorMessage } from "@/lib/errors";
import { sql } from "@/lib/utils";
import { ActionState, Category } from "@/types/global";
import { auth, currentUser } from "@clerk/nextjs/server";
import { randomUUID } from "crypto";
import { revalidatePath, revalidateTag } from "next/cache";

const allowedRoles = ["admin", "superadmin"];

/** Perubahan kategori memengaruhi kartu & filter produk di katalog publik. */
function revalidateCatalog() {
  revalidateTag(PRODUCTS_TAG, { expire: 0 });
  revalidatePath(ROUTES.PRODUCTS);
  revalidatePath(`${ROUTES.PRODUCTS}/[slug]`, "page");
  revalidatePath(ROUTES.ROOT);
}

// #region 1. GET CATEGORIES
export async function getCategories(): Promise<Category[]> {
  try {
    const data = await sql`
      SELECT
        c.*,
        COUNT(p.id)::int AS product_count
      FROM categories c
      LEFT JOIN products p ON c.id = p.category_id
      GROUP BY c.id
      ORDER BY c.name ASC
    `;
    return data as Category[];
  } catch (error) {
    console.error("Gagal mengambil kategori:", error);
    return [];
  }
}
// #endregion

// #region 2. CREATE/UPDATE CATEGORY
export async function upsertCategoryAction(state: ActionState | null, formData: FormData) {
  await auth.protect();
  const user = await currentUser();
  if (!user || !allowedRoles.includes(user.publicMetadata.role as string)) return { success: false, message: "Anda tidak punya akses untuk tindakan ini." };

  const id = formData.get("id") as string | null;
  const name = formData.get("name") as string;
  const description = formData.get("description") as string | null;

  if (!name || name.trim().length < 2) {
    return { success: false, message: "Nama kategori minimal 2 karakter!" };
  }

  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '');

  try {
    if (id) {
      // UPDATE KATEGORI
      await sql`
        UPDATE categories
        SET name = ${name}, slug = ${slug}, description = ${description}
        WHERE id = ${id}
      `;
    } else {
      // INSERT KATEGORI BARU
      const newId = `cat_${randomUUID().substring(0, 8)}`;
      await sql`
        INSERT INTO categories (id, name, slug, description)
        VALUES (${newId}, ${name}, ${slug}, ${description})
      `;
    }

    revalidateCatalog();
    revalidatePath(ROUTES.DASHBOARD.HOME);
    revalidatePath(ROUTES.DASHBOARD.ADMIN);

    return { success: true, message: "Kategori berhasil disimpan!" };
  } catch (error) {
    console.error("Error upserting category:", error);
    if (
      getErrorCode(error) === "23505" ||
      getErrorMessage(error, "").includes("categories_slug_key")
    ) {
      return { success: false, message: "Nama kategori sudah digunakan. Gunakan nama lain." };
    }

    return { success: false, message: "Gagal menyimpan kategori." };
  }
}
// #endregion

// #region 3. DELETE CATEGORY
export async function deleteCategoryAction(formData: FormData) {
  await auth.protect();
  const user = await currentUser();
  if (!user || !allowedRoles.includes(user.publicMetadata.role as string)) return { success: false, message: "Anda tidak punya akses untuk tindakan ini." };

  const id = formData.get("id") as string | null;
  if (!id) return { success: false, message: "Kategori tidak ditemukan." };

  try {
    await sql`DELETE FROM categories WHERE id = ${id}`;

    revalidateCatalog();
    revalidatePath(ROUTES.DASHBOARD.HOME);
    revalidatePath(ROUTES.DASHBOARD.ADMIN);
    return { success: true, message: "Kategori berhasil dihapus!" };
  } catch (error) {
    console.error("Error deleting category:", error);

    // Proteksi Foreign Key: Jika kategori ini sedang dipakai oleh produk
    if (
      getErrorMessage(error, "").includes("foreign key") ||
      getErrorCode(error) === "23503"
    ) {
      return { success: false, message: "Kategori ini masih dipakai produk. Pindahkan produknya terlebih dahulu." };
    }

    return { success: false, message: "Gagal menghapus kategori." };
  }
}
// #endregion