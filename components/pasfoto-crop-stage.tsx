"use client";

import {
  clampCropFocus,
  clampZoom,
  computeCropRect,
  getCropViewport,
  type CropState,
  type DecodedPhoto,
} from "@/lib/pasfoto-canvas";
import { cn } from "@/lib/utils";
import { MinusIcon, PlusIcon, RotateCcwIcon } from "lucide-react";
import {
  useEffect,
  useMemo,
  useRef,
  type KeyboardEvent,
  type PointerEvent,
} from "react";

type DragState = {
  pointerId: number;
  startX: number;
  startY: number;
  focusX: number;
  focusY: number;
  rectWidth: number;
  rectHeight: number;
  viewportWidth: number;
  viewportHeight: number;
};

/** Area pratinjau crop interaktif dengan geser, zoom, dan kontrol keyboard. */
export function PasfotoCropStage({
  photo,
  aspect,
  crop,
  onCropChange,
}: {
  photo: DecodedPhoto;
  aspect: number;
  crop: CropState;
  onCropChange: (crop: CropState) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const dragRef = useRef<DragState | null>(null);

  const preview = useMemo(() => {
    const maxSide = 720;
    const safeAspect = aspect > 0 ? aspect : 1;
    if (safeAspect >= 1) {
      return {
        width: maxSide,
        height: Math.max(1, Math.round(maxSide / safeAspect)),
      };
    }
    return {
      width: Math.max(1, Math.round(maxSide * safeAspect)),
      height: maxSide,
    };
  }, [aspect]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    if (canvas.width !== preview.width) canvas.width = preview.width;
    if (canvas.height !== preview.height) canvas.height = preview.height;

    const context = canvas.getContext("2d");
    if (!context) return;

    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, preview.width, preview.height);

    const cropRect = computeCropRect(photo.width, photo.height, aspect, crop);
    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = "high";
    context.drawImage(
      photo.canvas,
      cropRect.x,
      cropRect.y,
      cropRect.width,
      cropRect.height,
      0,
      0,
      preview.width,
      preview.height,
    );
  }, [photo, aspect, crop, preview]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const handleWheel = (event: WheelEvent) => {
      if (event.deltaY === 0) return;
      event.preventDefault();

      const direction = event.deltaY < 0 ? 1 : -1;
      const zoom = clampZoom(crop.zoom + direction * 0.1);
      if (zoom === crop.zoom) return;

      const focus = clampCropFocus(
        photo.width,
        photo.height,
        aspect,
        zoom,
        crop.focusX,
        crop.focusY,
      );
      onCropChange({ zoom, focusX: focus.focusX, focusY: focus.focusY });
    };

    canvas.addEventListener("wheel", handleWheel, { passive: false });
    return () => canvas.removeEventListener("wheel", handleWheel);
  }, [photo, aspect, crop, onCropChange]);

  const applyCrop = (next: CropState) => {
    const zoom = clampZoom(next.zoom);
    const focus = clampCropFocus(
      photo.width,
      photo.height,
      aspect,
      zoom,
      next.focusX,
      next.focusY,
    );
    onCropChange({ zoom, focusX: focus.focusX, focusY: focus.focusY });
  };

  const handlePointerDown = (event: PointerEvent<HTMLCanvasElement>) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const rect = event.currentTarget.getBoundingClientRect();
    const viewport = getCropViewport(
      photo.width,
      photo.height,
      aspect,
      crop.zoom,
    );

    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      focusX: crop.focusX,
      focusY: crop.focusY,
      rectWidth: Math.max(1, rect.width),
      rectHeight: Math.max(1, rect.height),
      viewportWidth: viewport.width,
      viewportHeight: viewport.height,
    };
  };

  const handlePointerMove = (event: PointerEvent<HTMLCanvasElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;

    const deltaX = event.clientX - drag.startX;
    const deltaY = event.clientY - drag.startY;
    const sourceDeltaX =
      deltaX * (drag.viewportWidth / drag.rectWidth);
    const sourceDeltaY =
      deltaY * (drag.viewportHeight / drag.rectHeight);

    applyCrop({
      zoom: crop.zoom,
      focusX: drag.focusX - sourceDeltaX / photo.width,
      focusY: drag.focusY - sourceDeltaY / photo.height,
    });
  };

  const stopDragging = (event: PointerEvent<HTMLCanvasElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    dragRef.current = null;
    if (event.currentTarget.hasPointerCapture?.(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLCanvasElement>) => {
    const step = event.shiftKey ? 0.05 : 0.015;
    const next = { ...crop };

    if (event.key === "ArrowLeft") next.focusX -= step;
    else if (event.key === "ArrowRight") next.focusX += step;
    else if (event.key === "ArrowUp") next.focusY -= step;
    else if (event.key === "ArrowDown") next.focusY += step;
    else if (event.key === "+" || event.key === "=") next.zoom += 0.1;
    else if (event.key === "-" || event.key === "_") next.zoom -= 0.1;
    else return;

    event.preventDefault();
    applyCrop(next);
  };

  const handleReset = () => {
    dragRef.current = null;
    applyCrop({ focusX: 0.5, focusY: 0.5, zoom: 1 });
  };

  return (
    <div className="space-y-4">
      <div
        className="mx-auto w-full"
        style={{ maxWidth: aspect >= 1 ? "28rem" : "20rem" }}
      >
        <canvas
          ref={canvasRef}
          width={preview.width}
          height={preview.height}
          tabIndex={0}
          aria-label="Pratinjau pasfoto. Geser untuk mengatur posisi foto, gunakan tombol panah untuk menggeser dan tombol plus atau minus untuk zoom."
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={stopDragging}
          onPointerCancel={stopDragging}
          onLostPointerCapture={stopDragging}
          onKeyDown={handleKeyDown}
          className="nb block h-auto w-full cursor-grab touch-none rounded-md bg-white select-none active:cursor-grabbing focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
        />
      </div>

      <div className="space-y-3">
        <div>
          <div className="flex items-center justify-between text-xs font-semibold">
            <span>Zoom</span>
            <span className="tabular-nums text-ink-soft">
              {crop.zoom.toFixed(2)}×
            </span>
          </div>
          <div className="mt-1.5 flex items-center gap-2">
            <button
              type="button"
              onClick={() => applyCrop({ ...crop, zoom: crop.zoom - 0.15 })}
              aria-label="Perkecil foto"
              className="nb-sm nb-press flex size-8 shrink-0 items-center justify-center rounded-md bg-paper text-ink hover:bg-paper-2 disabled:opacity-50"
              disabled={crop.zoom <= 1}
            >
              <MinusIcon className="size-4" />
            </button>
            <input
              type="range"
              min={1}
              max={4}
              step={0.01}
              value={crop.zoom}
              onChange={(event) =>
                applyCrop({ ...crop, zoom: Number(event.target.value) })
              }
              aria-label="Zoom foto"
              className="h-2 min-w-0 flex-1 cursor-pointer accent-ink"
            />
            <button
              type="button"
              onClick={() => applyCrop({ ...crop, zoom: crop.zoom + 0.15 })}
              aria-label="Perbesar foto"
              className="nb-sm nb-press flex size-8 shrink-0 items-center justify-center rounded-md bg-paper text-ink hover:bg-paper-2 disabled:opacity-50"
              disabled={crop.zoom >= 4}
            >
              <PlusIcon className="size-4" />
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-[11px] leading-relaxed text-ink-soft">
            Geser foto di area pratinjau untuk memilih bagian yang ditampilkan.
            Gulir untuk zoom, atau gunakan tombol panah untuk geser presisi.
          </p>
          <button
            type="button"
            onClick={handleReset}
            className={cn(
              "nb-sm nb-press inline-flex shrink-0 items-center gap-1.5 rounded-md bg-paper px-3 py-1.5 text-[11px] font-semibold text-ink hover:bg-paper-2",
            )}
          >
            <RotateCcwIcon className="size-3.5" /> Reset
          </button>
        </div>
      </div>
    </div>
  );
}
