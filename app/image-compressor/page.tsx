import { PdfToolsCrossNav } from "@/components/pdf-tools-cross-nav";
import { PdfToolGuide } from "@/components/pdf-tool-guide";
import { PdfToolLimitHint } from "@/components/pdf-tool-limit-hint";
import { PublicPageShell } from "@/components/public-page-shell";
import ImageCompressorTool from "@/components/image-compressor-tool";
import { ROUTES } from "@/lib/constants";
import { PdfToolLimitsProvider } from "@/components/pdf-tool-limits-provider";
import { createPageMetadata } from "@/lib/seo";
import { ImageDownIcon } from "lucide-react";

export const metadata = createPageMetadata({
  title: "Kompres Gambar — Perkecil JPG, PNG & WebP",
  description:
    "Kecilkan ukuran gambar JPG, PNG, dan WebP dengan mengubah dimensi, kualitas, dan format. Hasilnya benar-benar di-encode ulang di browser, tanpa unggah ke server.",
  path: ROUTES.PDF_TOOLS.IMAGE_COMPRESSOR,
});

export default function ImageCompressorPage() {

  return (
    <PublicPageShell>
      <PdfToolLimitsProvider>
      <main className="px-4 pt-28 pb-16 sm:px-6 md:pt-32">
        <div className="mx-auto max-w-4xl space-y-8">
          <header className="space-y-4">
            <span className="nb-sm inline-flex items-center gap-2 rounded-full bg-butter px-3 py-1.5 text-[11px] font-bold uppercase tracking-widest text-on-accent">
              <ImageDownIcon className="size-4" />
              Image Compressor
            </span>
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl md:text-5xl">
              Kompres Gambar Online
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-ink-soft md:text-base">
              Perkecil ukuran JPG, PNG, dan WebP dengan mengatur dimensi, kualitas,
              dan format. Gambar di-encode ulang secara nyata di perangkat Anda,
              tanpa diunggah ke server.
            </p>
          </header>
          <PdfToolLimitHint />
          <div className="nb rounded-lg bg-paper p-4 md:p-8">
            <ImageCompressorTool />
          </div>
          <PdfToolGuide
            toolName="Image Compressor"
            steps={[
              "Klik area unggah lalu pilih gambar JPG, PNG, atau WebP. Batas jumlah gambar mengikuti tingkat akunmu (terlihat di atas kotak unggah).",
              "Atur format output, ukuran (asli, skala persen, atau lebar × tinggi), dan kualitas untuk tiap gambar. Gunakan panel \"Atur Semua Sekaligus\" untuk menerapkan pengaturan yang sama ke seluruh gambar.",
              "Klik tombol Kompres Gambar. Setiap gambar di-encode ulang di browser sesuai pengaturanmu.",
              "Bandingkan ukuran sebelum dan sesudah, lalu unduh satu per satu atau semua sekaligus dalam satu file ZIP.",
            ]}
            faqs={[
              {
                question: "Apakah gambar saya diunggah ke server?",
                answer:
                  "Tidak. Seluruh proses kompresi berjalan di browser Anda memakai canvas, jadi gambar tidak dikirim ke server CIVITA.",
              },
              {
                question: "Apakah kompresinya nyata atau hanya menghapus metadata?",
                answer:
                  "Nyata. Setiap gambar di-decode lalu di-encode ulang dengan format dan kualitas yang dipilih, sehingga piksel dan ukuran file benar-benar berubah. Metadata seperti EXIF ikut hilang sebagai efek samping re-encode, bukan satu-satunya mekanisme.",
              },
              {
                question: "Format apa yang menghasilkan file paling kecil?",
                answer:
                  "WebP umumnya menghasilkan file paling kecil pada kualitas setara, diikuti JPG. PNG bersifat lossless sehingga penghematan terbesarnya datang dari memperkecil dimensi atau mengonversi ke WebP/JPG.",
              },
              {
                question: "Kenapa slider kualitas tidak aktif saat memilih PNG?",
                answer:
                  "PNG adalah format lossless yang tidak memakai parameter kualitas. Mengubah slider tidak akan berpengaruh, jadi pengaturannya dinonaktifkan agar tidak menyesatkan.",
              },
              {
                question: "Berapa ukuran dan jumlah gambar maksimal?",
                answer:
                  "Batas jumlah gambar dan ukuran mengikuti tingkat akunmu; batas yang berlaku tampil di atas kotak unggah. Format yang didukung: JPG, JPEG, PNG, dan WebP.",
              },
              {
                question: "Bisakah mengunduh semua hasil sekaligus?",
                answer:
                  "Bisa. Setelah kompresi selesai, klik tombol Unduh Semua (ZIP) untuk mengunduh seluruh gambar hasil kompresi dalam satu file ZIP.",
              },
            ]}
          />
          <PdfToolsCrossNav currentHref={ROUTES.PDF_TOOLS.IMAGE_COMPRESSOR} />
        </div>
      </main>
      </PdfToolLimitsProvider>
    </PublicPageShell>
  );
}
