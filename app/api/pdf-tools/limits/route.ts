import { NextResponse } from "next/server";
import { getPdfToolLimits } from "@/lib/pdf-tool-limits-server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Batas tool PDF untuk pengguna yang sedang masuk.
 *
 * Halaman tool dirender statis; komponen client mengambil batas dari sini
 * hanya ketika Clerk menyatakan pengguna sudah masuk. Penegakan batas tetap
 * dilakukan di server (khususnya PDF to Word).
 */
export async function GET() {
  try {
    const limits = await getPdfToolLimits();
    return NextResponse.json(
      { limits },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    console.error("[pdf-tools] gagal membaca batas:", error);
    return NextResponse.json(
      { error: "Gagal membaca batas tool." },
      { status: 500 },
    );
  }
}
