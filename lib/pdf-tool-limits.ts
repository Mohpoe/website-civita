import { currentUser } from "@clerk/nextjs/server";
import { sql } from "@/lib/utils";

/**
 * Tingkat akses tool PDF.
 *
 * Urutannya dari paling rendah ke paling tinggi: tamu → user → pembeli → staf.
 * Nilai ini juga dipakai sebagai `kind` identitas PDF to Word.
 */
export type PdfToolTier = "guest" | "user" | "buyer" | "admin";

export type PdfToolLimits = {
  tier: PdfToolTier;
  /** Jumlah file maksimal per proses (tool client). */
  maxFiles: number;
  /** Ukuran maksimal per file PDF (MB). */
  maxPdfMb: number;
  /** Ukuran maksimal per file gambar (MB). */
  maxImageMb: number;
  /** Ukuran maksimal PDF untuk PDF to Word (MB). */
  pdfToWordMaxMb: number;
  /** Jumlah halaman maksimal PDF to Word. */
  pdfToWordMaxPages: number;
};

const LIMITS: Record<PdfToolTier, Omit<PdfToolLimits, "tier">> = {
  guest: {
    maxFiles: 5,
    maxPdfMb: 10,
    maxImageMb: 10,
    pdfToWordMaxMb: 5,
    pdfToWordMaxPages: 10,
  },
  user: {
    maxFiles: 10,
    maxPdfMb: 20,
    maxImageMb: 20,
    pdfToWordMaxMb: 10,
    pdfToWordMaxPages: 20,
  },
  buyer: {
    maxFiles: 40,
    maxPdfMb: 100,
    maxImageMb: 50,
    pdfToWordMaxMb: 20,
    pdfToWordMaxPages: 50,
  },
  admin: {
    maxFiles: 100,
    maxPdfMb: 250,
    maxImageMb: 100,
    pdfToWordMaxMb: 50,
    pdfToWordMaxPages: 100,
  },
};

export function limitsForTier(tier: PdfToolTier): PdfToolLimits {
  return { tier, ...LIMITS[tier] };
}

export function isStaffRole(role: unknown): boolean {
  return role === "admin" || role === "superadmin";
}

/**
 * Apakah user punya minimal satu transaksi sukses, baik produk maupun jasa.
 * Database error tidak boleh menurunkan hak pembeli; hasilnya false dan
 * pemanggil memakai tingkat user biasa.
 */
export async function hasSuccessfulTransaction(userId: string): Promise<boolean> {
  try {
    const rows = (await sql`
      SELECT 1 AS purchased
      FROM orders
      WHERE user_id = ${userId} AND status = 'success'
      UNION ALL
      SELECT 1 AS purchased
      FROM service_orders
      WHERE user_id = ${userId} AND status = 'success'
      LIMIT 1
    `) as { purchased: number }[];

    return rows.length > 0;
  } catch (error) {
    console.warn(
      "[pdf-tools] gagal memeriksa status pembeli:",
      (error as Error).message,
    );
    return false;
  }
}

/** Tentukan tingkat pengguna saat ini dari sesi Clerk + riwayat transaksi. */
export async function getPdfToolTier(): Promise<PdfToolTier> {
  const user = await currentUser();
  if (!user) return "guest";
  if (isStaffRole(user.publicMetadata.role)) return "admin";

  return (await hasSuccessfulTransaction(user.id)) ? "buyer" : "user";
}

export async function getPdfToolLimits(): Promise<PdfToolLimits> {
  return limitsForTier(await getPdfToolTier());
}
