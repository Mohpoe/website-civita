<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:civita-project-rules -->

## Panduan Proyek CIVITA untuk AI Agent

Baca `docs/AGENT_PLAYBOOK.md` sebelum mengubah kode. Ringkasan aturan wajib:

- **Next.js 16:** API dan konvensi bisa berbeda. Cek panduan lokal di
  `node_modules/next/dist/docs/` sebelum memakai API yang tidak biasa.
- **Cache-first:** halaman publik memakai ISR 1 jam + `unstable_cache` bertag.
  Jangan menambah akses dinamis (`cookies`, `headers`, `searchParams`) di server
  component publik tanpa alasan. Setiap mutasi admin wajib menginvalidasi tag
  dan path terkait lewat `revalidateTag`/`revalidatePath`.
- **Database & migrasi:** produk, kategori, layanan, pengaturan, dan testimoni
  berasal dari database. Perubahan data massal lewat migrasi SQL idempoten baru
  di `scripts/migrations/`, dokumentasikan di README, uji di development, dan
  ingatkan user untuk menjalankan manual di Neon production.
- **Jangan merusak data saat merapikan copy:** jangan ubah slug/URL publik,
  harga, status aktif, gambar, `file_url`, snapshot, order, atau testimoni.
  Verifikasi isi berkas nyata sebelum mengklaim fitur/formatnya.
- **Copy publik:** bahasa Indonesia informal `kamu`, ringkas, konsisten
  antarhalaman; klaim pemasaran harus punya dasar yang disetujui user.
- **Privasi & keamanan:** rahasia hanya di environment. Jangan kirim `file_url`
  atau data privat ke client. Unduhan privat lewat route ber-auth, cek
  kepemilikan/role, dan rate limit. Alat client-side (termasuk Pasfoto) tidak
  boleh upload ke server; PDF ke Word adalah pengecualian server-side dengan
  Adobe PDF Services, Turnstile, dan retensi sementara.
- **Verifikasi:** di PowerShell mesin ini `npx` bisa diblokir. Gunakan
  `node node_modules/typescript/bin/tsc --noEmit`,
  `node node_modules/eslint/bin/eslint.js <file>`, dan
  `node node_modules/next/dist/bin/next build` bila relevan.
- **Git:** jangan push, reset paksa, atau membuang perubahan user. Commit hanya
  jika diizinkan/diminta. Laporkan perubahan, hasil verifikasi, dan langkah
  manual production yang belum dikerjakan.

<!-- END:civita-project-rules -->
