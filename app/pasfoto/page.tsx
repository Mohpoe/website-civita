import { PasfotoTool } from "@/components/pasfoto-tool";
import { PdfToolGuide } from "@/components/pdf-tool-guide";
import { PdfToolsCrossNav } from "@/components/pdf-tools-cross-nav";
import { PublicPageShell } from "@/components/public-page-shell";
import { ROUTES } from "@/lib/constants";
import { createPageMetadata } from "@/lib/seo";
import { CameraIcon } from "lucide-react";

export const metadata = createPageMetadata({
  title: "Pasfoto Online — Ubah Ukuran Foto 2×3, 3×4, 4×6 Tanpa Upload",
  description:
    "Buat pasfoto ukuran 2×3, 3×4, 4×6 cm, 1×1, 2×2, 3×3, 35×45 mm, 2×2 inci, atau ukuran custom langsung di browser. Lengkap dengan lembar cetak 4R dan A4, tanpa unggah ke server.",
  path: ROUTES.PDF_TOOLS.PASFOTO,
  keywords: [
    "pasfoto online",
    "buat pasfoto",
    "pasfoto 3x4",
    "pasfoto 4x6",
    "pasfoto 2x3",
    "ubah ukuran pasfoto",
    "crop pasfoto",
    "cetak pasfoto 4r",
    "pasfoto tanpa upload",
  ],
});

export default function PasfotoPage() {
  return (
    <PublicPageShell>
      <main className="px-4 pt-28 pb-16 sm:px-6 md:pt-32">
        <div className="mx-auto max-w-4xl space-y-8">
          <header className="space-y-4">
            <span className="nb-sm inline-flex items-center gap-2 rounded-full bg-sky px-3 py-1.5 text-[11px] font-bold uppercase tracking-widest text-on-accent">
              <CameraIcon className="size-4" />
              Pasfoto Online
            </span>
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl md:text-5xl">
              Buat Pasfoto Online Sesuai Ukuran
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-ink-soft md:text-base">
              Potong dan ubah ukuran foto menjadi pasfoto 2×3, 3×4, 4×6 cm,
              atau ukuran standar lain secara instan. Lengkap dengan lembar
              cetak 4R dan A4, semua diproses di browser tanpa mengunggah foto
              ke server.
            </p>
          </header>

          <div className="nb rounded-lg bg-paper p-4 md:p-8">
            <PasfotoTool />
          </div>

          <PdfToolGuide
            toolName="Pasfoto Online"
            steps={[
              "Pilih atau tarik foto wajah ke area unggah. Format yang didukung adalah JPG, PNG, dan WebP dengan ukuran maksimal 25 MB.",
              "Pilih ukuran pasfoto yang diinginkan: 2×3, 3×4, 4×6 cm, ukuran lain seperti 1×1, 2×2, 3×3 cm, standar internasional 35×45 mm atau 2×2 inci, atau masukkan ukuran custom dalam cm/mm.",
              "Geser foto di area pratinjau dan gunakan slider zoom untuk mengatur posisi wajah. Bingkai crop otomatis mengikuti rasio ukuran yang dipilih.",
              "Pilih format JPG atau PNG, lalu klik Unduh Foto untuk mendapatkan satu pasfoto presisi 300 DPI.",
              "Untuk mencetak hemat, pilih kertas 4R atau A4 dan klik Unduh Lembar Cetak. Salinan pasfoto akan ditata otomatis dalam satu lembar.",
              "Saat mencetak di printer atau percetakan, pilih skala 100% / actual size agar ukuran fisik pasfoto sesuai.",
            ]}
            faqs={[
              {
                question: "Apakah foto saya diunggah ke server CIVITA?",
                answer:
                  "Tidak. Seluruh proses membaca, memotong, mengatur ukuran, dan membuat lembar cetak berjalan di browser Anda memakai Canvas. Tidak ada file foto yang dikirim atau disimpan di server.",
              },
              {
                question: "Ukuran pasfoto apa saja yang tersedia?",
                answer:
                  "Tersedia 2×3 cm, 3×4 cm, dan 4×6 cm sebagai ukuran paling umum di Indonesia, ditambah 1×1 cm, 2×2 cm, 3×3 cm, 35×45 mm, 2×2 inci, serta ukuran custom dalam cm atau mm.",
              },
              {
                question: "Berapa resolusi hasil pasfoto?",
                answer:
                  "Hasil dibuat pada 300 DPI, standar yang umum dipakai untuk cetak foto. Sebagai contoh, pasfoto 3×4 cm berukuran 354×472 piksel dan 4×6 cm berukuran 472×709 piksel. Metadata DPI juga disematkan pada file agar ukuran fisik saat dicetak tetap sesuai.",
              },
              {
                question: "Apakah bisa mencetak beberapa pasfoto sekaligus?",
                answer:
                  "Bisa. Pilih kertas 4R (10,2×15,2 cm) atau A4 (21×29,7 cm), lalu unduh lembar cetak. Salinan pasfoto disusun otomatis dalam grid dengan jumlah terbanyak sesuai ukuran yang dipilih, dan Anda bisa menampilkan garis potong tipis.",
              },
              {
                question: "Kenapa hasil cetak terlihat lebih kecil atau lebih besar?",
                answer:
                  "Pastikan pengaturan cetak memakai skala 100% atau actual size, bukan fit to page. Beberapa aplikasi cetak juga perlu opsi borderless atau margin minimal agar ukuran kertas dan foto tidak diperkecil otomatis.",
              },
              {
                question: "Format foto apa yang didukung?",
                answer:
                  "Foto JPG, PNG, dan WebP hingga 25 MB. Format lain seperti HEIC dari iPhone perlu dikonversi ke JPG terlebih dahulu. Foto dengan orientasi EXIF dari kamera HP tetap dibaca sesuai arah yang benar.",
              },
            ]}
          />

          <PdfToolsCrossNav currentHref={ROUTES.PDF_TOOLS.PASFOTO} />
        </div>
      </main>
    </PublicPageShell>
  );
}
