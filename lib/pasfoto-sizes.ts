/**
 * Daftar ukuran pasfoto standar dan perhitungan layout lembar cetak.
 *
 * Modul ini sengaja bebas dari DOM/server agar mudah dipakai bersama oleh
 * komponen client dan tetap ringan.
 */

export const PASFOTO_DPI = 300;
export const MM_PER_INCH = 25.4;

export type PhotoSizeCategory = "indonesia" | "lainnya" | "internasional";

export type PhotoSizeSpec = {
  id: string;
  label: string;
  widthMm: number;
  heightMm: number;
};

export type PhotoSizePreset = PhotoSizeSpec & {
  category: PhotoSizeCategory;
};

/** Preset diurutkan dari kebutuhan paling umum di Indonesia. */
export const PASFOTO_PRESETS: readonly PhotoSizePreset[] = [
  { id: "2x3", label: "2×3 cm", widthMm: 20, heightMm: 30, category: "indonesia" },
  { id: "3x4", label: "3×4 cm", widthMm: 30, heightMm: 40, category: "indonesia" },
  { id: "4x6", label: "4×6 cm", widthMm: 40, heightMm: 60, category: "indonesia" },
  { id: "1x1", label: "1×1 cm", widthMm: 10, heightMm: 10, category: "lainnya" },
  { id: "2x2", label: "2×2 cm", widthMm: 20, heightMm: 20, category: "lainnya" },
  { id: "3x3", label: "3×3 cm", widthMm: 30, heightMm: 30, category: "lainnya" },
  { id: "35x45mm", label: "35×45 mm", widthMm: 35, heightMm: 45, category: "internasional" },
  { id: "2x2in", label: "2×2 inci", widthMm: 50.8, heightMm: 50.8, category: "internasional" },
] as const;

export const PASFOTO_SIZE_GROUPS: readonly {
  category: PhotoSizeCategory;
  title: string;
}[] = [
  { category: "indonesia", title: "Standar Indonesia" },
  { category: "lainnya", title: "Ukuran lain" },
  { category: "internasional", title: "Internasional" },
];

export const CUSTOM_SIZE_MIN_MM = 5;
export const CUSTOM_SIZE_MAX_MM = 300;

export type CustomSizeUnit = "cm" | "mm";

export type CustomSizeResult =
  | { ok: true; size: PhotoSizeSpec }
  | { ok: false; error: string };

export type PixelSize = {
  width: number;
  height: number;
};

function formatNumber(value: number): string {
  return String(Math.round(value * 100) / 100).replace(".", ",");
}

/** Konversi milimeter ke piksel pada DPI tertentu (dibulatkan ke atas minimal 1 px). */
export function mmToPixels(mm: number, dpi = PASFOTO_DPI): number {
  return Math.max(1, Math.round((mm / MM_PER_INCH) * dpi));
}

export function getPhotoPixelSize(
  widthMm: number,
  heightMm: number,
  dpi = PASFOTO_DPI,
): PixelSize {
  return {
    width: mmToPixels(widthMm, dpi),
    height: mmToPixels(heightMm, dpi),
  };
}

/** Label aman untuk nama file, mis. "30x40mm". */
export function photoSizeSlug(widthMm: number, heightMm: number): string {
  const format = (value: number) => String(Math.round(value * 10) / 10);
  return `${format(widthMm)}x${format(heightMm)}mm`;
}

/** Parse input ukuran custom dari UI dan ubah ke milimeter. */
export function parseCustomPhotoSize(
  widthInput: string,
  heightInput: string,
  unit: CustomSizeUnit,
): CustomSizeResult {
  const rawWidth = widthInput.trim().replace(",", ".");
  const rawHeight = heightInput.trim().replace(",", ".");

  if (!rawWidth || !rawHeight) {
    return { ok: false, error: "Isi lebar dan tinggi terlebih dahulu." };
  }

  const width = Number(rawWidth);
  const height = Number(rawHeight);

  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
    return { ok: false, error: "Lebar dan tinggi harus berupa angka lebih dari 0." };
  }

  const factor = unit === "cm" ? 10 : 1;
  const widthMm = Math.round(width * factor * 100) / 100;
  const heightMm = Math.round(height * factor * 100) / 100;

  if (
    widthMm < CUSTOM_SIZE_MIN_MM ||
    heightMm < CUSTOM_SIZE_MIN_MM ||
    widthMm > CUSTOM_SIZE_MAX_MM ||
    heightMm > CUSTOM_SIZE_MAX_MM
  ) {
    return {
      ok: false,
      error: "Ukuran harus antara 0,5–30 cm (5–300 mm).",
    };
  }

  return {
    ok: true,
    size: {
      id: "custom",
      label: `${formatNumber(width)}×${formatNumber(height)} ${unit}`,
      widthMm,
      heightMm,
    },
  };
}

export type SheetPaperId = "4r" | "a4";

export type SheetPaper = {
  id: SheetPaperId;
  label: string;
  description: string;
  widthMm: number;
  heightMm: number;
};

export const SHEET_PAPERS: readonly SheetPaper[] = [
  {
    id: "4r",
    label: "4R",
    description: "10,2×15,2 cm",
    widthMm: 102,
    heightMm: 152,
  },
  {
    id: "a4",
    label: "A4",
    description: "21×29,7 cm",
    widthMm: 210,
    heightMm: 297,
  },
] as const;

const SHEET_MARGIN_MM = 4;
const SHEET_GAP_MM = 2;

export type SheetOrientation = "portrait" | "landscape";

export type SheetLayout = {
  paper: SheetPaper;
  orientation: SheetOrientation;
  pageWidthPx: number;
  pageHeightPx: number;
  cellWidthPx: number;
  cellHeightPx: number;
  marginPx: number;
  gapPx: number;
  cols: number;
  rows: number;
  count: number;
  offsetX: number;
  offsetY: number;
};

type FitCandidate = {
  orientation: SheetOrientation;
  paperWidthMm: number;
  paperHeightMm: number;
  cols: number;
  rows: number;
  count: number;
};

function fitPhotos(
  paperWidthMm: number,
  paperHeightMm: number,
  photoWidthMm: number,
  photoHeightMm: number,
  orientation: SheetOrientation,
): FitCandidate | null {
  const usableWidth = paperWidthMm - SHEET_MARGIN_MM * 2;
  const usableHeight = paperHeightMm - SHEET_MARGIN_MM * 2;

  if (
    usableWidth < photoWidthMm ||
    usableHeight < photoHeightMm ||
    photoWidthMm <= 0 ||
    photoHeightMm <= 0
  ) {
    return null;
  }

  const cols = Math.floor((usableWidth + SHEET_GAP_MM) / (photoWidthMm + SHEET_GAP_MM));
  const rows = Math.floor((usableHeight + SHEET_GAP_MM) / (photoHeightMm + SHEET_GAP_MM));

  if (cols < 1 || rows < 1) return null;

  return {
    orientation,
    paperWidthMm,
    paperHeightMm,
    cols,
    rows,
    count: cols * rows,
  };
}

/**
 * Susun salinan pasfoto pada kertas dengan orientasi yang menghasilkan salinan
 * terbanyak. Jika tidak ada yang muat, `count` bernilai 0.
 */
export function computeSheetLayout(
  paper: SheetPaper,
  photoWidthMm: number,
  photoHeightMm: number,
  dpi = PASFOTO_DPI,
): SheetLayout {
  const portrait = fitPhotos(
    paper.widthMm,
    paper.heightMm,
    photoWidthMm,
    photoHeightMm,
    "portrait",
  );
  const landscape = fitPhotos(
    paper.heightMm,
    paper.widthMm,
    photoWidthMm,
    photoHeightMm,
    "landscape",
  );

  let best: FitCandidate | null = null;
  if (portrait && landscape) {
    best = landscape.count > portrait.count ? landscape : portrait;
  } else {
    best = portrait ?? landscape;
  }

  const paperWidthMm = best?.paperWidthMm ?? paper.widthMm;
  const paperHeightMm = best?.paperHeightMm ?? paper.heightMm;
  const pageWidthPx = mmToPixels(paperWidthMm, dpi);
  const pageHeightPx = mmToPixels(paperHeightMm, dpi);
  const cellWidthPx = mmToPixels(photoWidthMm, dpi);
  const cellHeightPx = mmToPixels(photoHeightMm, dpi);
  const marginPx = mmToPixels(SHEET_MARGIN_MM, dpi);
  const gapPx = mmToPixels(SHEET_GAP_MM, dpi);

  if (!best) {
    return {
      paper,
      orientation: "portrait",
      pageWidthPx,
      pageHeightPx,
      cellWidthPx,
      cellHeightPx,
      marginPx,
      gapPx,
      cols: 0,
      rows: 0,
      count: 0,
      offsetX: 0,
      offsetY: 0,
    };
  }

  const gridWidth = best.cols * cellWidthPx + (best.cols - 1) * gapPx;
  const gridHeight = best.rows * cellHeightPx + (best.rows - 1) * gapPx;

  return {
    paper,
    orientation: best.orientation,
    pageWidthPx,
    pageHeightPx,
    cellWidthPx,
    cellHeightPx,
    marginPx,
    gapPx,
    cols: best.cols,
    rows: best.rows,
    count: best.count,
    offsetX: Math.max(marginPx, Math.round((pageWidthPx - gridWidth) / 2)),
    offsetY: Math.max(marginPx, Math.round((pageHeightPx - gridHeight) / 2)),
  };
}
