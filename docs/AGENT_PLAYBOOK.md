# CIVITA — Panduan Kerja untuk AI Agent

Dokumen ini merangkum cara kerja, batasan, dan kebiasaan yang terbukti penting
saat mengembangkan web app CIVITA. Tujuannya supaya AI agent baru bisa langsung
produktif tanpa merusak arsitektur, data, atau kepercayaan pengguna.

Baca `AGENTS.md` lebih dulu. Dokumen ini adalah pendalaman praktiknya.

## 1. Peta cepat repository

| Lokasi | Isi |
| --- | --- |
| `app/` | Rute Next.js App Router: halaman publik, dashboard, API route. |
| `components/` | Komponen UI. Banyak komponen interaktif memakai `"use client"`. |
| `lib/` | Akses data, cache, aturan bisnis, SEO, format, rate limit, helper alat. |
| `lib/actions/` | Server Action admin/dashboard, termasuk invalidasi cache. |
| `scripts/migrations/` | Migrasi SQL idempoten untuk Neon, beserta `README.md`. |
| `proxy.ts` | Middleware Clerk (bukan `middleware.ts`), hanya untuk rute terlindungi. |
| `types/` | Tipe domain bersama. |
| `.env.local` | Rahasia lingkungan lokal. Jangan pernah di-commit atau dibagikan. |

Stack utama: Next.js 16 (App Router), React 19, TypeScript strict, Tailwind CSS
v4, komponen shadcn/Base UI, Neon Postgres (`@neondatabase/serverless`), Clerk,
Midtrans Snap, Vercel Blob, Upstash Redis, serta Adobe PDF Services + Cloudflare
Turnstile untuk PDF ke Word.

## 2. Skill inti yang perlu diteruskan

### A. Baca konteks sebelum menulis kode

- Cek `git status` dan `git diff` lebih dulu. Jangan pernah menimpa perubahan
  user atau menghapus file yang tidak dipahami.
- Next.js di repo ini adalah versi 16 dengan perubahan API. Sebelum memakai API
  Next yang tidak umum, baca panduan lokal di `node_modules/next/dist/docs/`.
- Ikuti pola yang sudah ada di file terdekat. Jangan memperkenalkan pola baru
  hanya demi perubahan kecil.
- Untuk perubahan data/konten, baca `scripts/migrations/README.md` dan helper di
  `lib/` sebelum mengubah kode.

### B. Disiplin static-first, cache, dan invalidasi

- Halaman publik dirancang statis/ISR (umumnya `revalidate = 3600`) dengan
  `unstable_cache` bertag di `lib/products.ts`, `lib/service-catalog.ts`,
  `lib/settings.ts`, dan `lib/testimonials.ts`.
- Hindari menambahkan `cookies()`, `headers()`, atau `searchParams` di server
  component halaman publik tanpa alasan kuat; itu bisa membuat halaman menjadi
  dinamis dan menaikkan beban server.
- Data interaktif (filter, pencarian, urutan, halaman) sebaiknya tetap di client
  component dengan sinkronisasi query string, seperti `ProductCatalog`.
- Setiap mutasi admin yang mengubah data publik wajib menginvalidasi tag dan
  path yang relevan dengan `revalidateTag(..., { expire: 0 })` dan
  `revalidatePath(...)`. Contoh ada di `lib/actions/product.ts`,
  `category.ts`, `services.ts`, `settings.ts`, dan `testimonials.ts`.
- Saat menambah field/tabel yang dibaca halaman publik, pertahankan fallback
  aman jika database belum siap atau query gagal (lihat `lib/settings.ts` dan
  `lib/products.ts`).

### C. Data dan migrasi yang aman

- Produk, kategori, layanan, pengaturan situs, dan testimoni berasal dari
  database. Mengubah copy di komponen tidak otomatis mengubah isi katalog.
- Semua perubahan skema atau data massal harus berupa file SQL baru di
  `scripts/migrations/` dengan nomor urut berikutnya, idempoten, dan dijelaskan
  di `scripts/migrations/README.md`.
- Runner `scripts/run-migration.mjs` memecah file berdasarkan `;`, membuang
  baris komentar `--`, dan melewati `BEGIN`/`COMMIT`. Jangan menaruh tanda `;`
  di dalam string SQL atau mengandalkan komentar di tengah statement.
- Uji migrasi di development memakai file `.env.local`, lalu jalankan ulang
  untuk memastikan idempoten. Production Neon dijalankan manual lewat SQL
  Editor; ingatkan user jika ada migrasi baru yang belum dijalankan di sana.
- Saat merapikan copy produk/jasa, jangan menyentuh slug/URL publik, harga,
  status aktif, gambar, `file_url`, snapshot pesanan, order, atau testimoni
  kecuali memang itu tugasnya.
- Sebelum menulis klaim tentang isi berkas (format, jumlah halaman, panduan,
  ukuran), verifikasi berkas nyatanya. Jangan mengarang fitur yang tidak ada.

### D. Keamanan, privasi, dan batas server/client

- Rahasia hanya di environment. Jangan pernah menaruh token, `file_url` privat,
  atau data sensitif di props client component atau respons publik.
- Katalog publik hanya mengirim field yang dibutuhkan UI. Field privat produk
  tidak boleh ikut terserialisasi ke client.
- Unduhan berkas privat harus lewat route yang memeriksa Clerk, kepemilikan
  pesanan/role admin, status pembayaran, dan rate limit. Jangan membuat URL
  Blob privat bisa diakses langsung dari publik.
- Bedakan alat yang berjalan di browser dan yang di server. Alat client-side
  (termasuk Pasfoto) tidak boleh mengunggah berkas, memanggil API, atau
  menyimpan berkas di server/database. Saat ini PDF ke Word adalah alat
  server-side: memakai Adobe PDF Services + Cloudflare Turnstile dengan
  penyimpanan sementara yang dibersihkan cron. Jaga batas ukuran/halaman di
  server, bukan hanya di UI.
- Rate limit memakai Upstash Redis dan bersifat fail-open. Pertahankan perilaku
  itu kecuali ada keputusan keamanan baru.
- Jangan melemahkan pengecekan role `admin`/`superadmin`, aturan webhook
  Midtrans (`SVC-` untuk jasa), atau validasi upload.

### E. Konsistensi copy dan klaim

- Nada publik: bahasa Indonesia informal `kamu`, ringkas, jelas, dan hangat.
  Hindari campuran `Anda` di permukaan publik.
- Klaim pemasaran hanya boleh dipakai jika ada bukti/dasar yang disetujui user.
  Jangan menambah janji baru seperti jaminan lolos interview atau hasil pasti.
- Jaga konsistensi antarpermukaan: landing, katalog, detail produk/jasa, alat,
  bantuan, legal, metadata SEO, OG image, error/404, dan dialog transaksi.
- Jika copy menyebut masa retensi, revisi, atau pemrosesan berkas, samakan di
  semua halaman yang relevan dan di FAQ/legal.
- Istilah pemisahan katalog: worksheet anak memakai slug `worksheet` dan tampil
  di `/produk?kategori=worksheet` tanpa mengubah URL produk.

### F. UI dan responsivitas

- Gaya publik adalah neo-brutalism lembut: token warna di `app/globals.css`
  (`paper`, `ink`, `coral`, `sage`, dll.), border tegas, bayangan kecil.
- Utamakan komponen dan utility Tailwind yang sudah dipakai. Jangan menambah
  library UI baru untuk perubahan kecil.
- Periksa layout di mobile, tablet, dan desktop. Untuk daftar/menu, perhatikan
  jumlah item yang berbeda, wrap teks panjang, dan alignment antarkolom.
- Perubahan visual kecil tetap perlu dicek terhadap keadaan kosong, loading,
  error, dan interaksi keyboard/fokus.

### G. Verifikasi sebelum selesai

Di mesin Windows ini `npx` bisa diblokir execution policy PowerShell. Gunakan
pemanggilan Node langsung:

```powershell
node node_modules/typescript/bin/tsc --noEmit
node node_modules/eslint/bin/eslint.js <file-yang-diubah>
node node_modules/next/dist/bin/next build
```

- Jalankan TypeScript dan ESLint untuk file yang diubah. Jalankan `next build`
  jika perubahan menyentuh rute, server/client boundary, metadata, atau konfigurasi.
- Jangan menganggap build sukses berarti tampilan benar; untuk perubahan UI,
  cek struktur kelas dan perilaku di breakpoint terkait.
- Jika mengubah migrasi/data, verifikasi hasil query di database development dan
  cek idempotensinya.

### H. Git dan komunikasi kerja

- Jangan push tanpa instruksi user. Jangan reset/checkout paksa atau membuang
  perubahan user.
- Commit hanya jika user mengizinkan atau meminta. Pesan commit jelas dan fokus.
- Laporkan apa yang diubah, hasil verifikasi, dan hal yang belum dikerjakan
  (misalnya migrasi production manual).
- Jika menemukan anomali data yang tidak diminta untuk diperbaiki (misalnya URL
  berkas tidak cocok), laporkan terpisah; jangan diam-diam mengubah data privat.

## 3. Resep tugas umum

### Mengubah copy publik di kode

1. Cari semua kemunculan frasa lama di `app/`, `components/`, dan `lib/`
   (kecualikan dashboard/admin jika di luar lingkup).
2. Perbarui halaman, metadata/SEO, FAQ, legal, dan komponen transaksi terkait.
3. Cek istilah terlarang atau tidak konsisten dengan pencarian teks.
4. Jalankan TypeScript, ESLint, dan build bila perlu.

### Mengubah copy katalog produk/kategori

1. Ambil data aktual dari database development atau dump terbaru.
2. Pastikan perubahan tidak menyentuh slug, harga, status, gambar, `file_url`.
3. Buat migrasi SQL idempoten baru dan dokumentasikan di README migrasi.
4. Jalankan di development, verifikasi query, lalu jalankan ulang untuk cek aman.
5. Ingatkan user untuk menjalankan migrasi yang sama di Neon production.

### Menambah atau mengubah alat PDF

1. Daftarkan metadata di `lib/pdf-tools.ts` (nama, deskripsi, kategori, ikon,
   href, tag, keyword) dan halaman di `app/`.
2. Pastikan alat client-side tidak memakai upload/API server. Jika harus
   server-side, tambahkan auth/rate limit/validasi ukuran dan pembersihan file.
3. Perbarui navigasi silang, daftar alat, footer, metadata SEO, dan halaman
   bantuan bila relevan.
4. Uji di beberapa ukuran layar dan jalankan build.

### Mengubah cache atau query publik

1. Temukan helper cached di `lib/` dan tag yang dipakai.
2. Pertahankan fallback saat DB gagal agar halaman publik tetap bisa dirender.
3. Perbarui semua server action admin yang memengaruhi data tersebut agar
   memanggil `revalidateTag` dan `revalidatePath` yang tepat.
4. Jalankan build dan cek apakah rute publik masih statis/ISR.

## 4. Prompt singkat untuk AI agent baru

Salin prompt ini saat memulai sesi baru:

> Kamu bekerja di repo CIVITA (Next.js 16 App Router, Neon, Clerk, Midtrans,
> Vercel Blob). Baca `AGENTS.md` dan `docs/AGENT_PLAYBOOK.md` sebelum mengubah
> kode. Cek `git status` dan `git diff` dulu; jangan menimpa perubahan yang ada.
> Pertahankan arsitektur cache-first/ISR dan invalidasi tag di server action.
> Perubahan data katalog harus lewat migrasi SQL idempoten di
> `scripts/migrations/` dan diuji di development. Jangan ubah slug/URL, harga,
> status aktif, `file_url`, order, atau testimoni saat merapikan copy. Jangan
> unggah berkas dari alat client-side; PDF ke Word adalah pengecualian server.
> Verifikasi dengan `node node_modules/typescript/bin/tsc --noEmit`, ESLint, dan
> `next build` bila relevan. Jangan push tanpa izin. Laporkan perubahan, hasil
> verifikasi, dan langkah manual production yang masih diperlukan.
