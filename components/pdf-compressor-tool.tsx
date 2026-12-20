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
import { Separator } from "@/components/ui/separator";
import { Slider } from "@/components/ui/slider";
import { cn } from "cn";
import {
  CheckCircle2Icon,
  DownloadIcon,
  FileDownIcon,
  FileTextIcon,
  InfoIcon,
  PlusIcon,
  RefreshCwIcon,
  XIcon
} from "lucide-react";
import { compressPdf, type CompressionMethod } from "@/lib/pdf-compressor";
import { fileDropActiveClass, useFileDrop } from "@/lib/use-file-drop";
import { usePdfToolLimits } from "@/components/pdf-tool-limits-provider";
import { useRef, useState } from "react";
import { toast } from "@/components/ui/toast";

interface CompressionPreset {
  id: "extreme" | "recommended" | "balanced" | "low" | "custom";
  name: string;
  description: string;
  quality: number;
}

const PRESETS: CompressionPreset[] = [
  {
    id: "extreme",
    name: "Ekstrim",
    description: "Ukuran paling kecil, kualitas agak berkurang",
    quality: 30,
  },
  {
    id: "recommended",
    name: "Direkomendasikan",
    description: "Keseimbangan terbaik antara ukuran dan kualitas",
    quality: 50,
  },
  {
    id: "balanced",
    name: "Seimbang",
    description: "Ukuran lebih besar sedikit, kualitas lebih baik",
    quality: 70,
  },
  {
    id: "low",
    name: "Rendah Kompresi",
    description: "Hampir tanpa kompresi, kualitas terjaga",
    quality: 85,
  },
  {
    id: "custom",
    name: "Kustom",
    description: "Atur sendiri kualitas kompresi",
    quality: 60,
  },
];

function formatBytes(bytes: number): string {
  if (bytes === 0) return "0 Bytes";
  const k = 1024;
  const sizes = ["Bytes", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
}

export default function DashboardPdfCompressor() {
  const limits = usePdfToolLimits();
  const maxFileBytes = limits.maxPdfMb * 1024 * 1024;
  const [file, setFile] = useState<File | null>(null);
  const [isCompressing, setIsCompressing] = useState(false);
  const [compressedBlob, setCompressedBlob] = useState<Blob | null>(null);
  const [compressionMethod, setCompressionMethod] =
    useState<CompressionMethod | null>(null);
  const [progress, setProgress] = useState<{
    done: number;
    total: number;
  } | null>(null);
  const [selectedPreset, setSelectedPreset] = useState<CompressionPreset["id"]>("recommended");
  const [customQuality, setCustomQuality] = useState([60]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { isDragging, handlers } = useFileDrop(fileInputRef, {
    multiple: false,
    disabled: isCompressing,
  });

  const currentPreset = PRESETS.find((p) => p.id === selectedPreset) || PRESETS[1];
  const quality = selectedPreset === "custom" ? customQuality[0] : currentPreset.quality;

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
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
    setCompressedBlob(null);
    setCompressionMethod(null);
    setProgress(null);
    e.target.value = "";
  };

  const handleRemoveFile = () => {
    setFile(null);
    setCompressedBlob(null);
    setCompressionMethod(null);
    setProgress(null);
  };

  const handleCompress = async () => {
    if (!file) {
      toast.add({
        type: "error",
        description: "Pilih file PDF terlebih dahulu.",
        priority: "high",
      });
      return;
    }

    setIsCompressing(true);
    setProgress(null);
    toast.add({
      type: "info",
      description: "Sedang mengompresi PDF...",
    });

    try {
      const { bytes, method } = await compressPdf(file, quality, (done, total) =>
        setProgress({ done, total }),
      );

      setCompressionMethod(method);
      setCompressedBlob(
        new Blob([bytes as unknown as BlobPart], {
          type: "application/pdf",
        }),
      );
      toast.add({
        type: "success",
        description:
          method === "raster"
            ? "PDF berhasil dikompresi!"
            : "PDF berhasil dioptimalkan!",
      });
    } catch (error) {
      console.error(error);
      toast.add({
        type: "error",
        description: "Gagal mengompresi PDF. Silakan coba lagi.",
        priority: "high",
      });
    } finally {
      setIsCompressing(false);
      setProgress(null);
    }
  };

  const handleDownload = () => {
    if (!compressedBlob || !file) return;
    const url = URL.createObjectURL(compressedBlob);
    const a = document.createElement("a");
    a.href = url;
    const originalName = file.name.replace(/\.pdf$/i, "");
    a.download = `${originalName}-compressed.pdf`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleReset = () => {
    setFile(null);
    setCompressedBlob(null);
    setCompressionMethod(null);
    setProgress(null);
    setSelectedPreset("recommended");
    setCustomQuality([60]);
  };

  const originalSize = file?.size || 0;
  const compressedSize = compressedBlob?.size || 0;
  const reduction = originalSize > 0 && compressedSize > 0
    ? Math.round((1 - compressedSize / originalSize) * 100)
    : 0;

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
            disabled={(!file && !compressedBlob) || isCompressing}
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
                    {formatBytes(file.size)}
                  </p>
                </div>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={handleRemoveFile}
                disabled={isCompressing}
                className="self-end sm:self-auto"
              >
                <XIcon className="w-4 h-4" />
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {file && !compressedBlob && (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-normal">Pilihan Kompresi</CardTitle>
            <CardDescription>
              Pilih tingkat kompresi sesuai kebutuhan Anda
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <RadioGroup
              value={selectedPreset}
              onValueChange={(value) => setSelectedPreset(value as CompressionPreset["id"])}
              className="space-y-2 sm:space-y-3"
            >
              {PRESETS.map((preset) => (
                <Label
                  key={preset.id}
                  htmlFor={`preset-${preset.id}`}
                  className={cn(
                    "flex items-start space-x-2 sm:space-x-3 p-3 sm:p-4 border rounded-lg cursor-pointer transition-colors",
                    selectedPreset === preset.id
                      ? "border-primary bg-primary/5"
                      : "border-input hover:bg-muted/50"
                  )}
                >
                  <RadioGroupItem value={preset.id} id={`preset-${preset.id}`} className="mt-0.5" />
                  <div className="flex-1">
                    <div className="text-sm font-medium">
                      {preset.name}
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5 sm:mt-1">
                      {preset.description}
                    </p>
                  </div>
                </Label>
              ))}
            </RadioGroup>

            {selectedPreset === "custom" && (
              <div className="space-y-4 p-4 border border-input rounded-lg bg-muted/30">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label className="text-sm">Kualitas: {customQuality[0]}%</Label>
                    <span className="text-xs text-muted-foreground">
                      {customQuality[0] <= 40 && "Rendah"}
                      {customQuality[0] > 40 && customQuality[0] <= 70 && "Sedang"}
                      {customQuality[0] > 70 && "Tinggi"}
                    </span>
                  </div>
                  <Slider
                    value={customQuality}
                    onValueChange={(value) => setCustomQuality(Array.isArray(value) ? value : [value])}
                    max={100}
                    min={10}
                    step={5}
                  />
                </div>
              </div>
            )}

            <Button
              type="button"
              onClick={handleCompress}
              disabled={isCompressing}
              className="w-full"
              size="lg"
            >
              {isCompressing ? (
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
                  {progress
                    ? `Mengompresi ${progress.done}/${progress.total}...`
                    : "Sedang Mengompresi..."}
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  <FileDownIcon className="w-4 h-4" />
                  Kompres PDF
                </span>
              )}
            </Button>
          </CardContent>
        </Card>
      )}

      {compressedBlob && file && (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-normal flex items-center gap-2">
              <CheckCircle2Icon className="w-5 h-5 text-green-600" />
              Kompresi Berhasil
            </CardTitle>
            <CardDescription>
              {compressionMethod === "raster"
                ? `File dirender ulang dengan pilihan ${currentPreset.name}.`
                : `Dokumen sudah efisien dan dioptimalkan dengan pilihan ${currentPreset.name}.`}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              <div className="p-4 border border-input rounded-lg text-center">
                <p className="text-xs text-muted-foreground mb-1">Ukuran Asli</p>
                <p className="text-lg font-semibold">{formatBytes(originalSize)}</p>
              </div>
              <div className="p-4 border border-input rounded-lg text-center">
                <p className="text-xs text-muted-foreground mb-1">Ukuran Hasil</p>
                <p className="text-lg font-semibold text-green-600">{formatBytes(compressedSize)}</p>
              </div>
              <div className="p-4 border border-input rounded-lg text-center col-span-2 md:col-span-1">
                <p className="text-xs text-muted-foreground mb-1">Penghematan</p>
                <p className="text-lg font-semibold text-green-600">
                  {reduction > 0 ? `${reduction}%` : "0%"}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 p-3 bg-muted/50 rounded-lg text-xs text-muted-foreground">
              <InfoIcon className="w-4 h-4 shrink-0" />
              <p>
                {compressionMethod === "raster"
                  ? "Halaman dirender ulang sebagai gambar agar ukuran turun. Lapisan teks tetap disertakan sehingga PDF masih bisa dicari."
                  : "Dokumen ini sudah efisien. Metadata dan struktur PDF dioptimalkan tanpa mengubah tampilan maupun teks."}
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <Button
                type="button"
                onClick={handleDownload}
                className="w-full sm:flex-1 flex items-center gap-2"
                size="lg"
              >
                <DownloadIcon className="w-4 h-4" />
                Unduh PDF Terkompresi
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => setCompressedBlob(null)}
                className="w-full sm:flex-1"
              >
                Kompres File Lain
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
