import type { LucideIcon } from "lucide-react";
import {
  Camera,
  Combine,
  FileDown,
  FileImage,
  FileText,
  FileType2,
  ImageDown,
  Images,
  Scissors,
} from "lucide-react";
import { ROUTES } from "@/lib/constants";

export const TOOL_CATEGORIES = [
  {
    id: "pasfoto",
    label: "Pasfoto",
    description: "Buat dan atur ukuran pasfoto resmi.",
  },
  {
    id: "konversi",
    label: "Konversi",
    description: "Ubah berkas ke format lain.",
  },
  {
    id: "gabung-pisah",
    label: "Gabung & Pisah",
    description: "Satukan atau ambil bagian dokumen.",
  },
  {
    id: "kompres",
    label: "Kompres & Perkecil",
    description: "Kecilkan ukuran PDF dan gambar.",
  },
] as const;

export type ToolCategoryId = (typeof TOOL_CATEGORIES)[number]["id"];

export type PdfTool = {
  id: string;
  name: string;
  shortName: string;
  description: string;
  href: string;
  icon: LucideIcon;
  accent: "red" | "orange";
  category: ToolCategoryId;
  tags: readonly string[];
  keywords: readonly string[];
  quickPick?: boolean;
};

export const PDF_TOOLS: PdfTool[] = [
  {
    id: "pasfoto",
    name: "Pasfoto Online",
    shortName: "Buat Pasfoto",
    description: "Potong dan ubah ukuran foto menjadi pasfoto 2×3, 3×4, 4×6 cm dan ukuran standar lain, lengkap dengan lembar cetak 4R/A4.",
    href: ROUTES.PDF_TOOLS.PASFOTO,
    icon: Camera,
    accent: "red",
    category: "pasfoto",
    tags: ["Foto", "Cetak"],
    keywords: [
      "pasfoto",
      "pas foto",
      "foto",
      "photo",
      "passport",
      "crop",
      "potong",
      "ubah ukuran",
      "2x3",
      "3x4",
      "4x6",
      "1x1",
      "2x2",
      "3x3",
      "35x45",
      "2x2 inci",
      "cetak",
      "4r",
      "a4",
      "300 dpi",
    ],
    quickPick: true,
  },
  {
    id: "image-to-pdf",
    name: "Image to PDF",
    shortName: "Gambar ke PDF",
    description: "Ubah foto atau scan dokumen pendukung (KTP, ijazah, sertifikat) menjadi berkas PDF yang rapi.",
    href: ROUTES.PDF_TOOLS.IMAGE_TO_PDF,
    icon: Images,
    accent: "orange",
    category: "konversi",
    tags: ["Gambar", "PDF"],
    keywords: [
      "gambar ke pdf",
      "image to pdf",
      "jpg ke pdf",
      "jpeg",
      "png",
      "webp",
      "foto ke pdf",
      "scan",
      "konversi",
      "convert",
      "dokumen",
    ],
  },
  {
    id: "pdf-merger",
    name: "PDF Merger",
    shortName: "Gabung PDF",
    description: "Satukan CV, surat lamaran, dan lampiran ke dalam satu berkas PDF siap kirim.",
    href: ROUTES.PDF_TOOLS.PDF_MERGER,
    icon: FileText,
    accent: "red",
    category: "gabung-pisah",
    tags: ["PDF"],
    keywords: [
      "gabung pdf",
      "merge pdf",
      "satukan pdf",
      "combine",
      "urutan",
      "lampiran",
    ],
    quickPick: true,
  },
  {
    id: "pdf-splitter",
    name: "PDF Splitter",
    shortName: "Pisah PDF",
    description: "Ambil halaman tertentu dari dokumen, seperti ijazah atau transkrip, sesuai kebutuhan lamaran.",
    href: ROUTES.PDF_TOOLS.PDF_SPLITTER,
    icon: Scissors,
    accent: "orange",
    category: "gabung-pisah",
    tags: ["PDF"],
    keywords: [
      "pisah pdf",
      "split pdf",
      "potong pdf",
      "ambil halaman",
      "extract",
      "halaman",
    ],
  },
  {
    id: "pdf-compressor",
    name: "PDF Compressor",
    shortName: "Kompres PDF",
    description: "Kecilkan ukuran PDF agar memenuhi batas unggah portal rekrutmen tanpa perlu aplikasi tambahan.",
    href: ROUTES.PDF_TOOLS.PDF_COMPRESSOR,
    icon: FileDown,
    accent: "red",
    category: "kompres",
    tags: ["PDF"],
    keywords: [
      "kompres pdf",
      "compress pdf",
      "kecilkan pdf",
      "perkecil pdf",
      "ukuran pdf",
      "hemat",
    ],
    quickPick: true,
  },
  {
    id: "pdf-to-image",
    name: "PDF to Image",
    shortName: "PDF ke Gambar",
    description: "Konversi halaman PDF menjadi gambar JPG atau PNG saat format gambar diperlukan.",
    href: ROUTES.PDF_TOOLS.PDF_TO_IMAGE,
    icon: FileImage,
    accent: "orange",
    category: "konversi",
    tags: ["PDF", "JPG/PNG"],
    keywords: [
      "pdf ke gambar",
      "pdf to image",
      "jpg",
      "png",
      "konversi",
      "convert",
      "ekstrak halaman",
    ],
  },
  {
    id: "pdf-to-word",
    name: "PDF to Word",
    shortName: "PDF ke Word",
    description: "Ubah PDF menjadi dokumen Word yang bisa diedit, cocok untuk CV dan surat lamaran.",
    href: ROUTES.PDF_TOOLS.PDF_TO_WORD,
    icon: FileType2,
    accent: "red",
    category: "konversi",
    tags: ["PDF", "Word"],
    keywords: [
      "pdf ke word",
      "pdf to word",
      "docx",
      "word",
      "edit",
      "konversi",
      "convert",
    ],
    quickPick: true,
  },
  {
    id: "image-compressor",
    name: "Image Compressor",
    shortName: "Kompres Gambar",
    description: "Kecilkan ukuran JPG, PNG, dan WebP dengan mengubah dimensi, kualitas, dan format secara nyata.",
    href: ROUTES.PDF_TOOLS.IMAGE_COMPRESSOR,
    icon: ImageDown,
    accent: "orange",
    category: "kompres",
    tags: ["JPG/PNG/WebP"],
    keywords: [
      "kompres gambar",
      "compress image",
      "kecilkan gambar",
      "perkecil foto",
      "resize",
      "ubah ukuran",
      "jpg",
      "jpeg",
      "png",
      "webp",
      "kualitas",
    ],
  },
  {
    id: "pdf-image-merger",
    name: "PDF & Image Merger",
    shortName: "Gabung PDF & Gambar",
    description: "Satukan PDF dan gambar (JPG, PNG, WebP) menjadi satu dokumen dengan urutan yang bisa diatur.",
    href: ROUTES.PDF_TOOLS.PDF_IMAGE_MERGER,
    icon: Combine,
    accent: "orange",
    category: "gabung-pisah",
    tags: ["PDF", "Gambar"],
    keywords: [
      "gabung pdf",
      "gambar",
      "merge",
      "satukan",
      "pdf dan gambar",
      "jpg",
      "png",
      "webp",
      "urutan",
    ],
  },
];

export function getToolCategory(id: ToolCategoryId) {
  return TOOL_CATEGORIES.find((category) => category.id === id) ?? TOOL_CATEGORIES[0];
}

export function getToolByHref(href: string) {
  return PDF_TOOLS.find((tool) => tool.href === href);
}
