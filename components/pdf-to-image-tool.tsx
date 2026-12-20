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
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Slider } from "@/components/ui/slider";
import { toast } from "@/components/ui/toast";
import { cn } from "cn";
import { fileDropActiveClass, useFileDrop } from "@/lib/use-file-drop";
import { usePdfToolLimits } from "@/components/pdf-tool-limits-provider";
import JSZip from "jszip";
import {
  ArchiveIcon,
  CheckCircle2Icon,
  DownloadIcon,
  FileTextIcon,
  ImageIcon,
  InfoIcon,
  PlusIcon,
  RefreshCwIcon,
  XIcon
} from "lucide-react";
import * as pdfjsLib from "pdfjs-dist";
import { useRef, useState } from "react";

if (typeof window !== "undefined") {
  pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
    "pdfjs-dist/build/pdf.worker.min.mjs",
    import.meta.url
  ).toString();
}

type ImageFormat = "jpg" | "png";
type ScaleOption = 1 | 1.5 | 2 | 2.5 | 3;
type PageSelectionMode = "all" | "range" | "custom";

interface ConvertedImage {
  pageNumber: number;
  blob: Blob;
  dataUrl: string;
  filename: string;
}

function formatBytes(bytes: number): string {
  if (bytes === 0) return "0 Bytes";
  const k = 1024;
  const sizes = ["Bytes", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
}

function parsePageNumbers(input: string, totalPages: number): number[] {
  const pages = new Set<number>();
  const parts = input.split(/[,;\s]+/).filter((p) => p.trim());

  for (const part of parts) {
    const trimmed = part.trim();
    if (!trimmed) continue;

    if (trimmed.includes("-")) {
      const rangeParts = trimmed.split("-");
      if (rangeParts.length !== 2) continue;
      const from = parseInt(rangeParts[0].trim());
      const to = parseInt(rangeParts[1].trim());
      if (isNaN(from) || isNaN(to)) continue;
      const start = Math.min(from, to);
      const end = Math.max(from, to);
      for (let i = start; i <= end; i++) {
        if (i >= 1 && i <= totalPages) {
          pages.add(i);
        }
      }
    } else {
      const page = parseInt(trimmed);
      if (!isNaN(page) && page >= 1 && page <= totalPages) {
        pages.add(page);
      }
    }
  }

  return Array.from(pages).sort((a, b) => a - b);
}

export default function DashboardPdfToImage() {
  const limits = usePdfToolLimits();
  const maxFileBytes = limits.maxPdfMb * 1024 * 1024;
  const [file, setFile] = useState<File | null>(null);
  const [isConverting, setIsConverting] = useState(false);
  const [convertedImages, setConvertedImages] = useState<ConvertedImage[]>([]);
  const [format, setFormat] = useState<ImageFormat>("jpg");
  const [quality, setQuality] = useState([90]);
  const [scale, setScale] = useState<ScaleOption>(2);
  const [totalPages, setTotalPages] = useState(0);
  const [pageSelectionMode, setPageSelectionMode] = useState<PageSelectionMode>("all");
  const [rangeFrom, setRangeFrom] = useState("1");
  const [rangeTo, setRangeTo] = useState("1");
  const [customPages, setCustomPages] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { isDragging, handlers } = useFileDrop(fileInputRef, {
    multiple: false,
    disabled: isConverting,
  });

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (!selectedFile) return;

    if (selectedFile.type !== "application/pdf") {
      toast.add({
        type: "error",
        description: "Hanya file PDF yang diperbolehkan.",
        priority: "high",
      });
      e.target.value = "";
      return;
    }

    if (selectedFile.size > maxFileBytes) {
      toast.add({
        type: "error",
        description: `File terlalu besar. Maksimal ${limits.maxPdfMb} MB.`,
        priority: "high",
      });
      e.target.value = "";
      return;
    }

    setFile(selectedFile);
    setConvertedImages([]);
    setPageSelectionMode("all");
    setCustomPages("");

    try {
      const arrayBuffer = await selectedFile.arrayBuffer();
      const pdf = await pdfjsLib.getDocument({
        data: arrayBuffer,
        useWorkerFetch: false,
        useSystemFonts: true,
      }).promise;
      setTotalPages(pdf.numPages);
      setRangeFrom("1");
      setRangeTo(String(pdf.numPages));
    } catch (error) {
      console.error(error);
      toast.add({
        type: "error",
        description: "Gagal membaca file PDF.",
        priority: "high",
      });
    }

    e.target.value = "";
  };

  const handleRemoveFile = () => {
    setFile(null);
    setConvertedImages([]);
    setTotalPages(0);
    setPageSelectionMode("all");
    setRangeFrom("1");
    setRangeTo("1");
    setCustomPages("");
  };

  const getPagesToConvert = (): number[] | null => {
    if (pageSelectionMode === "all") {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }

    if (pageSelectionMode === "range") {
      const from = parseInt(rangeFrom);
      const to = parseInt(rangeTo);
      if (isNaN(from) || isNaN(to) || from < 1 || to > totalPages || from > to) {
        toast.add({
          type: "error",
          description: "Rentang halaman tidak valid.",
          priority: "high",
        });
        return null;
      }
      const pages: number[] = [];
      for (let i = from; i <= to; i++) {
        pages.push(i);
      }
      return pages;
    }

    if (pageSelectionMode === "custom") {
      const pages = parsePageNumbers(customPages, totalPages);
      if (pages.length === 0) {
        toast.add({
          type: "error",
          description: "Masukkan nomor halaman yang valid.",
          priority: "high",
        });
        return null;
      }
      return pages;
    }

    return null;
  };

  const handleConvert = async () => {
    if (!file) {
      toast.add({
        type: "error",
        description: "Pilih file PDF terlebih dahulu.",
        priority: "high",
      });
      return;
    }

    const pagesToConvert = getPagesToConvert();
    if (!pagesToConvert || pagesToConvert.length === 0) {
      return;
    }

    setIsConverting(true);
    setConvertedImages([]);
    toast.add({
      type: "info",
      description: "Sedang mengonversi PDF ke gambar...",
    });

    try {
      const arrayBuffer = await file.arrayBuffer();
      const pdf = await pdfjsLib.getDocument({
        data: arrayBuffer,
        useWorkerFetch: false,
        useSystemFonts: true,
      }).promise;
      const images: ConvertedImage[] = [];
      const originalName = file.name.replace(/\.pdf$/i, "");

      for (const pageNum of pagesToConvert) {
        const page = await pdf.getPage(pageNum);
        const viewport = page.getViewport({ scale });

        const canvas = document.createElement("canvas");
        const context = canvas.getContext("2d");
        if (!context) throw new Error("Failed to get canvas context");

        canvas.height = viewport.height;
        canvas.width = viewport.width;

        await page.render({
          canvasContext: context,
          viewport: viewport,
          canvas: canvas,
        }).promise;

        const mimeType = format === "jpg" ? "image/jpeg" : "image/png";
        const qualityValue = format === "jpg" ? quality[0] / 100 : undefined;

        const blob = await new Promise<Blob>((resolve, reject) => {
          canvas.toBlob(
            (blob) => {
              if (blob) resolve(blob);
              else reject(new Error("Failed to convert canvas to blob"));
            },
            mimeType,
            qualityValue
          );
        });

        const dataUrl = canvas.toDataURL(mimeType, qualityValue);
        const ext = format === "jpg" ? "jpg" : "png";
        const filename = `${originalName}-page-${pageNum}.${ext}`;

        images.push({
          pageNumber: pageNum,
          blob,
          dataUrl,
          filename,
        });
      }

      setConvertedImages(images);

      toast.add({
        type: "success",
        description: `Berhasil mengonversi ${images.length} halaman!`,
      });
    } catch (error) {
      console.error(error);
      toast.add({
        type: "error",
        description: "Gagal mengonversi PDF. Silakan coba lagi.",
        priority: "high",
      });
    } finally {
      setIsConverting(false);
    }
  };

  const handleDownloadSingle = (image: ConvertedImage) => {
    const url = URL.createObjectURL(image.blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = image.filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleDownloadAll = async () => {
    if (convertedImages.length === 0) return;

    try {
      const zip = new JSZip();
      const originalName = file?.name.replace(/\.pdf$/i, "") || "pdf";

      for (const image of convertedImages) {
        zip.file(image.filename, image.blob);
      }

      const zipBlob = await zip.generateAsync({ type: "blob" });
      const url = URL.createObjectURL(zipBlob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${originalName}-images.zip`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);


      toast.add({
        type: "success",
        description: "Berhasil mengunduh semua gambar dalam format ZIP!",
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
    setFile(null);
    setConvertedImages([]);
    setTotalPages(0);
    setFormat("jpg");
    setQuality([90]);
    setScale(2);
    setPageSelectionMode("all");
    setRangeFrom("1");
    setRangeTo("1");
    setCustomPages("");
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-muted-foreground">
          Maksimal {limits.maxPdfMb} MB per file.
        </p>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={handleReset}
            disabled={(!file && convertedImages.length === 0) || isConverting}
            className="w-full sm:w-auto"
          >
            <RefreshCwIcon className="w-4 h-4" />
            Reset
          </Button>
        </div>
      </div>

      <Separator />

      {!file && (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-normal">Pilih File PDF</CardTitle>
          </CardHeader>
          <CardContent>
            <div
              {...handlers}
              className={cn(
                "flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed py-6 text-center transition-colors sm:gap-3 sm:py-8 md:py-12",
                fileDropActiveClass(isDragging),
              )}
              onClick={() => fileInputRef.current?.click()}
            >
              <PlusIcon className="h-8 w-8 text-muted-foreground sm:h-10 sm:w-10" />
              <span className="text-sm font-medium text-foreground">
                {isDragging ? "Lepaskan file di sini" : "Seret file ke sini, atau klik untuk memilih"}
              </span>
              <span className="text-xs text-muted-foreground">
                {isDragging
                  ? "File PDF akan langsung dimuat"
                  : `PDF • Ukuran file maksimal ${limits.maxPdfMb} MB`}
              </span>
              <Input
                ref={fileInputRef}
                type="file"
                accept="application/pdf"
                className="sr-only"
                onChange={handleFileSelect}
              />
            </div>
          </CardContent>
        </Card>
      )}

      {file && (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-normal">File yang Dipilih</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 p-3 sm:p-4 border border-input rounded-lg bg-muted/30">
              <div className="flex items-center gap-2 sm:gap-3 min-w-0">
                <FileTextIcon className="w-7 h-7 sm:w-8 sm:h-8 text-destructive shrink-0" />
                <div className="min-w-0">
                  <p className="text-sm font-medium truncate">
                    {file.name}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {formatBytes(file.size)} • {totalPages} halaman
                  </p>
                </div>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={handleRemoveFile}
                disabled={isConverting}
                className="self-end sm:self-auto"
              >
                <XIcon className="w-4 h-4" />
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {file && convertedImages.length === 0 && (
        <>
          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-normal">Pilihan Halaman</CardTitle>
              <CardDescription>
                Pilih halaman PDF yang ingin dikonversi menjadi gambar
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <RadioGroup
                value={pageSelectionMode}
                onValueChange={(value) => setPageSelectionMode(value as PageSelectionMode)}
                className="space-y-2 sm:space-y-3"
              >
                <Label
                  htmlFor="page-mode-all"
                  className={cn(
                    "flex items-start space-x-2 sm:space-x-3 p-3 sm:p-4 border rounded-lg cursor-pointer transition-colors",
                    pageSelectionMode === "all"
                      ? "border-primary bg-primary/5"
                      : "border-input hover:bg-muted/50"
                  )}
                >
                  <RadioGroupItem value="all" id="page-mode-all" className="mt-0.5" />
                  <div className="flex-1">
                    <div className="text-sm font-medium">Semua Halaman</div>
                    <p className="text-xs text-muted-foreground mt-0.5 sm:mt-1">
                      Konversi semua halaman ({totalPages} halaman)
                    </p>
                  </div>
                </Label>

                <Label
                  htmlFor="page-mode-range"
                  className={cn(
                    "flex items-start space-x-2 sm:space-x-3 p-3 sm:p-4 border rounded-lg cursor-pointer transition-colors",
                    pageSelectionMode === "range"
                      ? "border-primary bg-primary/5"
                      : "border-input hover:bg-muted/50"
                  )}
                >
                  <RadioGroupItem value="range" id="page-mode-range" className="mt-0.5" />
                  <div className="flex-1">
                    <div className="text-sm font-medium">Rentang Halaman</div>
                    <p className="text-xs text-muted-foreground mt-0.5 sm:mt-1">
                      Konversi beberapa halaman berurutan
                    </p>
                  </div>
                </Label>

                <Label
                  htmlFor="page-mode-custom"
                  className={cn(
                    "flex items-start space-x-2 sm:space-x-3 p-3 sm:p-4 border rounded-lg cursor-pointer transition-colors",
                    pageSelectionMode === "custom"
                      ? "border-primary bg-primary/5"
                      : "border-input hover:bg-muted/50"
                  )}
                >
                  <RadioGroupItem value="custom" id="page-mode-custom" className="mt-0.5" />
                  <div className="flex-1">
                    <div className="text-sm font-medium">Halaman Tertentu</div>
                    <p className="text-xs text-muted-foreground mt-0.5 sm:mt-1">
                      Konversi halaman pilihan, bisa campuran dan rentang
                    </p>
                  </div>
                </Label>
              </RadioGroup>

              {pageSelectionMode === "range" && (
                <div className="space-y-4 p-4 border border-input rounded-lg bg-muted/30">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="page-range-from" className="text-sm">Dari Halaman</Label>
                      <Input
                        id="page-range-from"
                        type="number"
                        min="1"
                        max={totalPages}
                        value={rangeFrom}
                        onChange={(e) => setRangeFrom(e.target.value)}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="page-range-to" className="text-sm">Sampai Halaman</Label>
                      <Input
                        id="page-range-to"
                        type="number"
                        min="1"
                        max={totalPages}
                        value={rangeTo}
                        onChange={(e) => setRangeTo(e.target.value)}
                      />
                    </div>
                  </div>
                </div>
              )}

              {pageSelectionMode === "custom" && (
                <div className="space-y-2 p-4 border border-input rounded-lg bg-muted/30">
                  <Label htmlFor="custom-pages" className="text-sm">Nomor Halaman</Label>
                  <Input
                    id="custom-pages"
                    placeholder="Contoh: 1, 3, 5-7 atau 2 4 6"
                    value={customPages}
                    onChange={(e) => setCustomPages(e.target.value)}
                  />
                  <p className="text-xs text-muted-foreground">
                    Pisahkan dengan koma, titik koma, spasi, atau tanda hubung untuk rentang
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-normal">Pengaturan Konversi</CardTitle>
              <CardDescription>
                Atur format, kualitas, dan ukuran gambar hasil
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-3">
                <Label className="text-sm font-medium">Format Gambar</Label>
                <RadioGroup
                  value={format}
                  onValueChange={(value) => setFormat(value as ImageFormat)}
                  className="grid grid-cols-2 gap-2 sm:gap-3"
                >
                  <Label
                    htmlFor="format-jpg"
                    className={cn(
                      "flex items-center space-x-2 sm:space-x-3 p-3 sm:p-4 border rounded-lg cursor-pointer transition-colors",
                      format === "jpg"
                        ? "border-primary bg-primary/5"
                        : "border-input hover:bg-muted/50"
                    )}
                  >
                    <RadioGroupItem value="jpg" id="format-jpg" />
                    <div>
                      <div className="text-sm font-medium">JPG/JPEG</div>
                      <p className="text-xs text-muted-foreground">Ukuran lebih kecil</p>
                    </div>
                  </Label>
                  <Label
                    htmlFor="format-png"
                    className={cn(
                      "flex items-center space-x-2 sm:space-x-3 p-3 sm:p-4 border rounded-lg cursor-pointer transition-colors",
                      format === "png"
                        ? "border-primary bg-primary/5"
                        : "border-input hover:bg-muted/50"
                    )}
                  >
                    <RadioGroupItem value="png" id="format-png" />
                    <div>
                      <div className="text-sm font-medium">PNG</div>
                      <p className="text-xs text-muted-foreground">Kualitas lebih tinggi</p>
                    </div>
                  </Label>
                </RadioGroup>
              </div>

              {format === "jpg" && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <Label className="text-sm font-medium">Kualitas JPG: {quality[0]}%</Label>
                    <span className="text-xs text-muted-foreground">
                      {quality[0] <= 70 && "Kompres tinggi"}
                      {quality[0] > 70 && quality[0] <= 85 && "Seimbang"}
                      {quality[0] > 85 && "Kualitas tinggi"}
                    </span>
                  </div>
                  <Slider
                    value={quality}
                    onValueChange={(value) => setQuality(Array.isArray(value) ? value : [value])}
                    max={100}
                    min={10}
                    step={5}
                  />
                </div>
              )}

              <div className="space-y-3">
                <Label className="text-sm font-medium">Ukuran Gambar</Label>
                <Select value={String(scale)} onValueChange={(value) => setScale(Number(value) as ScaleOption)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1">1x (Kecil)</SelectItem>
                    <SelectItem value="1.5">1.5x (Sedang)</SelectItem>
                    <SelectItem value="2">2x (Tajam) — disarankan</SelectItem>
                    <SelectItem value="2.5">2.5x (Sangat tajam)</SelectItem>
                    <SelectItem value="3">3x (Maksimal)</SelectItem>
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">
                  Semakin besar ukuran, gambar makin tajam tapi file makin besar.
                </p>
              </div>

              <div className="flex items-center gap-2 p-3 bg-muted/50 rounded-lg text-xs text-muted-foreground">
                <InfoIcon className="w-4 h-4 shrink-0" />
                <p>
                  {(() => {
                    if (pageSelectionMode === "all") return `${totalPages} halaman`;
                    if (pageSelectionMode === "range") {
                      const from = parseInt(rangeFrom);
                      const to = parseInt(rangeTo);
                      if (!isNaN(from) && !isNaN(to) && from >= 1 && to >= from && to <= totalPages) {
                        return `${to - from + 1} halaman`;
                      }
                      return "halaman sesuai rentang";
                    }
                    const pages = parsePageNumbers(customPages, totalPages);
                    if (pages.length > 0) return `${pages.length} halaman`;
                    return "halaman yang dipilih";
                  })()}{" "}
                  PDF akan diubah menjadi {format.toUpperCase()}. File diproses di perangkat Anda.
                </p>
              </div>

              <Button
                type="button"
                onClick={handleConvert}
                disabled={isConverting}
                className="w-full"
                size="lg"
              >
                {isConverting ? (
                  <span className="flex items-center gap-2">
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
                    Sedang Mengonversi...
                  </span>
                ) : (
                  <span className="flex items-center gap-2">
                    <ImageIcon className="w-4 h-4" />
                    Konversi{" "}
                    {(() => {
                      if (pageSelectionMode === "all") return totalPages;
                      if (pageSelectionMode === "range") {
                        const from = parseInt(rangeFrom);
                        const to = parseInt(rangeTo);
                        if (!isNaN(from) && !isNaN(to) && from >= 1 && to >= from && to <= totalPages) {
                          return to - from + 1;
                        }
                        return 0;
                      }
                      const pages = parsePageNumbers(customPages, totalPages);
                      return pages.length || 0;
                    })()}{" "}
                    Halaman
                  </span>
                )}
              </Button>
            </CardContent>
          </Card>
        </>
      )}

      {convertedImages.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-normal flex items-center gap-2">
              <CheckCircle2Icon className="w-5 h-5 text-green-600" />
              Konversi Berhasil
            </CardTitle>
            <CardDescription>
              Berhasil mengonversi {convertedImages.length} halaman menjadi {format.toUpperCase()}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-col sm:flex-row gap-2">
              <Button
                type="button"
                onClick={handleDownloadAll}
                className="w-full sm:flex-1 flex items-center gap-2"
                size="lg"
              >
                <ArchiveIcon className="w-4 h-4" />
                Unduh Semua (.ZIP)
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => setConvertedImages([])}
                className="w-full sm:flex-1"
              >
                Konversi Ulang
              </Button>
            </div>

            <Separator />

            <div className="space-y-3">
              <h3 className="text-sm font-medium">Hasil Konversi</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
                {convertedImages.map((image) => (
                  <Card key={image.pageNumber} className="overflow-hidden">
                    <div className="aspect-[3/4] bg-muted relative overflow-hidden">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={image.dataUrl}
                        alt={`Halaman ${image.pageNumber}`}
                        className="w-full h-full object-contain"
                      />
                    </div>
                    <CardContent className="p-2.5 sm:p-3 space-y-2">
                      <div className="flex items-center justify-between">
                        <p className="text-sm font-medium">Halaman {image.pageNumber}</p>
                        <p className="text-xs text-muted-foreground">{formatBytes(image.blob.size)}</p>
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => handleDownloadSingle(image)}
                        className="w-full"
                      >
                        <DownloadIcon className="w-3 h-3" />
                        Unduh
                      </Button>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
