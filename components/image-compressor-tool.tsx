"use client";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Slider } from "@/components/ui/slider";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "@/components/ui/toast";
import { cn } from "cn";
import { fileDropActiveClass, useFileDrop } from "@/lib/use-file-drop";
import { usePdfToolLimits } from "@/components/pdf-tool-limits-provider";
import JSZip from "jszip";
import {
  DownloadIcon,
  ImageDownIcon,
  InfoIcon,
  PlusIcon,
  RefreshCwIcon,
  Trash2Icon,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";

const MIN_QUALITY = 10;

const ACCEPTED_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
const ACCEPTED_EXTENSIONS = [".jpg", ".jpeg", ".png", ".webp"];

type OutputFormat = "original" | "jpeg" | "png" | "webp";
type ResizeMode = "original" | "percent" | "dimensions";

interface CompressedResult {
  blob: Blob;
  url: string;
  filename: string;
  width: number;
  height: number;
  size: number;
  note?: string;
}

interface ImageItem {
  id: string;
  file: File;
  previewUrl: string;
  width: number;
  height: number;
  format: OutputFormat;
  resizeMode: ResizeMode;
  percent: number;
  boxWidth: number;
  boxHeight: number;
  quality: number;
  result: CompressedResult | null;
  error?: string;
}

interface DecodedImage {
  image: CanvasImageSource;
  width: number;
  height: number;
  dispose: () => void;
}

function formatBytes(bytes: number): string {
  if (!bytes) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / Math.pow(1024, index);
  return `${value.toFixed(index === 0 ? 0 : 2)} ${units[index]}`;
}

function normalizeMime(mime: string): string {
  const normalized = mime.toLowerCase();
  return normalized === "image/jpg" ? "image/jpeg" : normalized;
}

function resolveOutput(format: OutputFormat, sourceType: string): { mime: string; ext: string } {
  if (format === "jpeg") return { mime: "image/jpeg", ext: "jpg" };
  if (format === "png") return { mime: "image/png", ext: "png" };
  if (format === "webp") return { mime: "image/webp", ext: "webp" };

  const source = normalizeMime(sourceType);
  if (source.includes("png")) return { mime: "image/png", ext: "png" };
  if (source.includes("webp")) return { mime: "image/webp", ext: "webp" };
  return { mime: "image/jpeg", ext: "jpg" };
}

function extensionFromMime(mime: string, fallback: string): string {
  const normalized = normalizeMime(mime);
  if (normalized === "image/jpeg") return "jpg";
  if (normalized === "image/png") return "png";
  if (normalized === "image/webp") return "webp";
  return fallback;
}

function canvasToBlob(canvas: HTMLCanvasElement, mime: string, quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error("Gagal mengompres gambar."));
      },
      mime,
      quality,
    );
  });
}

async function decodeImage(source: Blob): Promise<DecodedImage> {
  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(source);
      return {
        image: bitmap,
        width: bitmap.width,
        height: bitmap.height,
        dispose: () => bitmap.close(),
      };
    } catch {
      // Jatuh ke jalur HTMLImageElement di bawah.
    }
  }

  const url = URL.createObjectURL(source);
  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const element = new window.Image();
      element.onload = () => resolve(element);
      element.onerror = () => reject(new Error("Gagal membaca gambar."));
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
 * Hitung dimensi hasil kompresi. Mode "dimensions" mengecilkan gambar agar
 * muat di dalam kotak tanpa mengubah rasio dan tanpa memperbesar gambar.
 */
function computeTargetSize(item: ImageItem, sourceWidth: number, sourceHeight: number) {
  if (item.resizeMode === "percent") {
    const percent = Math.min(100, Math.max(1, item.percent));
    return {
      width: Math.max(1, Math.round((sourceWidth * percent) / 100)),
      height: Math.max(1, Math.round((sourceHeight * percent) / 100)),
    };
  }

  if (item.resizeMode === "dimensions") {
    const maxWidth = item.boxWidth > 0 ? item.boxWidth : Number.POSITIVE_INFINITY;
    const maxHeight = item.boxHeight > 0 ? item.boxHeight : Number.POSITIVE_INFINITY;
    const scale = Math.min(maxWidth / sourceWidth, maxHeight / sourceHeight, 1);

    if (!Number.isFinite(scale) || scale >= 1) {
      return { width: sourceWidth, height: sourceHeight };
    }

    return {
      width: Math.max(1, Math.round(sourceWidth * scale)),
      height: Math.max(1, Math.round(sourceHeight * scale)),
    };
  }

  return { width: sourceWidth, height: sourceHeight };
}

async function compressImage(item: ImageItem): Promise<CompressedResult> {
  const decoded = await decodeImage(item.file);

  try {
    const target = computeTargetSize(item, decoded.width, decoded.height);
    const requested = resolveOutput(item.format, item.file.type);

    const canvas = document.createElement("canvas");
    canvas.width = target.width;
    canvas.height = target.height;

    const context = canvas.getContext("2d");
    if (!context) throw new Error("Canvas tidak tersedia di peramban ini.");

    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = "high";

    // JPEG tidak mendukung transparansi; isi latar putih agar area transparan
    // tidak berubah menjadi hitam.
    if (requested.mime === "image/jpeg") {
      context.fillStyle = "#ffffff";
      context.fillRect(0, 0, target.width, target.height);
    }

    context.drawImage(decoded.image, 0, 0, target.width, target.height);

    const quality =
      requested.mime === "image/png"
        ? undefined
        : Math.min(1, Math.max(0.1, item.quality / 100));

    const blob = await canvasToBlob(canvas, requested.mime, quality);
    const actualMime = normalizeMime(blob.type || requested.mime);
    const ext = extensionFromMime(actualMime, requested.ext);
    const base = item.file.name.replace(/\.[^/.]+$/, "") || "gambar";

    let finalBlob = blob;
    let note: string | undefined;

    const sameMime = normalizeMime(item.file.type) === actualMime;
    const sameSize = target.width === decoded.width && target.height === decoded.height;

    // Kalau hasil re-encode ternyata lebih besar dari file asli (mis. PNG yang
    // sudah optimal), pakai file asli agar pengguna tidak mendapat file bengkak.
    if (blob.size >= item.file.size && sameMime && sameSize) {
      finalBlob = item.file;
      note = "File asli sudah lebih kecil";
    }

    return {
      blob: finalBlob,
      url: URL.createObjectURL(finalBlob),
      filename: `${base}-kompres.${ext}`,
      width: target.width,
      height: target.height,
      size: finalBlob.size,
      note,
    };
  } finally {
    decoded.dispose();
  }
}

function qualityLabel(quality: number): string {
  if (quality <= 40) return "Kompres tinggi";
  if (quality <= 70) return "Seimbang";
  return "Kualitas tinggi";
}

interface ResizeInputsProps {
  mode: ResizeMode;
  percent: number;
  boxWidth: number;
  boxHeight: number;
  onChange: (patch: Partial<Pick<ImageItem, "percent" | "boxWidth" | "boxHeight">>) => void;
}

function ResizeInputs({ mode, percent, boxWidth, boxHeight, onChange }: ResizeInputsProps) {
  if (mode === "original") return null;

  if (mode === "percent") {
    return (
      <div className="flex items-center gap-2">
        <Input
          type="number"
          min={1}
          max={100}
          value={percent}
          onChange={(event) => onChange({ percent: Number(event.target.value) || 0 })}
          className="h-8 w-20"
          aria-label="Skala persen"
        />
        <span className="text-xs text-muted-foreground">% dari ukuran asli</span>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <Input
        type="number"
        min={1}
        placeholder="Lebar"
        value={boxWidth || ""}
        onChange={(event) => onChange({ boxWidth: Number(event.target.value) || 0 })}
        className="h-8 w-24"
        aria-label="Lebar maksimal"
      />
      <span className="text-xs text-muted-foreground">×</span>
      <Input
        type="number"
        min={1}
        placeholder="Tinggi"
        value={boxHeight || ""}
        onChange={(event) => onChange({ boxHeight: Number(event.target.value) || 0 })}
        className="h-8 w-24"
        aria-label="Tinggi maksimal"
      />
      <span className="text-xs text-muted-foreground">px maks.</span>
    </div>
  );
}

interface ImageRowProps {
  item: ImageItem;
  onUpdate: (id: string, patch: Partial<ImageItem>) => void;
  onRemove: (id: string) => void;
  onDownload: (item: ImageItem) => void;
}

function ImageRow({ item, onUpdate, onRemove, onDownload }: ImageRowProps) {
  const output = resolveOutput(item.format, item.file.type);
  const isLossless = output.mime === "image/png";

  const saved = item.result ? item.file.size - item.result.size : 0;
  const savedPercent =
    item.result && item.file.size > 0 ? Math.round((saved / item.file.size) * 100) : 0;

  return (
    <div className="space-y-3 rounded-lg border-2 border-ink/15 bg-paper p-3">
      <div className="flex items-start gap-3">
        <div className="h-14 w-14 shrink-0 overflow-hidden rounded-md border border-ink/15 bg-muted">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={item.previewUrl} alt={item.file.name} className="h-full w-full object-cover" />
        </div>

        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-ink">{item.file.name}</p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {formatBytes(item.file.size)}
            {item.width > 0 && item.height > 0
              ? ` · ${item.width} × ${item.height} px`
              : ""}
          </p>
        </div>

        <Button
          type="button"
          variant="destructive"
          size="icon-sm"
          onClick={() => onRemove(item.id)}
          aria-label={`Hapus ${item.file.name}`}
          title="Hapus"
        >
          <Trash2Icon className="h-4 w-4" />
        </Button>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="flex flex-col gap-1.5">
          <span className="text-[11px] font-medium text-muted-foreground">Format output</span>
          <Select
            value={item.format}
            items={[
              { value: "original", label: "Asli" },
              { value: "jpeg", label: "JPG" },
              { value: "png", label: "PNG" },
              { value: "webp", label: "WebP" },
            ]}
            onValueChange={(value) =>
              onUpdate(item.id, { format: (value ?? "original") as OutputFormat })
            }
          >
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="original">Asli</SelectItem>
              <SelectItem value="jpeg">JPG</SelectItem>
              <SelectItem value="png">PNG</SelectItem>
              <SelectItem value="webp">WebP</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-col gap-1.5">
          <span className="text-[11px] font-medium text-muted-foreground">Ukuran</span>
          <Select
            value={item.resizeMode}
            items={[
              { value: "original", label: "Ukuran asli" },
              { value: "percent", label: "Skala persen" },
              { value: "dimensions", label: "Lebar × tinggi" },
            ]}
            onValueChange={(value) =>
              onUpdate(item.id, { resizeMode: (value ?? "original") as ResizeMode })
            }
          >
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="original">Ukuran asli</SelectItem>
              <SelectItem value="percent">Skala persen</SelectItem>
              <SelectItem value="dimensions">Lebar × tinggi</SelectItem>
            </SelectContent>
          </Select>
          <ResizeInputs
            mode={item.resizeMode}
            percent={item.percent}
            boxWidth={item.boxWidth}
            boxHeight={item.boxHeight}
            onChange={(patch) => onUpdate(item.id, patch)}
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-muted-foreground">
              Kualitas {isLossless ? "" : `${item.quality}%`}
            </span>
            {!isLossless && (
              <span className="text-[10px] text-muted-foreground">{qualityLabel(item.quality)}</span>
            )}
          </div>
          <Slider
            value={[item.quality]}
            min={MIN_QUALITY}
            max={100}
            step={5}
            disabled={isLossless}
            onValueChange={(value) =>
              onUpdate(item.id, { quality: Array.isArray(value) ? value[0] : Number(value) })
            }
            className={cn(isLossless && "opacity-50")}
          />
          {isLossless && (
            <p className="text-[10px] leading-snug text-muted-foreground">
              PNG lossless — perkecil lewat ukuran atau pilih WebP/JPG.
            </p>
          )}
        </div>
      </div>

      {item.error && <p className="text-xs text-destructive">{item.error}</p>}

      {item.result && (
        <div className="flex flex-wrap items-center gap-3 rounded-md border border-ink/15 bg-paper-2/60 p-2.5">
          <div className="min-w-0 flex-1 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold text-ink">{formatBytes(item.result.size)}</span>
              <span className="text-muted-foreground">dari {formatBytes(item.file.size)}</span>
              {saved > 0 && (
                <span className="rounded-full bg-sage px-2 py-0.5 text-[11px] font-semibold text-on-accent">
                  −{savedPercent}%
                </span>
              )}
              {saved === 0 && (
                <span className="rounded-full bg-paper-2 px-2 py-0.5 text-[11px] font-semibold text-ink-soft">
                  sama
                </span>
              )}
              {saved < 0 && (
                <span className="rounded-full bg-coral px-2 py-0.5 text-[11px] font-semibold text-on-accent">
                  +{Math.abs(savedPercent)}%
                </span>
              )}
            </div>
            <div className="mt-0.5 text-[11px] text-muted-foreground">
              {item.result.width} × {item.result.height} px
              {item.result.note ? ` · ${item.result.note}` : ""}
            </div>
          </div>
          <Button type="button" size="sm" variant="outline" onClick={() => onDownload(item)}>
            <DownloadIcon className="h-3.5 w-3.5" />
            Unduh
          </Button>
        </div>
      )}
    </div>
  );
}

export default function ImageCompressorTool() {
  const limits = usePdfToolLimits();
  const maxFileBytes = limits.maxImageMb * 1024 * 1024;
  const [items, setItems] = useState<ImageItem[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [processedCount, setProcessedCount] = useState(0);

  const [globalFormat, setGlobalFormat] = useState<OutputFormat>("original");
  const [globalResizeMode, setGlobalResizeMode] = useState<ResizeMode>("original");
  const [globalPercent, setGlobalPercent] = useState(100);
  const [globalWidth, setGlobalWidth] = useState(0);
  const [globalHeight, setGlobalHeight] = useState(0);
  const [globalQuality, setGlobalQuality] = useState(80);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const { isDragging, handlers } = useFileDrop(fileInputRef, {
    multiple: true,
    disabled: isProcessing,
  });
  const itemsRef = useRef<ImageItem[]>([]);

  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

  useEffect(() => {
    return () => {
      itemsRef.current.forEach((item) => {
        URL.revokeObjectURL(item.previewUrl);
        if (item.result) URL.revokeObjectURL(item.result.url);
      });
    };
  }, []);

  const updateItem = (id: string, patch: Partial<ImageItem>) => {
    setItems((previous) =>
      previous.map((item) => {
        if (item.id !== id) return item;
        if (item.result) URL.revokeObjectURL(item.result.url);
        return { ...item, ...patch, result: null, error: undefined };
      }),
    );
  };

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (selected.length === 0) return;

    if (items.length + selected.length > limits.maxFiles) {
      toast.add({
        type: "error",
        description: `Maksimal ${limits.maxFiles} gambar per proses. Sudah ada ${items.length} gambar.`,
        priority: "high",
      });
      return;
    }

    const accepted: ImageItem[] = [];

    for (const file of selected) {
      const isValidType =
        ACCEPTED_TYPES.includes(file.type.toLowerCase()) ||
        ACCEPTED_EXTENSIONS.some((extension) => file.name.toLowerCase().endsWith(extension));

      if (!isValidType) {
        toast.add({
          type: "error",
          description: `"${file.name}" bukan gambar yang didukung (JPG, PNG, atau WebP).`,
          priority: "high",
        });
        continue;
      }

      if (file.size > maxFileBytes) {
        toast.add({
          type: "error",
          description: `"${file.name}" melebihi ${limits.maxImageMb} MB.`,
          priority: "high",
        });
        continue;
      }

      let dimensions = { width: 0, height: 0 };
      try {
        const decoded = await decodeImage(file);
        dimensions = { width: decoded.width, height: decoded.height };
        decoded.dispose();
      } catch {
        // Biarkan 0; kompresi tetap mencoba membaca ulang saat diproses.
      }

      accepted.push({
        id:
          typeof crypto !== "undefined" && "randomUUID" in crypto
            ? crypto.randomUUID()
            : `${Date.now()}-${Math.random().toString(36).slice(2)}`,
        file,
        previewUrl: URL.createObjectURL(file),
        width: dimensions.width,
        height: dimensions.height,
        format: globalFormat,
        resizeMode: globalResizeMode,
        percent: globalPercent,
        boxWidth: globalWidth,
        boxHeight: globalHeight,
        quality: globalQuality,
        result: null,
      });
    }

    if (accepted.length > 0) {
      setItems((previous) => [...previous, ...accepted]);
    }
  };

  const handleRemove = (id: string) => {
    setItems((previous) => {
      const item = previous.find((entry) => entry.id === id);
      if (item) {
        URL.revokeObjectURL(item.previewUrl);
        if (item.result) URL.revokeObjectURL(item.result.url);
      }
      return previous.filter((entry) => entry.id !== id);
    });
  };

  const handleApplyToAll = () => {
    setItems((previous) =>
      previous.map((item) => {
        if (item.result) URL.revokeObjectURL(item.result.url);
        return {
          ...item,
          format: globalFormat,
          resizeMode: globalResizeMode,
          percent: globalPercent,
          boxWidth: globalWidth,
          boxHeight: globalHeight,
          quality: globalQuality,
          result: null,
          error: undefined,
        };
      }),
    );
    toast.add({
      type: "info",
      description: "Pengaturan diterapkan ke semua gambar.",
    });
  };

  const handleCompress = async () => {
    if (items.length === 0) {
      toast.add({
        type: "error",
        description: "Pilih minimal satu gambar untuk dikompres.",
        priority: "high",
      });
      return;
    }

    setIsProcessing(true);
    setProcessedCount(0);

    setItems((previous) =>
      previous.map((item) => {
        if (item.result) URL.revokeObjectURL(item.result.url);
        return { ...item, result: null, error: undefined };
      }),
    );

    let successCount = 0;

    for (let index = 0; index < items.length; index += 1) {
      const item = items[index];

      try {
        const result = await compressImage(item);
        successCount += 1;
        setItems((previous) =>
          previous.map((entry) => (entry.id === item.id ? { ...entry, result } : entry)),
        );
      } catch (error) {
        console.error(error);
        setItems((previous) =>
          previous.map((entry) =>
            entry.id === item.id
              ? { ...entry, error: "Gagal mengompres gambar ini." }
              : entry,
          ),
        );
      }

      setProcessedCount(index + 1);
    }

    setIsProcessing(false);

    if (successCount > 0) {
      toast.add({
        type: "success",
        description: `${successCount} gambar berhasil dikompres.`,
      });
    } else {
      toast.add({
        type: "error",
        description: "Tidak ada gambar yang berhasil dikompres.",
        priority: "high",
      });
    }
  };

  const handleDownloadSingle = (item: ImageItem) => {
    if (!item.result) return;

    const anchor = document.createElement("a");
    anchor.href = item.result.url;
    anchor.download = item.result.filename;
    document.body.appendChild(anchor);
    anchor.click();
    window.setTimeout(() => anchor.remove(), 2_000);
  };

  const handleDownloadAll = async () => {
    const completed = items.filter((item) => item.result);
    if (completed.length === 0) return;

    try {
      const zip = new JSZip();
      const usedNames = new Set<string>();

      for (const item of completed) {
        if (!item.result) continue;

        let filename = item.result.filename;
        let counter = 2;
        while (usedNames.has(filename.toLowerCase())) {
          filename = item.result.filename.replace(/(\.[^.]+)$/, `-${counter}$1`);
          counter += 1;
        }
        usedNames.add(filename.toLowerCase());
        zip.file(filename, item.result.blob);
      }

      const zipBlob = await zip.generateAsync({ type: "blob" });
      const url = URL.createObjectURL(zipBlob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "gambar-kompres.zip";
      document.body.appendChild(anchor);
      anchor.click();

      // Biarkan anchor & blob URL sebentar agar browser sempat memulai unduhan.
      window.setTimeout(() => anchor.remove(), 2_000);
      window.setTimeout(() => URL.revokeObjectURL(url), 30_000);

      toast.add({
        type: "success",
        description: "Semua gambar berhasil diunduh dalam satu ZIP.",
      });
    } catch (error) {
      console.error(error);
      toast.add({
        type: "error",
        description: "Gagal membuat file ZIP.",
        priority: "high",
      });
    }
  };

  const handleReset = () => {
    items.forEach((item) => {
      URL.revokeObjectURL(item.previewUrl);
      if (item.result) URL.revokeObjectURL(item.result.url);
    });
    setItems([]);
    setProcessedCount(0);
    setGlobalFormat("original");
    setGlobalResizeMode("original");
    setGlobalPercent(100);
    setGlobalWidth(0);
    setGlobalHeight(0);
    setGlobalQuality(80);
  };

  const completedCount = items.filter((item) => item.result).length;

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-muted-foreground">
          Maksimal {limits.maxFiles} gambar, {limits.maxImageMb} MB per file. Semua diproses di perangkat Anda.
        </p>
        <Button
          type="button"
          variant="outline"
          onClick={handleReset}
          disabled={items.length === 0 || isProcessing}
          className="w-full sm:w-auto"
        >
          <RefreshCwIcon className="h-4 w-4" />
          Reset
        </Button>
      </div>

      <Separator />

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-normal">Pilih Gambar</CardTitle>
          <CardDescription>
            {items.length} / {limits.maxFiles} file
          </CardDescription>
        </CardHeader>
        <CardContent>
          <label
            {...handlers}
            className={cn(
              "flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed py-6 text-center transition-colors sm:gap-3 sm:py-8 md:py-10",
              fileDropActiveClass(isDragging),
            )}
            onClick={() => fileInputRef.current?.click()}
          >
            <PlusIcon className="h-7 w-7 text-muted-foreground sm:h-8 sm:w-8" />
            <span className="text-sm font-medium text-foreground">
              {isDragging ? "Lepaskan file di sini" : "Seret file ke sini, atau klik untuk memilih"}
            </span>
            <span className="text-xs text-muted-foreground">
              {isDragging
                ? "Gambar akan langsung ditambahkan ke daftar"
                : `JPG, PNG, WebP • Maksimal ${limits.maxImageMb} MB per file`}
            </span>
            <Input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/jpg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
              multiple
              className="sr-only"
              onChange={handleFileSelect}
            />
          </label>
        </CardContent>
      </Card>

      {items.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-normal">Atur Semua Sekaligus</CardTitle>
            <CardDescription>
              Atur format, ukuran, dan kualitas, lalu terapkan ke seluruh gambar.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="flex flex-col gap-1.5">
                <span className="text-[11px] font-medium text-muted-foreground">Format output</span>
                <Select
                  value={globalFormat}
                  items={[
                    { value: "original", label: "Asli" },
                    { value: "jpeg", label: "JPG" },
                    { value: "png", label: "PNG" },
                    { value: "webp", label: "WebP (paling kecil)" },
                  ]}
                  onValueChange={(value) => setGlobalFormat((value ?? "original") as OutputFormat)}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="original">Asli</SelectItem>
                    <SelectItem value="jpeg">JPG</SelectItem>
                    <SelectItem value="png">PNG</SelectItem>
                    <SelectItem value="webp">WebP (paling kecil)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex flex-col gap-1.5">
                <span className="text-[11px] font-medium text-muted-foreground">Ukuran</span>
                <Select
                  value={globalResizeMode}
                  items={[
                    { value: "original", label: "Ukuran asli" },
                    { value: "percent", label: "Skala persen" },
                    { value: "dimensions", label: "Lebar × tinggi" },
                  ]}
                  onValueChange={(value) =>
                    setGlobalResizeMode((value ?? "original") as ResizeMode)
                  }
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="original">Ukuran asli</SelectItem>
                    <SelectItem value="percent">Skala persen</SelectItem>
                    <SelectItem value="dimensions">Lebar × tinggi</SelectItem>
                  </SelectContent>
                </Select>
                <ResizeInputs
                  mode={globalResizeMode}
                  percent={globalPercent}
                  boxWidth={globalWidth}
                  boxHeight={globalHeight}
                  onChange={(patch) => {
                    if (patch.percent !== undefined) setGlobalPercent(patch.percent);
                    if (patch.boxWidth !== undefined) setGlobalWidth(patch.boxWidth);
                    if (patch.boxHeight !== undefined) setGlobalHeight(patch.boxHeight);
                  }}
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-medium text-muted-foreground">
                    Kualitas {globalFormat === "png" ? "" : `${globalQuality}%`}
                  </span>
                  {globalFormat !== "png" && (
                    <span className="text-[10px] text-muted-foreground">
                      {qualityLabel(globalQuality)}
                    </span>
                  )}
                </div>
                <Slider
                  value={[globalQuality]}
                  min={MIN_QUALITY}
                  max={100}
                  step={5}
                  disabled={globalFormat === "png"}
                  onValueChange={(value) =>
                    setGlobalQuality(Array.isArray(value) ? value[0] : Number(value))
                  }
                  className={cn(globalFormat === "png" && "opacity-50")}
                />
                {globalFormat === "png" && (
                  <p className="text-[10px] leading-snug text-muted-foreground">
                    PNG lossless — kualitas tidak berpengaruh.
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 rounded-md bg-muted/50 p-3 text-xs text-muted-foreground">
              <InfoIcon className="h-4 w-4 shrink-0" />
              <p>
                Gambar di-encode ulang secara nyata. WebP + kualitas lebih rendah + ukuran
                diperkecil memberi hasil paling kecil.
              </p>
            </div>

            <Button type="button" variant="outline" onClick={handleApplyToAll} className="w-full sm:w-auto">
              Terapkan ke semua gambar
            </Button>
          </CardContent>
        </Card>
      )}

      {items.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-normal">Daftar Gambar</CardTitle>
            <CardDescription>
              Atur format, ukuran, dan kualitas per gambar, lalu jalankan kompresi.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {items.map((item) => (
              <ImageRow
                key={item.id}
                item={item}
                onUpdate={updateItem}
                onRemove={handleRemove}
                onDownload={handleDownloadSingle}
              />
            ))}
          </CardContent>
        </Card>
      )}

      {items.length > 0 && (
        <div className="flex flex-col gap-2 sm:flex-row">
          <Button
            type="button"
            size="lg"
            onClick={handleCompress}
            disabled={isProcessing}
            className="w-full sm:flex-1"
          >
            <ImageDownIcon className="h-4 w-4" />
            {isProcessing
              ? `Mengompres ${processedCount}/${items.length}...`
              : `Kompres ${items.length} Gambar`}
          </Button>
          <Button
            type="button"
            size="lg"
            variant="outline"
            onClick={handleDownloadAll}
            disabled={isProcessing || completedCount === 0}
            className="w-full sm:w-auto"
          >
            <DownloadIcon className="h-4 w-4" />
            Unduh Semua (ZIP)
          </Button>
        </div>
      )}
    </div>
  );
}
