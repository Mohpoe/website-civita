import { PdfToolsCrossNav } from "@/components/pdf-tools-cross-nav";
import { PdfToolGuide } from "@/components/pdf-tool-guide";
import { PdfToolLimitHint } from "@/components/pdf-tool-limit-hint";
import { PublicPageShell } from "@/components/public-page-shell";
import PdfImageMergerTool from "@/components/pdf-image-merger-tool";
import { ROUTES } from "@/lib/constants";
import { PdfToolLimitsProvider } from "@/components/pdf-tool-limits-provider";
import { createPageMetadata } from "@/lib/seo";
import { CombineIcon } from "lucide-react";

export const metadata = createPageMetadata({
  title: "Gabung PDF & Gambar — PDF & Image Merger",
  description:
    "Gabungkan PDF dan gambar JPG, PNG, atau WebP menjadi satu dokumen. Atur urutan file dan samakan ukuran halaman, diproses langsung di browser.",
  path: ROUTES.PDF_TOOLS.PDF_IMAGE_MERGER,
});

export default function PdfImageMergerPage() {

  return (
    <PublicPageShell>
      <PdfToolLimitsProvider>
      <main className="px-4 pt-28 pb-16 sm:px-6 md:pt-32">
        <div className="mx-auto max-w-4xl space-y-8">
          <header className="space-y-4">
            <span className="nb-sm inline-flex items-center gap-2 rounded-full bg-butter px-3 py-1.5 text-[11px] font-bold uppercase tracking-widest text-on-accent">
              <CombineIcon className="size-4" />
              PDF &amp; Image Merger
            </span>
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl md:text-5xl">
              Gabung PDF &amp; Gambar
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-ink-soft md:text-base">
              Satukan PDF dan gambar JPG, PNG, atau WebP menjadi satu dokumen.
              Atur urutan file dan samakan ukuran halaman. Semua diproses di
              perangkat Anda.
            </p>
          </header>
          <PdfToolLimitHint />
          <div className="nb rounded-lg bg-paper p-4 md:p-8">
            <PdfImageMergerTool />
          </div>
          <PdfToolGuide
            toolName="PDF & Image Merger"
            steps={[
              "Klik area unggah lalu pilih PDF dan/atau gambar JPG, PNG, WebP. Batas jumlah file dan ukuran mengikuti tingkat akunmu (terlihat di atas kotak unggah).",
              "Atur urutan file dengan tombol naik/turun atau seret. Satu PDF masuk sebagai semua halamannya; tiap gambar menjadi satu halaman.",
              "Pilih ukuran halaman hasil. Default-nya Seragam A4 Portrait agar semua halaman rapi; pilih Asli bila ingin mempertahankan ukuran masing-masing.",
              "Klik Gabungkan File, lalu unduh hasilnya sebagai satu PDF.",
            ]}
            faqs={[
              {
                question: "Apa bedanya dengan PDF Merger?",
                answer:
                  "PDF Merger hanya menerima file PDF. Tool ini bisa menerima PDF sekaligus gambar, lalu menyatukan semuanya menjadi satu PDF.",
              },
              {
                question: "Format gambar apa saja yang didukung?",
                answer:
                  "JPG/JPEG, PNG, dan WebP. Batas jumlah file dan ukuran mengikuti tingkat akunmu; batas yang berlaku tampil di atas kotak unggah.",
              },
              {
                question: "Bagaimana urutan halaman hasilnya?",
                answer:
                  "Sesuai urutan daftar. Satu PDF masuk sebagai semua halamannya, sedangkan tiap gambar menjadi satu halaman. Gunakan tombol panah atau seret untuk mengubah urutan.",
              },
              {
                question: "Bagaimana kalau ukuran halaman tiap file berbeda?",
                answer:
                  "Pilih ukuran halaman hasil. Mode Seragam (default A4 Portrait) menyesuaikan setiap halaman agar pas di tengah ukuran target tanpa mengubah proporsi, sehingga tidak ada halaman yang lebih besar atau kecil.",
              },
              {
                question: "Apakah file saya diunggah ke server?",
                answer:
                  "Tidak. Penggabungan berjalan sepenuhnya di browser, jadi PDF dan gambar tidak dikirim ke server CIVITA.",
              },
              {
                question: "Apakah PDF yang terkunci password bisa digabung?",
                answer:
                  "Tidak. Hapus password atau proteksi terlebih dahulu, karena file terenkripsi tidak bisa dibaca untuk digabungkan.",
              },
            ]}
          />
          <PdfToolsCrossNav currentHref={ROUTES.PDF_TOOLS.PDF_IMAGE_MERGER} />
        </div>
      </main>
      </PdfToolLimitsProvider>
    </PublicPageShell>
  );
}
