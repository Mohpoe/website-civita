"use client";

import { PasfotoCropStage } from "@/components/pasfoto-crop-stage";
import { buttonVariants } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { getErrorMessage } from "@/lib/errors";
import {
  decodePhotoFile,
  downloadBlob,
  exportSheet,
  exportSinglePhoto,
  validatePhotoFile,
  type CropState,
  type DecodedPhoto,
  type PhotoExportFormat,
} from "@/lib/pasfoto-canvas";
import {
  PASFOTO_DPI,
  PASFOTO_PRESETS,
  PASFOTO_SIZE_GROUPS,
  SHEET_PAPERS,
  computeSheetLayout,
  getPhotoPixelSize,
  parseCustomPhotoSize,
  photoSizeSlug,
  type CustomSizeUnit,
  type PhotoSizeSpec,
  type SheetPaperId,
} from "@/lib/pasfoto-sizes";
import { fileDropActiveClass, useFileDrop } from "@/lib/use-file-drop";
import { cn } from "@/lib/utils";
import {
  CameraIcon,
  CheckIcon,
  DownloadIcon,
  ImageIcon,
  ImagePlusIcon,
  Loader2Icon,
  PrinterIcon,
  ShieldCheckIcon,
  Trash2Icon,
  UploadIcon,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState, type ChangeEvent } from "react";

const DEFAULT_SIZE_ID = "3x4";
const FALLBACK_SIZE: PhotoSizeSpec =
  PASFOTO_PRESETS.find((preset) => preset.id === DEFAULT_SIZE_ID) ??
  PASFOTO_PRESETS[0];

const INITIAL_CROP: CropState = { focusX: 0.5, focusY: 0.5, zoom: 1 };

export function PasfotoTool() {
  const [photo, setPhoto] = useState<DecodedPhoto | null>(null);
  const [isDecoding, setIsDecoding] = useState(false);
  const [isExportingSingle, setIsExportingSingle] = useState(false);
  const [isExportingSheet, setIsExportingSheet] = useState(false);
  const [selectedSizeId, setSelectedSizeId] = useState(DEFAULT_SIZE_ID);
  const [customWidth, setCustomWidth] = useState("3.5");
  const [customHeight, setCustomHeight] = useState("4.5");
  const [customUnit, setCustomUnit] = useState<CustomSizeUnit>("cm");
  const [crop, setCrop] = useState<CropState>(INITIAL_CROP);
  const [format, setFormat] = useState<PhotoExportFormat>("jpeg");
  const [paperId, setPaperId] = useState<SheetPaperId>("4r");
  const [cutLines, setCutLines] = useState(true);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const { isDragging, handlers } = useFileDrop(fileInputRef, {
    multiple: false,
    disabled: isDecoding,
  });

  // Lepaskan memori kanvas kerja saat foto diganti, dihapus, atau komponen
  // ditinggalkan.
  useEffect(() => {
    if (!photo) return;
    return () => {
      photo.canvas.width = 0;
      photo.canvas.height = 0;
    };
  }, [photo]);

  const selectedPreset =
    PASFOTO_PRESETS.find((preset) => preset.id === selectedSizeId) ?? null;
  const isCustomSize = selectedSizeId === "custom";
  const customResult = useMemo(
    () => parseCustomPhotoSize(customWidth, customHeight, customUnit),
    [customWidth, customHeight, customUnit],
  );
  const activeSize: PhotoSizeSpec | null = isCustomSize
    ? customResult.ok
      ? customResult.size
      : null
    : selectedPreset;
  const previewSize = activeSize ?? FALLBACK_SIZE;

  const pixelSize = useMemo(
    () =>
      getPhotoPixelSize(
        previewSize.widthMm,
        previewSize.heightMm,
        PASFOTO_DPI,
      ),
    [previewSize],
  );
  const aspect = pixelSize.width / pixelSize.height;

  const paper = useMemo(
    () => SHEET_PAPERS.find((item) => item.id === paperId) ?? SHEET_PAPERS[0],
    [paperId],
  );
  const sheetLayout = useMemo(
    () =>
      computeSheetLayout(
        paper,
        previewSize.widthMm,
        previewSize.heightMm,
        PASFOTO_DPI,
      ),
    [paper, previewSize],
  );

  const extension = format === "png" ? "png" : "jpg";
  const formatLabel = format === "png" ? "PNG" : "JPG";

  const handleFile = async (file: File) => {
    const validationError = validatePhotoFile(file);
    if (validationError) {
      toast.add({
        type: "error",
        description: validationError,
        priority: "high",
      });
      return;
    }

    setIsDecoding(true);
    try {
      const decoded = await decodePhotoFile(file);
      setPhoto(decoded);
      setCrop(INITIAL_CROP);
      toast.add({
        type: "success",
        description: "Foto siap diatur. Pilih ukuran pasfoto yang diinginkan.",
      });
    } catch (error) {
      const message = getErrorMessage(error, "Gagal membaca foto.");
      toast.add({
        type: "error",
        description: message,
        priority: "high",
      });
    } finally {
      setIsDecoding(false);
    }
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (file) void handleFile(file);
  };

  const handleRemovePhoto = () => {
    setPhoto(null);
    setCrop(INITIAL_CROP);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleDownloadPhoto = async () => {
    if (!photo || !activeSize || isExportingSingle) return;
    setIsExportingSingle(true);

    try {
      const blob = await exportSinglePhoto(
        photo,
        activeSize,
        crop,
        format,
        PASFOTO_DPI,
      );
      const filename = `pasfoto-${photoSizeSlug(
        activeSize.widthMm,
        activeSize.heightMm,
      )}-${PASFOTO_DPI}dpi.${extension}`;
      downloadBlob(blob, filename);
      toast.add({
        title: "Foto siap diunduh",
        description: `Pasfoto ${activeSize.label} berhasil dibuat di browser.`,
        type: "success",
      });
    } catch (error) {
      toast.add({
        title: "Gagal membuat pasfoto",
        description: getErrorMessage(error, "Silakan coba lagi."),
        type: "error",
        priority: "high",
      });
    } finally {
      setIsExportingSingle(false);
    }
  };

  const handleDownloadSheet = async () => {
    if (!photo || !activeSize || isExportingSheet || sheetLayout.count < 1) {
      return;
    }
    setIsExportingSheet(true);

    try {
      const { blob, layout } = await exportSheet(
        photo,
        activeSize,
        crop,
        paper,
        cutLines,
        format,
        PASFOTO_DPI,
      );
      const filename = `lembar-pasfoto-${photoSizeSlug(
        activeSize.widthMm,
        activeSize.heightMm,
      )}-${paper.id}-${PASFOTO_DPI}dpi.${extension}`;
      downloadBlob(blob, filename);
      toast.add({
        title: "Lembar cetak siap diunduh",
        description: `${layout.count} salinan pasfoto ${activeSize.label} pada kertas ${paper.label}.`,
        type: "success",
      });
    } catch (error) {
      toast.add({
        title: "Gagal membuat lembar cetak",
        description: getErrorMessage(error, "Silakan coba lagi."),
        type: "error",
        priority: "high",
      });
    } finally {
      setIsExportingSheet(false);
    }
  };

  const customStep = customUnit === "cm" ? 0.1 : 1;
  const customMin = customUnit === "cm" ? 0.5 : 5;
  const canExport = Boolean(photo && activeSize);

  const handleUnitChange = (nextUnit: CustomSizeUnit) => {
    if (nextUnit === customUnit) return;
    const convert = (value: string) => {
      const parsed = Number(value.trim().replace(",", "."));
      if (!Number.isFinite(parsed)) return value;
      const converted = nextUnit === "mm" ? parsed * 10 : parsed / 10;
      return String(Math.round(converted * 100) / 100);
    };
    setCustomWidth(convert(customWidth));
    setCustomHeight(convert(customHeight));
    setCustomUnit(nextUnit);
  };

  return (
    <div className="space-y-6">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
        onChange={handleFileChange}
        className="sr-only"
        aria-label="Pilih foto untuk dijadikan pasfoto"
      />

      <section className="space-y-3">
        <div>
          <h2 className="text-sm font-bold">1. Pilih foto</h2>
          <p className="mt-0.5 text-xs text-ink-soft">
            Gunakan foto wajah yang jelas. File tidak pernah dikirim ke server.
          </p>
        </div>

        {photo ? (
          <div
            {...handlers}
            className={cn(
              "flex flex-col gap-3 rounded-lg border-2 border-ink bg-paper-2 p-3 transition-colors sm:flex-row sm:items-center sm:justify-between",
              isDragging && "bg-sage/25 ring-2 ring-ink/25",
            )}
          >
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-md border-2 border-ink bg-sky text-on-accent">
                <ImageIcon className="size-5" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold">{photo.fileName}</p>
                <p className="text-xs text-ink-soft">
                  Sumber {photo.width}×{photo.height} px
                </p>
              </div>
            </div>
            <div className="flex shrink-0 gap-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isDecoding}
                className="nb-sm nb-press inline-flex h-9 items-center justify-center gap-1.5 rounded-md bg-paper px-3 text-xs font-semibold text-ink hover:bg-paper-2 disabled:opacity-60"
              >
                {isDecoding ? (
                  <Loader2Icon className="size-3.5 animate-spin" />
                ) : (
                  <UploadIcon className="size-3.5" />
                )}
                Ganti foto
              </button>
              <button
                type="button"
                onClick={handleRemovePhoto}
                disabled={isDecoding}
                aria-label="Hapus foto"
                className="nb-sm nb-press inline-flex size-9 items-center justify-center rounded-md bg-paper text-ink hover:bg-paper-2 disabled:opacity-60"
              >
                <Trash2Icon className="size-3.5" />
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            {...handlers}
            onClick={() => fileInputRef.current?.click()}
            disabled={isDecoding}
            className={cn(
              "flex w-full flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed px-4 py-10 text-center transition-colors disabled:cursor-wait",
              fileDropActiveClass(isDragging),
            )}
          >
            <span className="flex size-12 items-center justify-center rounded-md border-2 border-ink bg-butter text-on-accent">
              {isDecoding ? (
                <Loader2Icon className="size-6 animate-spin" />
              ) : (
                <ImagePlusIcon className="size-6" />
              )}
            </span>
            <span className="text-sm font-bold">
              {isDecoding
                ? "Membaca foto..."
                : "Pilih atau tarik foto ke sini"}
            </span>
            <span className="text-xs leading-relaxed text-ink-soft">
              JPG, PNG, atau WebP • maks. 25 MB
              <br />
              Diproses langsung di browser ini
            </span>
            <span
              className={cn(
                buttonVariants({ variant: "default" }),
                "nb-sm nb-press pointer-events-none mt-1 h-9 bg-ink px-4 text-xs font-semibold text-paper hover:bg-ink",
              )}
            >
              <CameraIcon className="mr-1.5 size-3.5" /> Pilih foto
            </span>
          </button>
        )}
      </section>

      <section className="space-y-3 border-t-2 border-ink/10 pt-5">
        <div>
          <h2 className="text-sm font-bold">2. Pilih ukuran pasfoto</h2>
          <p className="mt-0.5 text-xs text-ink-soft">
            Ukuran umum Indonesia tersedia lebih dulu, lengkap dengan standar
            internasional dan ukuran custom.
          </p>
        </div>

        <div className="space-y-3">
          {PASFOTO_SIZE_GROUPS.map((group) => (
            <div key={group.category}>
              <p className="text-[11px] font-semibold uppercase tracking-widest text-ink-soft">
                {group.title}
              </p>
              <div className="mt-1.5 flex flex-wrap gap-2">
                {PASFOTO_PRESETS.filter(
                  (preset) => preset.category === group.category,
                ).map((preset) => {
                  const selected = selectedSizeId === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => setSelectedSizeId(preset.id)}
                      className={cn(
                        "nb-sm nb-press rounded-md px-3 py-1.5 text-xs font-semibold",
                        selected
                          ? "bg-coral text-on-accent"
                          : "bg-paper text-ink hover:bg-paper-2",
                      )}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}

          <div>
            <p className="text-[11px] font-semibold uppercase tracking-widest text-ink-soft">
              Ukuran custom
            </p>
            <div className="mt-1.5 flex flex-wrap items-end gap-2">
              <button
                type="button"
                aria-pressed={isCustomSize}
                onClick={() => setSelectedSizeId("custom")}
                className={cn(
                  "nb-sm nb-press rounded-md px-3 py-1.5 text-xs font-semibold",
                  isCustomSize
                    ? "bg-coral text-on-accent"
                    : "bg-paper text-ink hover:bg-paper-2",
                )}
              >
                Custom
              </button>

              {isCustomSize ? (
                <div className="flex flex-wrap items-end gap-2">
                  <label className="flex flex-col gap-1 text-[11px] font-semibold text-ink-soft">
                    Lebar
                    <input
                      type="number"
                      inputMode="decimal"
                      min={customMin}
                      step={customStep}
                      value={customWidth}
                      onChange={(event) => setCustomWidth(event.target.value)}
                      className="nb-sm h-9 w-20 rounded-md bg-paper px-2 text-sm font-normal text-ink"
                    />
                  </label>
                  <label className="flex flex-col gap-1 text-[11px] font-semibold text-ink-soft">
                    Tinggi
                    <input
                      type="number"
                      inputMode="decimal"
                      min={customMin}
                      step={customStep}
                      value={customHeight}
                      onChange={(event) => setCustomHeight(event.target.value)}
                      className="nb-sm h-9 w-20 rounded-md bg-paper px-2 text-sm font-normal text-ink"
                    />
                  </label>
                  <label className="flex flex-col gap-1 text-[11px] font-semibold text-ink-soft">
                    Satuan
                    <select
                      value={customUnit}
                      onChange={(event) =>
                        handleUnitChange(event.target.value as CustomSizeUnit)
                      }
                      className="nb-sm h-9 rounded-md bg-paper px-2 text-xs font-semibold text-ink"
                    >
                      <option value="cm">cm</option>
                      <option value="mm">mm</option>
                    </select>
                  </label>
                </div>
              ) : (
                <p className="pb-1 text-[11px] text-ink-soft">
                  Pilih untuk memasukkan ukuran sendiri (0,5–30 cm).
                </p>
              )}
            </div>
            {isCustomSize && !customResult.ok ? (
              <p className="mt-2 text-xs font-semibold text-destructive">
                {customResult.error}
              </p>
            ) : null}
          </div>
        </div>

        <div className="nb-sm flex flex-wrap items-center gap-x-3 gap-y-1 rounded-md bg-butter/60 px-3 py-2 text-xs">
          <span className="font-bold text-ink">
            Ukuran aktif: {activeSize ? activeSize.label : "—"}
          </span>
          {activeSize ? (
            <>
              <span className="text-ink-soft">
                {pixelSize.width}×{pixelSize.height} px
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-paper px-2 py-0.5 font-semibold text-ink">
                <CheckIcon className="size-3" /> {PASFOTO_DPI} DPI
              </span>
            </>
          ) : (
            <span className="text-destructive">
              Perbaiki ukuran custom untuk melanjutkan.
            </span>
          )}
        </div>
      </section>

      {photo ? (
        <div className="grid gap-5 border-t-2 border-ink/10 pt-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
          <section className="nb rounded-lg bg-paper-2 p-4 md:p-5">
            <h2 className="text-sm font-bold">3. Atur posisi &amp; skala</h2>
            <p className="mt-1 text-xs leading-relaxed text-ink-soft">
              Rasio bingkai mengikuti ukuran {previewSize.label}. Foto otomatis
              mengisi bingkai; geser dan zoom untuk mengatur bagian yang
              ditampilkan.
            </p>
            <div className="mt-4">
              <PasfotoCropStage
                photo={photo}
                aspect={aspect}
                crop={crop}
                onCropChange={setCrop}
              />
            </div>
          </section>

          <section className="space-y-4 nb rounded-lg bg-paper-2 p-4 md:p-5">
            <div>
              <h2 className="text-sm font-bold">4. Unduh hasil</h2>
              <p className="mt-1 text-xs leading-relaxed text-ink-soft">
                Pilih format file, lalu unduh satu pasfoto atau lembar cetak
                berisi banyak salinan.
              </p>
            </div>

            <div>
              <p className="text-[11px] font-semibold uppercase tracking-widest text-ink-soft">
                Format file
              </p>
              <div className="mt-1.5 grid grid-cols-2 gap-2">
                {(
                  [
                    { value: "jpeg", label: "JPG", note: "Disarankan" },
                    { value: "png", label: "PNG", note: "Lossless" },
                  ] as const
                ).map((option) => {
                  const selected = format === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => setFormat(option.value)}
                      className={cn(
                        "nb-sm nb-press rounded-md px-3 py-2 text-left text-xs font-semibold",
                        selected
                          ? "bg-ink text-paper"
                          : "bg-paper text-ink hover:bg-paper-2",
                      )}
                    >
                      <span className="block">{option.label}</span>
                      <span
                        className={cn(
                          "mt-0.5 block text-[10px] font-normal",
                          selected ? "text-paper/75" : "text-ink-soft",
                        )}
                      >
                        {option.note}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2 border-t-2 border-ink/10 pt-4">
              <p className="text-xs font-semibold">Foto tunggal</p>
              <p className="text-[11px] leading-relaxed text-ink-soft">
                {activeSize
                  ? `${activeSize.label} • ${pixelSize.width}×${pixelSize.height} px • ${PASFOTO_DPI} DPI (${formatLabel})`
                  : "Ukuran custom belum valid."}
              </p>
              <button
                type="button"
                onClick={handleDownloadPhoto}
                disabled={!canExport || isExportingSingle}
                className={cn(
                  buttonVariants({ variant: "default" }),
                  "nb-sm nb-press h-10 w-full bg-coral px-4 text-sm font-semibold text-on-accent hover:bg-coral disabled:cursor-not-allowed disabled:opacity-60",
                )}
              >
                {isExportingSingle ? (
                  <Loader2Icon className="mr-2 size-4 animate-spin" />
                ) : (
                  <DownloadIcon className="mr-2 size-4" />
                )}
                {isExportingSingle ? "Menyiapkan foto..." : "Unduh Foto"}
              </button>
            </div>

            <div className="space-y-2.5 border-t-2 border-ink/10 pt-4">
              <p className="text-xs font-semibold">Lembar cetak</p>
              <div className="grid grid-cols-2 gap-2">
                {SHEET_PAPERS.map((paperOption) => {
                  const selected = paperId === paperOption.id;
                  return (
                    <button
                      key={paperOption.id}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => setPaperId(paperOption.id)}
                      className={cn(
                        "nb-sm nb-press rounded-md px-3 py-2 text-left text-xs font-semibold",
                        selected
                          ? "bg-butter text-on-accent"
                          : "bg-paper text-ink hover:bg-paper-2",
                      )}
                    >
                      <span className="block">Kertas {paperOption.label}</span>
                      <span
                        className={cn(
                          "mt-0.5 block text-[10px] font-normal",
                          selected ? "text-on-accent/75" : "text-ink-soft",
                        )}
                      >
                        {paperOption.description}
                      </span>
                    </button>
                  );
                })}
              </div>

              <label className="flex items-start gap-2 text-[11px] leading-snug text-ink-soft">
                <input
                  type="checkbox"
                  checked={cutLines}
                  onChange={(event) => setCutLines(event.target.checked)}
                  className="mt-0.5 size-3.5 shrink-0 accent-ink"
                />
                Tampilkan garis potong tipis di sekeliling tiap pasfoto
              </label>

              {activeSize ? (
                sheetLayout.count > 0 ? (
                  <p className="nb-sm rounded-md bg-paper px-3 py-2 text-[11px] leading-relaxed text-ink-soft">
                    <span className="font-bold text-ink">
                      {sheetLayout.count} salinan
                    </span>{" "}
                    pasfoto {activeSize.label} pada kertas {paper.label} (
                    {sheetLayout.orientation === "portrait"
                      ? "potret"
                      : "lanskap"}
                    ) • {sheetLayout.pageWidthPx}×{sheetLayout.pageHeightPx} px
                    {formatLabel}
                  </p>
                ) : (
                  <p className="text-xs font-semibold text-destructive">
                    Ukuran pasfoto terlalu besar untuk kertas {paper.label}.
                  </p>
                )
              ) : null}

              <button
                type="button"
                onClick={handleDownloadSheet}
                disabled={
                  !canExport ||
                  isExportingSheet ||
                  sheetLayout.count < 1 ||
                  !activeSize
                }
                className={cn(
                  buttonVariants({ variant: "default" }),
                  "nb-sm nb-press h-10 w-full bg-ink px-4 text-sm font-semibold text-paper hover:bg-ink disabled:cursor-not-allowed disabled:opacity-60",
                )}
              >
                {isExportingSheet ? (
                  <Loader2Icon className="mr-2 size-4 animate-spin" />
                ) : (
                  <PrinterIcon className="mr-2 size-4" />
                )}
                {isExportingSheet
                  ? "Menyiapkan lembar cetak..."
                  : "Unduh Lembar Cetak"}
              </button>

              <p className="text-[10px] leading-relaxed text-ink-soft">
                Saat mencetak, pilih skala 100% / actual size (bukan fit to
                page) agar ukuran pasfoto tetap presisi.
              </p>
            </div>

            <p className="flex gap-2 rounded-md bg-sage/20 p-3 text-[11px] leading-relaxed text-ink-soft">
              <ShieldCheckIcon className="mt-0.5 size-4 shrink-0 text-ink" />
              Semua proses berjalan di browser. Foto tidak diunggah atau
              disimpan di server CIVITA.
            </p>
          </section>
        </div>
      ) : (
        <div className="nb rounded-lg bg-paper-2 p-5 text-sm leading-relaxed text-ink-soft">
          Pilih foto terlebih dahulu untuk mulai mengatur posisi, zoom, dan
          mengunduh pasfoto atau lembar cetak.
        </div>
      )}
    </div>
  );
}
