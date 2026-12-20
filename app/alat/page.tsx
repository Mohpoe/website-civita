import { PdfToolGuide } from "@/components/pdf-tool-guide";
import { PublicPageShell } from "@/components/public-page-shell";
import { ToolsDirectory } from "@/components/tools-directory";
import { ROUTES } from "@/lib/constants";
import { createPageMetadata } from "@/lib/seo";
import { LayoutGridIcon } from "lucide-react";

export const metadata = createPageMetadata({
  title: "Semua Alat Gratis — PDF, Gambar & Pasfoto Online",
  description:
    "Cari dan pilih alat gratis CIVITA: gabung PDF, pisah, kompres, konversi PDF ke Word atau gambar, kompres gambar, dan buat pasfoto online. Sebagian besar diproses di browser tanpa unggah.",
  path: ROUTES.TOOLS,
  keywords: [
    "alat gratis",
    "alat pdf gratis",
    "kompres pdf",
    "gabung pdf",
    "pisah pdf",
    "pdf ke word",
    "pdf ke gambar",
    "kompres gambar",
    "pasfoto online",
    "alat online tanpa upload",
  ],
});

export default function ToolsPage() {
  return (
    <PublicPageShell>
      <main className="px-4 pt-28 pb-16 sm:px-6 md:pt-32">
        <div className="mx-auto max-w-5xl space-y-8">
          <header className="space-y-4">
            <span className="nb-sm inline-flex items-center gap-2 rounded-full bg-butter px-3 py-1.5 text-[11px] font-bold uppercase tracking-widest text-on-accent">
              <LayoutGridIcon className="size-4" />
              Katalog Alat
            </span>
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl md:text-5xl">
              Semua Alat Gratis dalam Satu Tempat
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-ink-soft md:text-base">
              Temukan alat yang kamu butuhkan dengan cepat. Ketik tindakan atau
              format berkas—seperti “kompres pdf”, “gabung”, atau “pasfoto”—atau
              saring berdasarkan kategori. Sebagian besar alat berjalan langsung
              di browser tanpa mengunggah berkas.
            </p>
          </header>

          <div className="nb rounded-lg bg-paper p-4 md:p-8">
            <ToolsDirectory showQuickPicks searchId="alat-search" />
          </div>

          <PdfToolGuide
            toolName="Alat Gratis"
            steps={[
              "Ketik nama tindakan atau format berkas di kolom pencarian, misalnya “kompres pdf”, “gabung”, “jpg ke pdf”, atau “pasfoto”. Kamu juga bisa menekan tombol / di keyboard untuk langsung fokus ke pencarian.",
              "Persempit pilihan dengan filter kategori: Pasfoto, Konversi, Gabung & Pisah, atau Kompres & Perkecil. Jumlah alat yang cocok tampil di samping filter.",
              "Klik kartu alat untuk membuka halamannya. Di bagian bawah setiap halaman alat tersedia tautan ke alat terkait dan katalog ini.",
              "Sebagian besar alat memproses berkas sepenuhnya di browser. PDF ke Word adalah pengecualian karena memakai layanan konversi dengan penyimpanan sementara dan batas penggunaan.",
            ]}
            faqs={[
              {
                question: "Apakah semua alat di CIVITA gratis?",
                answer:
                  "Ya. Semua alat di katalog ini dapat dipakai gratis tanpa akun untuk alat yang berjalan di browser. Batas ukuran dan jumlah berkas dapat berbeda tergantung jenis alat dan tingkat akun.",
              },
              {
                question: "Apakah berkas saya diunggah ke server?",
                answer:
                  "Sebagian besar alat—termasuk Pasfoto Online, kompres gambar, gabung PDF, pisah PDF, dan konversi PDF ke gambar—berjalan sepenuhnya di browser sehingga berkas tidak dikirim ke server. Pengecualiannya adalah PDF ke Word yang memakai Adobe PDF Services dan menyimpan berkas sementara sesuai kebijakan privasi.",
              },
              {
                question: "Bagaimana cara menemukan alat dengan cepat?",
                answer:
                  "Gunakan kolom pencarian dengan kata tindakan atau format berkas, misalnya “kompres”, “merge”, “docx”, “3x4”, atau “jpg”. Kamu juga bisa memakai filter kategori dan shortcut / untuk fokus ke pencarian.",
              },
              {
                question: "Format berkas apa saja yang didukung?",
                answer:
                  "Tergantung alatnya: PDF, JPG, JPEG, PNG, dan WebP untuk alat PDF dan gambar, serta hasil dokumen Word (DOCX) dari PDF ke Word. Pasfoto Online menerima JPG, PNG, dan WebP hingga 25 MB.",
              },
              {
                question: "Apakah alat bisa dipakai di ponsel?",
                answer:
                  "Bisa. Halaman alat dirancang responsif, termasuk pratinjau crop pasfoto yang bisa digeser dengan sentuhan. Menu navigasi di ponsel juga memiliki pencarian alat dan tautan ke katalog ini.",
              },
            ]}
          />
        </div>
      </main>
    </PublicPageShell>
  );
}
