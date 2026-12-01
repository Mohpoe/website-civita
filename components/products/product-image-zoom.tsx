"use client";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { Maximize2, RotateCcw, ZoomIn, ZoomOut } from "lucide-react";
import Image from "next/image";
import { useState } from "react";

export function ProductImageZoom({
  src,
  alt,
  className,
}: {
  src: string;
  alt: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [zoom, setZoom] = useState(1);
  const percent = Math.round(zoom * 100);

  const zoomIn = () =>
    setZoom((value) => Math.min(4, Math.round((value + 0.25) * 100) / 100));
  const zoomOut = () =>
    setZoom((value) => Math.max(1, Math.round((value - 0.25) * 100) / 100));
  const toggleZoom = () => setZoom((value) => (value === 1 ? 2 : 1));

  const handleOpenChange = (next: boolean) => {
    setOpen(next);
    if (!next) setZoom(1);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`Perbesar gambar ${alt}`}
        className={cn(
          "nb group block w-full overflow-hidden rounded-lg bg-paper-2 p-0 text-left",
          className,
        )}
      >
        <div className="relative aspect-[4/3] w-full">
          <Image
            src={src}
            alt={alt}
            fill
            priority
            sizes="(max-width: 1024px) 100vw, 55vw"
            className="object-cover transition-transform duration-200 group-hover:scale-[1.02]"
          />
          <span className="absolute right-2 bottom-2 inline-flex items-center gap-1 rounded-full border-2 border-ink bg-paper/95 px-2 py-0.5 text-[10px] font-semibold text-ink shadow-[2px_2px_0_0_var(--ink)]">
            <Maximize2 className="size-3" /> Perbesar
          </span>
        </div>
      </button>

      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent className="sm:max-w-4xl">
          <DialogHeader>
            <DialogTitle className="pr-8 text-sm">{alt}</DialogTitle>
            <DialogDescription>
              Perbesar untuk melihat detail template. Klik dua kali gambar untuk zoom cepat.
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-muted-foreground">Pratinjau</span>
            <div className="flex items-center gap-1">
              <Button
                variant="outline"
                size="icon-sm"
                onClick={zoomOut}
                disabled={zoom <= 1}
                aria-label="Perkecil gambar"
              >
                <ZoomOut />
              </Button>
              <span className="w-12 text-center text-xs font-bold tabular-nums">
                {percent}%
              </span>
              <Button
                variant="outline"
                size="icon-sm"
                onClick={zoomIn}
                disabled={zoom >= 4}
                aria-label="Perbesar gambar"
              >
                <ZoomIn />
              </Button>
              <Button
                variant="outline"
                size="icon-sm"
                onClick={() => setZoom(1)}
                disabled={zoom === 1}
                aria-label="Kembalikan ukuran gambar"
              >
                <RotateCcw />
              </Button>
            </div>
          </div>

          <div className="dialog-scroll max-h-[62vh] overflow-auto rounded-md border-2 border-ink bg-paper-2 p-3">
            {/* eslint-disable-next-line @next/next/no-img-element -- gambar pratinjau perlu diperbesar bebas tanpa optimasi Next */}
            <img
              src={src}
              alt={alt}
              style={{ width: `${zoom * 100}%` }}
              className="mx-auto block h-auto max-w-none"
              onDoubleClick={toggleZoom}
              draggable={false}
            />
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
