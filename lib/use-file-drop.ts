"use client";

import { useCallback, useEffect, useState } from "react";
import type { DragEvent as ReactDragEvent, RefObject } from "react";

type FileDropOptions = {
  /** Izinkan lebih dari satu file (default: true). */
  multiple?: boolean;
  /** Nonaktifkan drop saat proses unggah sedang berjalan. */
  disabled?: boolean;
};

/**
 * Hook drag-and-drop untuk area upload.
 *
 * File yang dijatuhkan dimasukkan ke elemen `<input type="file">` yang sudah
 * ada, lalu event `change` dipicu. Dengan begitu validasi ukuran/format/jumlah
 * yang sudah ditulis di masing-masing komponen tetap dipakai — tidak ada aturan
 * ganda yang bisa berbeda.
 */
export function useFileDrop(
  inputRef: RefObject<HTMLInputElement | null>,
  options: FileDropOptions = {},
) {
  const { multiple = true, disabled = false } = options;
  const [isDragging, setIsDragging] = useState(false);

  // Cegah browser membuka file saat pengguna tidak sengaja menjatuhkannya di
  // luar kotak upload.
  useEffect(() => {
    const hasFiles = (event: DragEvent) =>
      Array.from(event.dataTransfer?.types ?? []).includes("Files");

    const prevent = (event: DragEvent) => {
      if (!hasFiles(event)) return;
      event.preventDefault();
    };

    window.addEventListener("dragover", prevent);
    window.addEventListener("drop", prevent);
    return () => {
      window.removeEventListener("dragover", prevent);
      window.removeEventListener("drop", prevent);
    };
  }, []);

  const onDragEnter = useCallback(
    (event: ReactDragEvent<HTMLElement>) => {
      if (disabled) return;
      event.preventDefault();
      event.stopPropagation();
      setIsDragging(true);
    },
    [disabled],
  );

  const onDragOver = useCallback(
    (event: ReactDragEvent<HTMLElement>) => {
      if (disabled) return;
      event.preventDefault();
      event.stopPropagation();
      if (event.dataTransfer) event.dataTransfer.dropEffect = "copy";
      setIsDragging(true);
    },
    [disabled],
  );

  const onDragLeave = useCallback(
    (event: ReactDragEvent<HTMLElement>) => {
      if (disabled) return;
      event.preventDefault();
      event.stopPropagation();

      // Abaikan perpindahan antar elemen di dalam area drop.
      const related = event.relatedTarget as Node | null;
      if (related && event.currentTarget.contains(related)) return;
      setIsDragging(false);
    },
    [disabled],
  );

  const onDrop = useCallback(
    (event: ReactDragEvent<HTMLElement>) => {
      if (disabled) return;
      event.preventDefault();
      event.stopPropagation();
      setIsDragging(false);

      const files = Array.from(event.dataTransfer?.files ?? []);
      if (files.length === 0) return;

      const input = inputRef.current;
      if (!input) return;

      const selected = multiple ? files : files.slice(0, 1);
      const transfer = new DataTransfer();
      for (const file of selected) {
        transfer.items.add(file);
      }

      input.files = transfer.files;
      input.dispatchEvent(new Event("change", { bubbles: true }));
    },
    [disabled, inputRef, multiple],
  );

  return {
    isDragging,
    handlers: { onDragEnter, onDragOver, onDragLeave, onDrop },
  };
}

/** Kelas sorotan yang dipakai bersama agar tampilan konsisten. */
export function fileDropActiveClass(isDragging: boolean): string {
  return isDragging
    ? "border-ink bg-sage/25 ring-2 ring-ink/25"
    : "border-input hover:bg-muted";
}
