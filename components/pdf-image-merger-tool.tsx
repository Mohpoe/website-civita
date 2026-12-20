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
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { toast } from "@/components/ui/toast";
import {
  PAGE_SIZE_OPTIONS,
  appendPagesWithSize,
  getTargetPageSize,
  getVisualPageSize,
  type PageDimensions,
  type PageSizeMode,
} from "@/lib/pdf-page-size";
import { fileDropActiveClass, useFileDrop } from "@/lib/use-file-drop";
import { usePdfToolLimits } from "@/components/pdf-tool-limits-provider";
import { cn } from "cn";
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  ChevronDownIcon,
  ChevronUpIcon,
  CombineIcon,
  DownloadIcon,
  FileTextIcon,
  GripVerticalIcon,
  InfoIcon,
  PlusIcon,
  RefreshCwIcon,
  Trash2Icon,
} from "lucide-react";
import { PDFDocument, type PDFImage } from "pdf-lib";
import { useRef, useState } from "react";

const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
const ACCEPTED_IMAGE_EXTENSIONS = [".jpg", ".jpeg", ".png", ".webp"];

type FileKind = "pdf" | "image";

interface MergerFileItem {
  id: string;
  file: File;
  kind: FileKind;
  previewUrl: string | null;
  pageCount?: number;
}

function isPdfFile(file: File): boolean {
  return (
    file.type.toLowerCase() === "application/pdf" ||
    file.name.toLowerCase().endsWith(".pdf")
  );
}

function isImageFile(file: File): boolean {
  return (
    ACCEPTED_IMAGE_TYPES.includes(file.type.toLowerCase()) ||
    ACCEPTED_IMAGE_EXTENSIONS.some((extension) =>
      file.name.toLowerCase().endsWith(extension),
    )
  );
}

function isJpegFile(file: File): boolean {
  const type = file.type.toLowerCase();
  const name = file.name.toLowerCase();
  return (
    type === "image/jpeg" ||
    type === "image/jpg" ||
    name.endsWith(".jpg") ||
    name.endsWith(".jpeg")
  );
}

function formatBytes(bytes: number): string {
  if (!bytes) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / Math.pow(1024, index);
  return `${value.toFixed(index === 0 ? 0 : 2)} ${units[index]}`;
}

interface DecodedImage {
  image: CanvasImageSource;
  width: number;
  height: number;
  dispose: () => void;
}

async function decodeImage(file: File): Promise<DecodedImage> {
  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(file);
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

  const url = URL.createObjectURL(file);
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

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mime: string,
  quality?: number,
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error("Gagal memproses gambar."));
      },
      mime,
      quality,
    );
  });
}

/**
 * Gambar di-decode lalu digambar ulang ke canvas. Langkah ini menormalkan
 * orientasi EXIF dan mengubah WebP menjadi format yang didukung pdf-lib.
 */
async function embedImage(
  doc: PDFDocument,
  file: File,
): Promise<{ image: PDFImage; width: number; height: number }> {
  const decoded = await decodeImage(file);

  try {
    const canvas = document.createElement("canvas");
    canvas.width = decoded.width;
    canvas.height = decoded.height;

    const context = canvas.getContext("2d");
    if (!context) throw new Error("Canvas tidak tersedia di peramban ini.");

    // JPEG tidak mendukung transparansi; latar putih menjaga hasil tetap bersih.
    if (isJpegFile(file)) {
      context.fillStyle = "#ffffff";
      context.fillRect(0, 0, canvas.width, canvas.height);
    }

    context.drawImage(decoded.image, 0, 0, canvas.width, canvas.height);

    const jpeg = isJpegFile(file);
    const blob = await canvasToBlob(
      canvas,
      jpeg ? "image/jpeg" : "image/png",
      jpeg ? 0.92 : undefined,
    );
    const bytes = new Uint8Array(await blob.arrayBuffer());
    const image = jpeg ? await doc.embedJpg(bytes) : await doc.embedPng(bytes);

    return { image, width: canvas.width, height: canvas.height };
  } finally {
    decoded.dispose();
  }
}

async function getImageDimensions(file: File): Promise<PageDimensions> {
  const decoded = await decodeImage(file);
  try {
    return { width: decoded.width, height: decoded.height };
  } finally {
    decoded.dispose();
  }
}

interface SortableFileItemProps {
  item: MergerFileItem;
  index: number;
  total: number;
  onMove: (id: string, direction: "up" | "down") => void;
  onRemove: (id: string) => void;
}

function SortableFileItem({
  item,
  index,
  total,
  onMove,
  onRemove,
}: SortableFileItemProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: item.id });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.6 : 1,
    zIndex: isDragging ? 10 : undefined,
  };

  const stopPointer = (event: React.PointerEvent) => event.stopPropagation();

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="flex items-center gap-2 rounded-md border-2 border-ink/15 bg-paper p-2.5 transition-colors hover:bg-paper-2 sm:gap-3 sm:p-3"
    >
      <button
        type="button"
        className="shrink-0 touch-none !cursor-grab text-muted-foreground hover:text-foreground active:cursor-grabbing"
        aria-label="Seret untuk mengurutkan"
        title="Seret untuk mengurutkan"
        {...attributes}
        {...listeners}
      >
        <GripVerticalIcon className="h-4 w-4" />
      </button>

      <span className="w-4 shrink-0 text-center text-xs font-medium text-muted-foreground sm:w-5">
        {index + 1}
      </span>

      <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-md border border-ink/15 bg-muted sm:h-12 sm:w-12">
        {item.kind === "image" && item.previewUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={item.previewUrl}
            alt={item.file.name}
            className="h-full w-full object-cover"
          />
        ) : (
          <FileTextIcon className="h-5 w-5 text-destructive" />
        )}
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5 sm:gap-2">
          <span className="truncate text-xs sm:text-sm">{item.file.name}</span>
        </div>
        <div className="text-[11px] text-muted-foreground sm:text-xs">
          {formatBytes(item.file.size)}
          {item.kind === "pdf"
            ? ` · PDF${item.pageCount ? ` · ${item.pageCount} halaman` : ""}`
            : " · Gambar"}
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-0.5 sm:gap-1">
        <Button
          type="button"
          variant="outline"
          size="icon-sm"
          onPointerDown={stopPointer}
          onClick={() => onMove(item.id, "up")}
          disabled={index === 0}
          aria-label="Naikkan"
          title="Naikkan"
          className="h-7 w-7 sm:h-8 sm:w-8"
        >
          <ChevronUpIcon className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
        </Button>
        <Button
          type="button"
          variant="outline"
          size="icon-sm"
          onPointerDown={stopPointer}
          onClick={() => onMove(item.id, "down")}
          disabled={index === total - 1}
          aria-label="Turunkan"
          title="Turunkan"
          className="h-7 w-7 sm:h-8 sm:w-8"
        >
          <ChevronDownIcon className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
        </Button>
        <Button
          type="button"
          variant="destructive"
          size="icon-sm"
          onPointerDown={stopPointer}
          onClick={() => onRemove(item.id)}
          aria-label="Hapus"
          title="Hapus"
          className="h-7 w-7 sm:h-8 sm:w-8"
        >
          <Trash2Icon className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
        </Button>
      </div>
    </div>
  );
}

export default function PdfImageMergerTool() {
  const limits = usePdfToolLimits();
  const maxPdfBytes = limits.maxPdfMb * 1024 * 1024;
  const maxImageBytes = limits.maxImageMb * 1024 * 1024;
  const [files, setFiles] = useState<MergerFileItem[]>([]);
  const [pageSizeMode, setPageSizeMode] = useState<PageSizeMode>("a4-portrait");
  const [isMerging, setIsMerging] = useState(false);
  const [mergedBlob, setMergedBlob] = useState<Blob | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const { isDragging, handlers } = useFileDrop(fileInputRef, {
    multiple: true,
    disabled: isMerging,
  });

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 8 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (selected.length === 0) return;

    if (files.length + selected.length > limits.maxFiles) {
      toast.add({
        type: "error",
        description: `Maksimal ${limits.maxFiles} file. Sudah ada ${files.length} file.`,
        priority: "high",
      });
      return;
    }

    const accepted: MergerFileItem[] = [];

    for (const file of selected) {
      const kind: FileKind | null = isPdfFile(file)
        ? "pdf"
        : isImageFile(file)
          ? "image"
          : null;

      if (!kind) {
        toast.add({
          type: "error",
          description: `"${file.name}" bukan PDF atau gambar yang didukung (JPG, PNG, WebP).`,
          priority: "high",
        });
        continue;
      }

      const maxBytes = kind === "pdf" ? maxPdfBytes : maxImageBytes;
      const maxMb = kind === "pdf" ? limits.maxPdfMb : limits.maxImageMb;

      if (file.size > maxBytes) {
        toast.add({
          type: "error",
          description: `"${file.name}" melebihi ${maxMb} MB.`,
          priority: "high",
        });
        continue;
      }

      const item: MergerFileItem = {
        id:
          typeof crypto !== "undefined" && "randomUUID" in crypto
            ? crypto.randomUUID()
            : `${Date.now()}-${Math.random().toString(36).slice(2)}`,
        file,
        kind,
        previewUrl: kind === "image" ? URL.createObjectURL(file) : null,
      };
      accepted.push(item);

      if (kind === "pdf") {
        // Hitung jumlah halaman di latar belakang untuk info di daftar.
        void file
          .arrayBuffer()
          .then((buffer) => PDFDocument.load(buffer))
          .then((document) => {
            const pageCount = document.getPageCount();
            setFiles((previous) =>
              previous.map((entry) =>
                entry.id === item.id ? { ...entry, pageCount } : entry,
              ),
            );
          })
          .catch(() => {
            // PDF terkunci/rusak akan ditangani saat proses gabung.
          });
      }
    }

    if (accepted.length > 0) {
      setFiles((previous) => [...previous, ...accepted]);
      setMergedBlob(null);
    }
  };

  const handleRemove = (id: string) => {
    setFiles((previous) => {
      const item = previous.find((entry) => entry.id === id);
      if (item?.previewUrl) URL.revokeObjectURL(item.previewUrl);
      return previous.filter((entry) => entry.id !== id);
    });
    setMergedBlob(null);
  };

  const handleMove = (id: string, direction: "up" | "down") => {
    setFiles((previous) => {
      const index = previous.findIndex((entry) => entry.id === id);
      if (index === -1) return previous;

      const newIndex = direction === "up" ? index - 1 : index + 1;
      if (newIndex < 0 || newIndex >= previous.length) return previous;

      return arrayMove(previous, index, newIndex);
    });
    setMergedBlob(null);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    setFiles((previous) => {
      const oldIndex = previous.findIndex((entry) => entry.id === active.id);
      const newIndex = previous.findIndex((entry) => entry.id === over.id);
      if (oldIndex === -1 || newIndex === -1) return previous;
      return arrayMove(previous, oldIndex, newIndex);
    });
    setMergedBlob(null);
  };

  const handleMerge = async () => {
    if (files.length < 2) {
      toast.add({
        type: "error",
        description: "Pilih minimal 2 file (PDF atau gambar) untuk digabung.",
        priority: "high",
      });
      return;
    }

    setIsMerging(true);
    toast.add({
      type: "info",
      description: "Sedang menggabungkan file...",
    });

    try {
      const mergedPdf = await PDFDocument.create();

      let firstPageSize: PageDimensions | undefined;
      if (pageSizeMode === "follow-first") {
        const first = files[0];
        if (first.kind === "pdf") {
          const source = await PDFDocument.load(await first.file.arrayBuffer());
          if (source.getPageCount() > 0) {
            firstPageSize = getVisualPageSize(source.getPage(0));
          }
        } else {
          firstPageSize = await getImageDimensions(first.file);
        }
      }

      for (const item of files) {
        if (item.kind === "pdf") {
          const source = await PDFDocument.load(await item.file.arrayBuffer());
          await appendPagesWithSize(
            mergedPdf,
            source,
            source.getPageIndices(),
            pageSizeMode,
            firstPageSize,
          );
          continue;
        }

        const { image, width, height } = await embedImage(mergedPdf, item.file);
        const target = getTargetPageSize(pageSizeMode, firstPageSize);

        if (!target) {
          const page = mergedPdf.addPage([width, height]);
          page.drawImage(image, { x: 0, y: 0, width, height });
          continue;
        }

        const [pageWidth, pageHeight] = target;
        const scale = Math.min(pageWidth / width, pageHeight / height);
        const page = mergedPdf.addPage(target);
        page.drawImage(image, {
          x: (pageWidth - width * scale) / 2,
          y: (pageHeight - height * scale) / 2,
          width: width * scale,
          height: height * scale,
        });
      }

      const mergedBytes = await mergedPdf.save();
      setMergedBlob(
        new Blob([mergedBytes as unknown as BlobPart], { type: "application/pdf" }),
      );

      toast.add({
        type: "success",
        description: "PDF dan gambar berhasil digabung!",
      });
    } catch (error) {
      console.error(error);
      toast.add({
        type: "error",
        description:
          "Gagal menggabungkan file. Pastikan PDF tidak terkunci dan gambar tidak rusak.",
        priority: "high",
      });
    } finally {
      setIsMerging(false);
    }
  };

  const handleDownload = () => {
    if (!mergedBlob) return;

    const url = URL.createObjectURL(mergedBlob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "gabungan-pdf-gambar-civita.pdf";
    document.body.appendChild(anchor);
    anchor.click();
    window.setTimeout(() => anchor.remove(), 1_000);
    window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
  };

  const handleReset = () => {
    files.forEach((item) => {
      if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
    });
    setFiles([]);
    setMergedBlob(null);
    setPageSizeMode("a4-portrait");
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-muted-foreground">
          Maksimal {limits.maxFiles} file. PDF {limits.maxPdfMb} MB, gambar{" "}
          {limits.maxImageMb} MB per file.
        </p>
        <Button
          type="button"
          variant="outline"
          onClick={handleReset}
          disabled={files.length === 0 || isMerging}
          className="w-full sm:w-auto"
        >
          <RefreshCwIcon className="h-4 w-4" />
          Reset
        </Button>
      </div>

      <Separator />

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-normal">Pilih PDF & Gambar</CardTitle>
          <CardDescription>
            {files.length} / {limits.maxFiles} file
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
              {isDragging
                ? "Lepaskan file di sini"
                : "Seret file ke sini, atau klik untuk memilih"}
            </span>
            <span className="text-xs text-muted-foreground">
              {isDragging
                ? "File akan langsung ditambahkan ke daftar"
                : `PDF, JPG, PNG, WebP • PDF ${limits.maxPdfMb} MB, gambar ${limits.maxImageMb} MB`}
            </span>
            <Input
              ref={fileInputRef}
              type="file"
              accept="application/pdf,.pdf,image/jpeg,image/jpg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
              multiple
              className="sr-only"
              onChange={handleFileSelect}
            />
          </label>
        </CardContent>
      </Card>

      {files.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-normal">Daftar File</CardTitle>
            <CardDescription>
              Satu PDF masuk sebagai semua halamannya; tiap gambar menjadi satu
              halaman. Atur urutannya dengan seret atau tombol panah.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragEnd={handleDragEnd}
            >
              <SortableContext
                items={files.map((item) => item.id)}
                strategy={verticalListSortingStrategy}
              >
                <div className="space-y-2">
                  {files.map((item, index) => (
                    <SortableFileItem
                      key={item.id}
                      item={item}
                      index={index}
                      total={files.length}
                      onMove={handleMove}
                      onRemove={handleRemove}
                    />
                  ))}
                </div>
              </SortableContext>
            </DndContext>
          </CardContent>
        </Card>
      )}

      {files.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-normal">Pengaturan Hasil</CardTitle>
            <CardDescription>
              Samakan ukuran halaman agar hasil gabungan rapi dan tidak campur.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="space-y-2">
              <Label htmlFor="pdf-image-page-size" className="text-sm font-medium">
                Ukuran halaman hasil
              </Label>
              <Select
                value={pageSizeMode}
                items={PAGE_SIZE_OPTIONS.map((option) => ({
                  value: option.value,
                  label: option.label,
                }))}
                onValueChange={(value) => {
                  setPageSizeMode((value ?? "a4-portrait") as PageSizeMode);
                  setMergedBlob(null);
                }}
              >
                <SelectTrigger id="pdf-image-page-size" className="w-full sm:w-80">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PAGE_SIZE_OPTIONS.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <p className="flex items-start gap-2 rounded-md bg-muted/50 p-3 text-xs text-muted-foreground">
              <InfoIcon className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                Halaman PDF dan gambar akan disesuaikan agar pas di tengah ukuran
                target tanpa distorsi. Teks PDF tetap bisa dipilih dan dicari.
              </span>
            </p>
          </CardContent>
        </Card>
      )}

      {files.length > 0 && (
        <div className="flex flex-col gap-2 sm:flex-row">
          {mergedBlob ? (
            <Button
              type="button"
              size="lg"
              onClick={handleDownload}
              className="w-full sm:flex-1"
            >
              <DownloadIcon className="h-4 w-4" />
              Unduh Hasil PDF
            </Button>
          ) : (
            <Button
              type="button"
              size="lg"
              onClick={handleMerge}
              disabled={isMerging}
              className="w-full sm:flex-1"
            >
              <CombineIcon className="h-4 w-4" />
              {isMerging ? "Menggabungkan..." : "Gabungkan File"}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
