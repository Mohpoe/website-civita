-- =============================================================================
-- CIVITA — Migrasi 006: metadata tambahan pada arsip produk
--
-- Snapshot produk kini menyimpan slug, format berkas, dan ukuran berkas agar
-- produk yang dipulihkan memakai alamat publik yang sama dan info berkasnya
-- tidak hilang.
--
-- Aman dijalankan berulang (idempoten).
-- =============================================================================

ALTER TABLE product_snapshots
  ADD COLUMN IF NOT EXISTS slug        text,
  ADD COLUMN IF NOT EXISTS file_format text,
  ADD COLUMN IF NOT EXISTS file_size   text;
