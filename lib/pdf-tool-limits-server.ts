import { auth, currentUser } from "@clerk/nextjs/server";
import { resolveRoleFromSessionClaims } from "@/lib/auth";
import { sql } from "@/lib/utils";
import {
  isStaffRole,
  limitsForTier,
  type PdfToolLimits,
  type PdfToolTier,
} from "@/lib/pdf-tool-limits";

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
  const { userId, sessionClaims } = await auth();
  if (!userId) return "guest";

  const claimsRole = resolveRoleFromSessionClaims(sessionClaims);
  const role = claimsRole.known
    ? claimsRole.role
    : ((await currentUser())?.publicMetadata.role as string | undefined);

  if (isStaffRole(role)) return "admin";

  return (await hasSuccessfulTransaction(userId)) ? "buyer" : "user";
}

export async function getPdfToolLimits(): Promise<PdfToolLimits> {
  return limitsForTier(await getPdfToolTier());
}
