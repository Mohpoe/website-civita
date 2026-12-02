import type { PDFDocument, PDFPage } from "pdf-lib";

/**
 * Ukuran kertas dalam satuan poin (1 pt = 1/72 inci), sesuai standar PDF.
 */
export const PAGE_SIZES = {
  a4: { width: 595.28, height: 841.89 },
  letter: { width: 612, height: 792 },
} as const;

export type PageSizeMode =
  | "original"
  | "a4-portrait"
  | "a4-landscape"
  | "letter-portrait"
  | "letter-landscape"
  | "follow-first";

export const PAGE_SIZE_OPTIONS: ReadonlyArray<{
  value: PageSizeMode;
  label: string;
}> = [
  { value: "original", label: "Asli (ukuran tiap halaman)" },
  { value: "a4-portrait", label: "Seragam A4 — Portrait" },
  { value: "a4-landscape", label: "Seragam A4 — Landscape" },
  { value: "letter-portrait", label: "Seragam Letter — Portrait" },
  { value: "letter-landscape", label: "Seragam Letter — Landscape" },
  { value: "follow-first", label: "Seragam — ikuti halaman pertama" },
];

export type PageDimensions = { width: number; height: number };

type TransformationMatrix = [number, number, number, number, number, number];

type PageLayout = {
  /** Matriks untuk memutar konten agar tampil tegak (mengikuti atribut /Rotate). */
  matrix: TransformationMatrix;
  /** Lebar/tinggi visual setelah rotasi diterapkan. */
  width: number;
  height: number;
};

/**
 * Tentukan ukuran target halaman. `null` berarti pertahankan ukuran asli.
 *
 * Untuk mode `follow-first`, pemanggil wajib mengirim ukuran halaman pertama
 * yang akan muncul di hasil. Bila tidak tersedia, dipakai A4 portrait.
 */
export function getTargetPageSize(
  mode: PageSizeMode,
  firstPageSize?: PageDimensions,
): [number, number] | null {
  switch (mode) {
    case "original":
      return null;
    case "a4-portrait":
      return [PAGE_SIZES.a4.width, PAGE_SIZES.a4.height];
    case "a4-landscape":
      return [PAGE_SIZES.a4.height, PAGE_SIZES.a4.width];
    case "letter-portrait":
      return [PAGE_SIZES.letter.width, PAGE_SIZES.letter.height];
    case "letter-landscape":
      return [PAGE_SIZES.letter.height, PAGE_SIZES.letter.width];
    case "follow-first":
      return firstPageSize
        ? [firstPageSize.width, firstPageSize.height]
        : [PAGE_SIZES.a4.width, PAGE_SIZES.a4.height];
  }
}

/**
 * Hitung matriks rotasi dan dimensi visual halaman.
 *
 * `embedPdf`/`embedPages` tidak menerapkan atribut `/Rotate`, jadi rotasi perlu
 * "dibakar" lewat matriks agar halaman hasil tidak tampil miring.
 */
function getPageLayout(page: PDFPage): PageLayout {
  const { width, height } = page.getSize();
  const angle = ((page.getRotation().angle % 360) + 360) % 360;

  switch (angle) {
    case 90:
      return {
        matrix: [0, -1, 1, 0, 0, width],
        width: height,
        height: width,
      };
    case 180:
      return {
        matrix: [-1, 0, 0, -1, width, height],
        width,
        height,
      };
    case 270:
      return {
        matrix: [0, 1, -1, 0, height, 0],
        width: height,
        height: width,
      };
    default:
      return {
        matrix: [1, 0, 0, 1, 0, 0],
        width,
        height,
      };
  }
}

/**
 * Ukuran visual halaman setelah atribut `/Rotate` diterapkan.
 */
export function getVisualPageSize(page: PDFPage): PageDimensions {
  const layout = getPageLayout(page);
  return { width: layout.width, height: layout.height };
}

/**
 * Tambahkan halaman dari `sourceDoc` ke `targetDoc`.
 *
 * - Mode `original`: halaman disalin apa adanya (ukuran tiap halaman tetap).
 * - Mode seragam: setiap halaman ditanam sebagai Form XObject (tetap vektor dan
 *   teks tetap bisa dicari), lalu digambar ulang pas di tengah ukuran target
 *   tanpa mengubah proporsi.
 */
export async function appendPagesWithSize(
  targetDoc: PDFDocument,
  sourceDoc: PDFDocument,
  indices: number[],
  mode: PageSizeMode,
  firstPageSize?: PageDimensions,
): Promise<void> {
  if (indices.length === 0) return;

  const target = getTargetPageSize(mode, firstPageSize);

  if (!target) {
    const copiedPages = await targetDoc.copyPages(sourceDoc, indices);
    copiedPages.forEach((page) => targetDoc.addPage(page));
    return;
  }

  const sourcePages = indices.map((index) => sourceDoc.getPage(index));
  const layouts = sourcePages.map(getPageLayout);

  const embeddedPages = await targetDoc.embedPages(
    sourcePages,
    undefined,
    layouts.map((layout) => layout.matrix),
  );

  layouts.forEach((layout, index) => {
    const [targetWidth, targetHeight] = target;
    const scale = Math.min(
      targetWidth / layout.width,
      targetHeight / layout.height,
    );

    const page = targetDoc.addPage(target);
    page.drawPage(embeddedPages[index], {
      x: (targetWidth - layout.width * scale) / 2,
      y: (targetHeight - layout.height * scale) / 2,
      xScale: scale,
      yScale: scale,
    });
  });
}
