import type { Metadata } from "next";
import type { ReactNode } from "react";
import { ROUTES } from "@/lib/constants";
import { createPageMetadata } from "@/lib/seo";

export const metadata: Metadata = createPageMetadata({
  title: "Kompres Gambar — Image Compressor JPG, PNG & WebP",
  description:
    "Kecilkan ukuran gambar JPG, PNG, dan WebP dengan mengubah dimensi, kualitas, dan format. Diproses langsung di browser tanpa unggah ke server.",
  path: ROUTES.PDF_TOOLS.IMAGE_COMPRESSOR,
  ogTitle: "Kompres Gambar Online | CIVITA",
  ogDescription: "Perkecil ukuran JPG, PNG, dan WebP secara nyata langsung di perangkatmu.",
});

export default function ImageCompressorLayout({ children }: { children: ReactNode }) {
  return children;
}
