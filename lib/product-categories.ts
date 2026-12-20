/**
 * Kategori worksheet anak dipisahkan dari katalog template karier utama.
 * Slug mengikuti kategori yang sudah ada di database agar tautan filter lama
 * tetap berfungsi.
 */
export const WORKSHEET_CATEGORY_SLUG = "worksheet";

export function isWorksheetCategory(slug?: string | null): boolean {
  return slug === WORKSHEET_CATEGORY_SLUG;
}
