import { slugify } from "@/lib/slug";
import { sql } from "@/lib/utils";

/**
 * Cari alamat produk yang belum dipakai.
 *
 * Slug dari admin dipakai apa adanya; kalau kosong, dibuat dari judul. Saat
 * bentrok, tambahkan -2, -3, dan seterusnya supaya alamat tetap unik.
 *
 * Dipakai oleh pembuatan/penyuntingan produk dan pemulihan dari arsip agar
 * alamat publik produk yang dipulihkan tetap sama bila memungkinkan.
 */
export async function ensureUniqueProductSlug(
  base: string,
  excludeId?: string,
): Promise<string> {
  const root = slugify(base, 120) || `produk-${Date.now().toString(36)}`;
  let candidate = root;
  let suffix = 1;

  while (true) {
    const rows = excludeId
      ? await sql`SELECT id FROM products WHERE slug = ${candidate} AND id <> ${excludeId} LIMIT 1`
      : await sql`SELECT id FROM products WHERE slug = ${candidate} LIMIT 1`;

    if (rows.length === 0) return candidate;

    suffix += 1;
    candidate = `${root}-${suffix}`;
  }
}
