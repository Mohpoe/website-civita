import type { Metadata } from "next";
import type { ReactNode } from "react";
import { ROUTES } from "@/lib/constants";
import { createPageMetadata } from "@/lib/seo";

export const metadata: Metadata = createPageMetadata({
  title: "Gabung PDF & Gambar — PDF & Image Merger",
  description:
    "Satukan PDF dan gambar JPG, PNG, atau WebP menjadi satu dokumen. Atur urutan dan pilih ukuran halaman, langsung di browser tanpa unggah ke server.",
  path: ROUTES.PDF_TOOLS.PDF_IMAGE_MERGER,
  ogTitle: "Gabung PDF & Gambar | CIVITA",
  ogDescription: "Gabungkan PDF dan gambar jadi satu dokumen rapi dalam hitungan detik.",
});

export default function PdfImageMergerLayout({ children }: { children: ReactNode }) {
  return children;
}
