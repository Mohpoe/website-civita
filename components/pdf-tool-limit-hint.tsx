"use client";

import { InfoIcon } from "lucide-react";
import Link from "next/link";
import { useClerk } from "@clerk/nextjs";
import { usePdfToolLimits } from "@/components/pdf-tool-limits-provider";

/**
 * Ringkasan batas yang sedang berlaku + ajakan menaikkan batas.
 *
 * Tamu diarahkan masuk; user yang sudah masuk tetapi belum pernah bertransaksi
 * diarahkan membeli produk/jasa. Staf dan pembeli hanya melihat batasnya.
 */
export function PdfToolLimitHint({
  kind = "files",
}: {
  kind?: "files" | "pdf-to-word";
}) {
  const clerk = useClerk();
  const limits = usePdfToolLimits();

  const summary =
    kind === "pdf-to-word"
      ? `Batas kamu: PDF ${limits.pdfToWordMaxMb} MB · ${limits.pdfToWordMaxPages} halaman.`
      : `Batas kamu: ${limits.maxFiles} file · PDF ${limits.maxPdfMb} MB · gambar ${limits.maxImageMb} MB.`;

  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-lg border border-ink/15 bg-paper-2/60 px-3 py-2 text-xs text-ink-soft">
      <InfoIcon className="size-4 shrink-0" />
      <span>{summary}</span>
      {limits.tier === "guest" && (
        <button
          type="button"
          onClick={() => clerk.openSignIn()}
          className="font-semibold text-ink underline underline-offset-2 hover:text-coral-deep"
        >
          Masuk untuk batas lebih besar
        </button>
      )}
      {limits.tier === "user" && (
        <span>
          <Link
            href="/produk"
            className="font-semibold text-ink underline underline-offset-2 hover:text-coral-deep"
          >
            Beli produk
          </Link>{" "}
          atau{" "}
          <Link
            href="/jasa"
            className="font-semibold text-ink underline underline-offset-2 hover:text-coral-deep"
          >
            jasa
          </Link>{" "}
          untuk batas lebih besar.
        </span>
      )}
    </div>
  );
}
