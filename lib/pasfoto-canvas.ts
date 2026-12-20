/**
 * Operasi foto pasfoto yang sepenuhnya berjalan di browser memakai Canvas.
 * Tidak ada fungsi di modul ini yang mengirim data ke jaringan.
 */

import {
  PASFOTO_DPI,
  computeSheetLayout,
  getPhotoPixelSize,
  type PhotoSizeSpec,
  type SheetLayout,
  type SheetPaper,
} from "@/lib/pasfoto-sizes";

export const MAX_PHOTO_FILE_BYTES = 25 * 1024 * 1024;
export const MAX_WORKING_DIMENSION = 4096;
export const MIN_ZOOM = 1;
export const MAX_ZOOM = 4;

export const ACCEPTED_PHOTO_TYPES = [
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
] as const;

const ACCEPTED_PHOTO_EXTENSIONS = [".jpg", ".jpeg", ".png", ".webp"];

export type PhotoExportFormat = "jpeg" | "png";

export type DecodedPhoto = {
  canvas: HTMLCanvasElement;
  width: number;
  height: number;
  fileName: string;
};

export type CropState = {
  focusX: number;
  focusY: number;
  zoom: number;
};

export type CropRect = {
  x: number;
  y: number;
  width: number;
  height: number;
};

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function clampZoom(zoom: number): number {
  return clamp(zoom, MIN_ZOOM, MAX_ZOOM);
}

/** Cek tipe/ekstensi file sebelum didecode. */
export function validatePhotoFile(file: File): string | null {
  const type = file.type.toLowerCase();
  const lowerName = file.name.toLowerCase();
  const extension = lowerName.slice(lowerName.lastIndexOf("."));

  const typeOk =
    type === ""
      ? ACCEPTED_PHOTO_EXTENSIONS.includes(extension)
      : (ACCEPTED_PHOTO_TYPES as readonly string[]).includes(type);

  if (!typeOk) {
    return "Format tidak didukung. Gunakan foto JPG, PNG, atau WebP.";
  }

  if (file.size > MAX_PHOTO_FILE_BYTES) {
    return "Ukuran foto terlalu besar. Maksimal 25 MB.";
  }

  return null;
}

type DecodedSource = {
  image: CanvasImageSource;
  width: number;
  height: number;
  dispose: () => void;
};

async function decodeSource(blob: Blob): Promise<DecodedSource> {
  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(blob, {
        imageOrientation: "from-image",
      });
      return {
        image: bitmap,
        width: bitmap.width,
        height: bitmap.height,
        dispose: () => bitmap.close(),
      };
    } catch {
      // Beberapa browser belum mendukung opsi orientation; coba jalur <img>.
    }
  }

  const url = URL.createObjectURL(blob);
  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const element = new window.Image();
      element.onload = () => resolve(element);
      element.onerror = () => reject(new Error("Foto tidak bisa dibaca."));
      element.src = url;
    });

    return {
      image,
      width: image.naturalWidth,
      height: image.naturalHeight,
      dispose: () => URL.revokeObjectURL(url),
    };
  } catch (error) {
    URL.revokeObjectURL(url);
    throw error;
  }
}

/**
 * Decode file lalu perkecil ke kanvas kerja agar konsumsi memori aman, terutama
 * untuk foto kamera HP beresolusi besar.
 */
export async function decodePhotoFile(file: File): Promise<DecodedPhoto> {
  const source = await decodeSource(file);

  try {
    if (source.width < 1 || source.height < 1) {
      throw new Error("Ukuran foto tidak valid.");
    }

    const scale = Math.min(
      1,
      MAX_WORKING_DIMENSION / Math.max(source.width, source.height),
    );
    const width = Math.max(1, Math.round(source.width * scale));
    const height = Math.max(1, Math.round(source.height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;

    const context = canvas.getContext("2d");
    if (!context) {
      throw new Error("Canvas tidak tersedia di browser ini.");
    }

    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = "high";
    context.drawImage(source.image, 0, 0, width, height);

    return {
      canvas,
      width,
      height,
      fileName: file.name,
    };
  } finally {
    source.dispose();
  }
}

/** Ukuran area sumber yang terlihat pada zoom saat ini. */
export function getCropViewport(
  sourceWidth: number,
  sourceHeight: number,
  aspect: number,
  zoom: number,
): { width: number; height: number } {
  const safeAspect = aspect > 0 ? aspect : 1;
  const sourceAspect = sourceWidth / sourceHeight;
  let baseWidth: number;
  let baseHeight: number;

  if (sourceAspect > safeAspect) {
    baseHeight = sourceHeight;
    baseWidth = sourceHeight * safeAspect;
  } else {
    baseWidth = sourceWidth;
    baseHeight = sourceWidth / safeAspect;
  }

  const safeZoom = clampZoom(zoom);
  return {
    width: baseWidth / safeZoom,
    height: baseHeight / safeZoom,
  };
}

/** Batasi titik fokus supaya crop tidak pernah keluar dari batas foto. */
export function clampCropFocus(
  sourceWidth: number,
  sourceHeight: number,
  aspect: number,
  zoom: number,
  focusX: number,
  focusY: number,
): { focusX: number; focusY: number } {
  const viewport = getCropViewport(sourceWidth, sourceHeight, aspect, zoom);
  const halfX = viewport.width / sourceWidth / 2;
  const halfY = viewport.height / sourceHeight / 2;

  return {
    focusX: clamp(focusX, halfX, 1 - halfX),
    focusY: clamp(focusY, halfY, 1 - halfY),
  };
}

/** Hitung persegi panjang sumber yang digambar ke kanvas output. */
export function computeCropRect(
  sourceWidth: number,
  sourceHeight: number,
  aspect: number,
  crop: CropState,
): CropRect {
  const zoom = clampZoom(crop.zoom);
  const viewport = getCropViewport(sourceWidth, sourceHeight, aspect, zoom);
  const { focusX, focusY } = clampCropFocus(
    sourceWidth,
    sourceHeight,
    aspect,
    zoom,
    crop.focusX,
    crop.focusY,
  );
  const maxX = sourceWidth - viewport.width;
  const maxY = sourceHeight - viewport.height;

  return {
    x: clamp(focusX * sourceWidth - viewport.width / 2, 0, maxX),
    y: clamp(focusY * sourceHeight - viewport.height / 2, 0, maxY),
    width: viewport.width,
    height: viewport.height,
  };
}

function drawCropped(
  context: CanvasRenderingContext2D,
  photo: DecodedPhoto,
  destinationWidth: number,
  destinationHeight: number,
  crop: CropRect,
  destinationX = 0,
  destinationY = 0,
): void {
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = "high";
  context.drawImage(
    photo.canvas,
    crop.x,
    crop.y,
    crop.width,
    crop.height,
    destinationX,
    destinationY,
    destinationWidth,
    destinationHeight,
  );
}

/** Render satu pasfoto pada resolusi target (300 DPI default). */
export function renderSinglePhotoCanvas(
  photo: DecodedPhoto,
  size: PhotoSizeSpec,
  crop: CropState,
  dpi = PASFOTO_DPI,
): HTMLCanvasElement {
  const pixels = getPhotoPixelSize(size.widthMm, size.heightMm, dpi);
  const canvas = document.createElement("canvas");
  canvas.width = pixels.width;
  canvas.height = pixels.height;

  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas tidak tersedia di browser ini.");

  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, canvas.width, canvas.height);

  const aspect = pixels.width / pixels.height;
  const cropRect = computeCropRect(photo.width, photo.height, aspect, crop);
  drawCropped(context, photo, pixels.width, pixels.height, cropRect);

  return canvas;
}

/** Render lembar cetak berisi salinan pasfoto sesuai layout kertas. */
export function renderSheetCanvas(
  photo: DecodedPhoto,
  crop: CropState,
  layout: SheetLayout,
  cutLines: boolean,
): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = layout.pageWidthPx;
  canvas.height = layout.pageHeightPx;

  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas tidak tersedia di browser ini.");

  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, canvas.width, canvas.height);

  if (layout.count < 1) return canvas;

  const aspect = layout.cellWidthPx / layout.cellHeightPx;
  const cropRect = computeCropRect(photo.width, photo.height, aspect, crop);

  for (let row = 0; row < layout.rows; row += 1) {
    for (let col = 0; col < layout.cols; col += 1) {
      const x =
        layout.offsetX + col * (layout.cellWidthPx + layout.gapPx);
      const y =
        layout.offsetY + row * (layout.cellHeightPx + layout.gapPx);

      drawCropped(
        context,
        photo,
        layout.cellWidthPx,
        layout.cellHeightPx,
        cropRect,
        x,
        y,
      );

      if (cutLines) {
        context.strokeStyle = "#c8c8c8";
        context.lineWidth = 1;
        context.strokeRect(
          x + 0.5,
          y + 0.5,
          layout.cellWidthPx - 1,
          layout.cellHeightPx - 1,
        );
      }
    }
  }

  return canvas;
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mime: string,
  quality?: number,
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error("Gagal membuat file gambar."));
      },
      mime,
      quality,
    );
  });
}

/**
 * Sematkan densitas DPI ke header JFIF JPEG agar ukuran fisik saat dicetak
 * tetap sesuai (3×4 cm benar-benar 3×4 cm pada pencetakan actual size).
 */
function patchJpegDpi(bytes: Uint8Array, dpi: number): Uint8Array {
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) return bytes;

  const high = (dpi >> 8) & 0xff;
  const low = dpi & 0xff;
  const copy = new Uint8Array(bytes);

  let offset = 2;
  while (offset + 4 <= copy.length) {
    if (copy[offset] !== 0xff) break;
    const marker = copy[offset + 1];
    if (marker === 0xda || marker === 0xd9) break;

    const length = (copy[offset + 2] << 8) | copy[offset + 3];
    if (length < 2 || offset + 2 + length > copy.length) break;

    const isJfif =
      marker === 0xe0 &&
      length >= 16 &&
      copy[offset + 4] === 0x4a && // J
      copy[offset + 5] === 0x46 && // F
      copy[offset + 6] === 0x49 && // I
      copy[offset + 7] === 0x46 && // F
      copy[offset + 8] === 0x00;

    if (isJfif) {
      copy[offset + 11] = 1; // unit: piksel per inci
      copy[offset + 12] = high;
      copy[offset + 13] = low;
      copy[offset + 14] = high;
      copy[offset + 15] = low;
      return copy;
    }

    offset += 2 + length;
  }

  // Tidak ada APP0 JFIF: sisipkan segmen JFIF baru tepat setelah SOI.
  const jfif = new Uint8Array([
    0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00,
    0x01, 0x01, 0x01, high, low, high, low, 0x00, 0x00,
  ]);
  const result = new Uint8Array(copy.length + jfif.length);
  result.set(copy.subarray(0, 2), 0);
  result.set(jfif, 2);
  result.set(copy.subarray(2), 2 + jfif.length);
  return result;
}

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let index = 0; index < bytes.length; index += 1) {
    crc ^= bytes[index];
    for (let bit = 0; bit < 8; bit += 1) {
      crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

/** Sisipkan chunk pHYs (piksel per meter) ke PNG agar DPI terbaca. */
function patchPngDpi(bytes: Uint8Array, dpi: number): Uint8Array {
  const signature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (bytes.length < 33 || signature.some((value, index) => bytes[index] !== value)) {
    return bytes;
  }

  const pixelsPerMeter = Math.round(dpi / 0.0254);
  const chunk = new Uint8Array(21);
  const view = new DataView(chunk.buffer);
  view.setUint32(0, 9); // panjang data pHYs
  chunk.set([0x70, 0x48, 0x59, 0x73], 4); // "pHYs"
  view.setUint32(8, pixelsPerMeter);
  view.setUint32(12, pixelsPerMeter);
  chunk[16] = 1; // satuan meter
  view.setUint32(17, crc32(chunk.subarray(4, 17)));

  // IHDR selalu chunk pertama dan panjangnya 25 byte termasuk header/CRC.
  const insertAt = 33;
  const result = new Uint8Array(bytes.length + chunk.length);
  result.set(bytes.subarray(0, insertAt), 0);
  result.set(chunk, insertAt);
  result.set(bytes.subarray(insertAt), insertAt + chunk.length);
  return result;
}

function toBlobPart(bytes: Uint8Array): ArrayBuffer {
  return bytes.buffer.slice(
    bytes.byteOffset,
    bytes.byteOffset + bytes.byteLength,
  ) as ArrayBuffer;
}

async function finalizeBlob(
  canvas: HTMLCanvasElement,
  format: PhotoExportFormat,
  dpi: number,
): Promise<Blob> {
  const mime = format === "png" ? "image/png" : "image/jpeg";
  const raw = await canvasToBlob(canvas, mime, format === "png" ? undefined : 0.95);
  const bytes = new Uint8Array(await raw.arrayBuffer());
  const patched =
    format === "png" ? patchPngDpi(bytes, dpi) : patchJpegDpi(bytes, dpi);

  return new Blob([toBlobPart(patched)], { type: mime });
}

export async function exportSinglePhoto(
  photo: DecodedPhoto,
  size: PhotoSizeSpec,
  crop: CropState,
  format: PhotoExportFormat,
  dpi = PASFOTO_DPI,
): Promise<Blob> {
  const canvas = renderSinglePhotoCanvas(photo, size, crop, dpi);
  try {
    return await finalizeBlob(canvas, format, dpi);
  } finally {
    // Lepaskan buffer kanvas besar secepatnya.
    canvas.width = 0;
    canvas.height = 0;
  }
}

export async function exportSheet(
  photo: DecodedPhoto,
  size: PhotoSizeSpec,
  crop: CropState,
  paper: SheetPaper,
  cutLines: boolean,
  format: PhotoExportFormat,
  dpi = PASFOTO_DPI,
): Promise<{ blob: Blob; layout: SheetLayout }> {
  const layout = computeSheetLayout(paper, size.widthMm, size.heightMm, dpi);
  if (layout.count < 1) {
    throw new Error("Ukuran pasfoto terlalu besar untuk kertas yang dipilih.");
  }

  const canvas = renderSheetCanvas(photo, crop, layout, cutLines);
  try {
    const blob = await finalizeBlob(canvas, format, dpi);
    return { blob, layout };
  } finally {
    canvas.width = 0;
    canvas.height = 0;
  }
}

/** Trigger unduhan file lokal tanpa menyentuh server. */
export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.rel = "noopener";
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
