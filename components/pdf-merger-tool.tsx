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
import {
  PAGE_SIZE_OPTIONS,
  appendPagesWithSize,
  getVisualPageSize,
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
  CheckIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  DownloadIcon,
  FileTextIcon,
  GripVerticalIcon,
  InfoIcon,
  PlusIcon,
  RefreshCwIcon,
  Trash2Icon,
} from "lucide-react";
import { PDFDocument } from "pdf-lib";
import { useRef, useState } from "react";
import { toast } from "@/components/ui/toast";

interface PdfFileItem {
  id: string;
  file: File;
  arrayBuffer: ArrayBuffer | null;
}

interface SortableFileItemProps {
  item: PdfFileItem;
  index: number;
  total: number;
  onMove: (id: string, direction: "up" | "down") => void;
  onRemove: (id: string) => void;
}

// Komponen item didefinisikan di level modul (bukan di dalam komponen induk)
// agar tidak di-remount setiap kali state berubah.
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

  // Hentikan propagasi pointer agar klik tombol tidak memicu drag
  const stopPointer = (e: React.PointerEvent) => e.stopPropagation();

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="flex items-center gap-2 rounded-md border-2 border-ink/15 bg-paper p-2.5 transition-colors hover:bg-paper-2 sm:gap-3 sm:p-3"
    >
      {/* Handle drag: hanya bagian ini yang bisa menyeret */}
      <button
        type="button"
        className="!cursor-grab active:cursor-grabbing touch-none text-muted-foreground hover:text-foreground shrink-0"
        aria-label="Seret untuk mengurutkan"
        title="Seret untuk mengurutkan"
        {...attributes}
        {...listeners}
      >
        <GripVerticalIcon className="w-4 h-4" />
      </button>

      <span className="text-xs font-medium text-muted-foreground w-4 sm:w-5 text-center shrink-0">
        {index + 1}
      </span>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5 sm:gap-2">
          <FileTextIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-destructive shrink-0" />
          <span className="text-xs sm:text-sm truncate">{item.file.name}</span>
        </div>
        <div className="text-[11px] sm:text-xs text-muted-foreground">
          {(item.file.size / 1024 / 1024).toFixed(2)} MB
        </div>
      </div>

      <div className="flex items-center gap-0.5 sm:gap-1 shrink-0">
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

export default function DashboardPdfMerger() {
  const limits = usePdfToolLimits();
  const maxFileBytes = limits.maxPdfMb * 1024 * 1024;
  const [files, setFiles] = useState<PdfFileItem[]>([]);
  const [isMerging, setIsMerging] = useState(false);
  const [mergedBlob, setMergedBlob] = useState<Blob | null>(null);
  const [pageSizeMode, setPageSizeMode] = useState<PageSizeMode>("a4-portrait");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { isDragging, handlers } = useFileDrop(fileInputRef, {
    multiple: true,
    disabled: isMerging,
  });

  const sensors = useSensors(
    useSensor(PointerSensor, {
      // Drag baru aktif setelah pointer bergerak 8px,
      // sehingga klik biasa pada tombol tidak teranggap drag.
      activationConstraint: { distance: 8 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  // Tambah file
  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = Array.from(e.target.files || []);
    e.target.value = "";
    if (!selectedFiles.length) return;

    if (files.length + selectedFiles.length > limits.maxFiles) {
      toast.add({
        type: "error",
        description: `Maksimal ${limits.maxFiles} file. Sudah ada ${files.length} file.`,
        priority: "high",
      });
      e.target.value = "";
      return;
    }

    const accepted: PdfFileItem[] = [];

    for (const file of selectedFiles) {
      if (file.type !== "application/pdf") {
        toast.add({
          type: "error",
          description: `"${file.name}" bukan file PDF.`,
          priority: "high",
        });
        continue;
      }
      if (file.size > maxFileBytes) {
        toast.add({
          type: "error",
          description: `"${file.name}" melebihi ${limits.maxPdfMb} MB.`,
          priority: "high",
        });
        continue;
      }

      const arrayBuffer = await file.arrayBuffer();
      accepted.push({
        id: typeof crypto !== 'undefined' && 'randomUUID' in crypto
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2)}`,
        file,
        arrayBuffer,
      });
    }

    if (accepted.length > 0) {
      setFiles((prev) => [...prev, ...accepted]);
      setMergedBlob(null);
    }
  };

  // Hapus file
  const handleRemoveFile = (id: string) => {
    setFiles((prev) => prev.filter((f) => f.id !== id));
    setMergedBlob(null);
  };

  // Pindahkan file lewat tombol naik/turun
  const handleMoveFile = (id: string, direction: "up" | "down") => {
    setFiles((prev) => {
      const index = prev.findIndex((f) => f.id === id);
      if (index === -1) return prev;

      const newIndex = direction === "up" ? index - 1 : index + 1;
      if (newIndex < 0 || newIndex >= prev.length) return prev;

      return arrayMove(prev, index, newIndex);
    });
    setMergedBlob(null);
  };

  // Selesai drag & drop
  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    setFiles((prev) => {
      const oldIndex = prev.findIndex((f) => f.id === active.id);
      const newIndex = prev.findIndex((f) => f.id === over.id);
      if (oldIndex === -1 || newIndex === -1) return prev;
      return arrayMove(prev, oldIndex, newIndex);
    });
    setMergedBlob(null);
  };

  // Proses merge
  const handleMerge = async () => {
    if (files.length < 2) {
      toast.add({
        type: "error",
        description: "Pilih minimal 2 file PDF untuk digabung.",
        priority: "high",
      });
      return;
    }

    setIsMerging(true);
    toast.add({
      type: "info",
      description: "Sedang menggabungkan PDF...",
    });

    try {
      const mergedPdf = await PDFDocument.create();

      // Untuk mode "ikuti halaman pertama", target ditentukan dari halaman
      // pertama file pertama agar seluruh hasil memakai ukuran yang sama.
      let firstPageSize: { width: number; height: number } | undefined;
      if (pageSizeMode === "follow-first") {
        const firstFile = files.find((item) => item.arrayBuffer);
        if (firstFile?.arrayBuffer) {
          const firstDoc = await PDFDocument.load(firstFile.arrayBuffer);
          if (firstDoc.getPageCount() > 0) {
            firstPageSize = getVisualPageSize(firstDoc.getPage(0));
          }
        }
      }

      for (const item of files) {
        if (!item.arrayBuffer) continue;
        const sourcePdf = await PDFDocument.load(item.arrayBuffer);
        await appendPagesWithSize(
          mergedPdf,
          sourcePdf,
          sourcePdf.getPageIndices(),
          pageSizeMode,
          firstPageSize,
        );
      }

      const mergedBytes = await mergedPdf.save();
      const blob = new Blob([mergedBytes as unknown as BlobPart], {
        type: "application/pdf",
      });
      setMergedBlob(blob);

      toast.add({
        type: "success",
        description: "PDF berhasil digabung!",
      });
    } catch (error) {
      console.error(error);
      toast.add({
        type: "error",
        description: "Gagal menggabungkan PDF. Pastikan file tidak terkunci.",
        priority: "high",
      });
    } finally {
      setIsMerging(false);
    }
  };

  // Download hasil merge
  const handleDownload = () => {
    if (!mergedBlob) return;
    const url = URL.createObjectURL(mergedBlob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "gabungan-pdf-civita.pdf";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // Reset semua
  const handleReset = () => {
    setFiles([]);
    setMergedBlob(null);
    setPageSizeMode("a4-portrait");
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-muted-foreground">
          Maksimal {limits.maxFiles} file, {limits.maxPdfMb} MB per file. Urutkan
          dengan tombol panah atau seret ikon di sisi kiri.
        </p>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={handleReset}
            disabled={files.length === 0 || isMerging}
            className="w-full sm:w-auto"
          >
            <RefreshCwIcon className="w-4 h-4" />
            Reset
          </Button>
        </div>
      </div>

      <Separator />

      {/* Upload Area */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-normal">Pilih File PDF</CardTitle>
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
              {isDragging ? "Lepaskan file di sini" : "Seret file ke sini, atau klik untuk memilih"}
            </span>
            <span className="text-xs text-muted-foreground">
              {isDragging
                ? "File PDF akan langsung ditambahkan ke daftar"
                : `PDF • Maksimal ${limits.maxPdfMb} MB per file`}
            </span>
            <Input
              ref={fileInputRef}
              id="pdf-file-input"
              type="file"
              accept="application/pdf"
              multiple
              className="sr-only"
              onChange={handleFileSelect}
            />
          </label>
        </CardContent>
      </Card>

      {/* File List */}
      {files.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-normal">Daftar File</CardTitle>
            <CardDescription>
              Gunakan tombol panah untuk mengubah urutan gabungan
            </CardDescription>
          </CardHeader>
          <CardContent>
            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragEnd={handleDragEnd}
            >
              <SortableContext
                items={files.map((f) => f.id)}
                strategy={verticalListSortingStrategy}
              >
                <div className="space-y-2">
                  {files.map((item, index) => (
                    <SortableFileItem
                      key={item.id}
                      item={item}
                      index={index}
                      total={files.length}
                      onMove={handleMoveFile}
                      onRemove={handleRemoveFile}
                    />
                  ))}
                </div>
              </SortableContext>
            </DndContext>
          </CardContent>
        </Card>
      )}

      {/* Pengaturan hasil */}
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
              <Label htmlFor="page-size-mode" className="text-sm font-medium">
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
                <SelectTrigger id="page-size-mode" className="w-full sm:w-80">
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
                Halaman yang lebih besar atau lebih kecil akan disesuaikan agar
                pas di tengah ukuran target tanpa distorsi. Teks tetap bisa
                dipilih dan dicari.
              </span>
            </p>
          </CardContent>
        </Card>
      )}

      {/* Action */}
      {files.length > 0 && (
        <Card>
          <CardContent className="pt-0">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <p className="text-sm text-muted-foreground">
                Total file: {files.length}
              </p>
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                {mergedBlob && (
                  <Button
                    type="button"
                    onClick={handleDownload}
                    className="flex items-center gap-2 w-full sm:w-auto"
                  >
                    <DownloadIcon className="w-4 h-4" />
                    Unduh Gabungan PDF
                  </Button>
                )}
                {!isMerging && !mergedBlob && (
                  <Button
                    type="button"
                    onClick={handleMerge}
                    className="flex items-center gap-2 w-full sm:w-auto"
                  >
                    <CheckIcon className="w-4 h-4" />
                    Gabungkan PDF
                  </Button>
                )}
                {isMerging && (
                  <Button
                    type="button"
                    disabled
                    className="flex items-center gap-2 opacity-80 w-full sm:w-auto"
                  >
                    <span className="flex flex-row items-center gap-2">
                      <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24">
                        <circle
                          className="opacity-25"
                          cx="12"
                          cy="12"
                          r="10"
                          stroke="currentColor"
                          strokeWidth="4"
                          fill="none"
                        />
                        <path
                          className="opacity-75"
                          fill="currentColor"
                          d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                        />
                      </svg>
                      Memproses...
                    </span>
                  </Button>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
