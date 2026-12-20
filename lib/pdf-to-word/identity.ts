import { auth, currentUser } from "@clerk/nextjs/server";
import { cookies, headers } from "next/headers";
import { createHash, randomUUID } from "node:crypto";
import { resolveRoleFromSessionClaims } from "@/lib/auth";
import { hasSuccessfulTransaction } from "@/lib/pdf-tool-limits-server";
import { isStaffRole, type PdfToolTier } from "@/lib/pdf-tool-limits";
import { PDF_TO_WORD_GUEST_COOKIE } from "./config";

export type PdfToWordIdentity = {
  kind: PdfToolTier;
  ownerKind: "guest" | "user";
  ownerId: string;
  ip: string;
  ipHash: string;
  label?: string;
};

function hashIp(ip: string): string {
  const salt =
    process.env.PDF_TO_WORD_IP_SALT ||
    process.env.CLERK_SECRET_KEY ||
    "civita-pdf-to-word";

  return createHash("sha256").update(`${salt}:${ip}`).digest("hex").slice(0, 24);
}

export async function getClientIp(): Promise<string> {
  const headerStore = await headers();
  const forwarded = headerStore.get("x-forwarded-for");

  if (forwarded) return forwarded.split(",")[0].trim();

  return headerStore.get("x-real-ip")?.trim() || "unknown";
}

/**
 * Tentukan siapa yang sedang memakai tool dan berapa kuotanya.
 *
 * Tamu dikenali lewat cookie httpOnly. Cookie ini hanya identitas kuota, bukan
 * data pribadi, dan tidak dipakai untuk melacak aktivitas lain.
 */
export async function getIdentity(options?: {
  /** Pemeriksaan status/unduhan hanya butuh pemilik, bukan tingkat kuota. */
  resolveTier?: boolean;
}): Promise<PdfToWordIdentity> {
  const resolveTier = options?.resolveTier ?? true;
  const ip = await getClientIp();
  const ipHash = hashIp(ip);
  const { userId, sessionClaims } = await auth();

  if (userId) {
    const claimsRole = resolveRoleFromSessionClaims(sessionClaims);
    const role = claimsRole.known
      ? claimsRole.role
      : ((await currentUser())?.publicMetadata.role as string | undefined);
    const isAdmin = isStaffRole(role);
    let kind: PdfToolTier = isAdmin ? "admin" : "user";

    if (!isAdmin && resolveTier) {
      if (await hasSuccessfulTransaction(userId)) kind = "buyer";
    }

    return {
      kind,
      ownerKind: "user",
      ownerId: userId,
      ip,
      ipHash,
    };
  }

  const cookieStore = await cookies();
  const existing = cookieStore.get(PDF_TO_WORD_GUEST_COOKIE)?.value;
  let guestId = existing && /^[a-z0-9-]{20,64}$/i.test(existing) ? existing : null;

  if (!guestId) {
    guestId = randomUUID();
    cookieStore.set({
      name: PDF_TO_WORD_GUEST_COOKIE,
      value: guestId,
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
    });
  }

  return {
    kind: "guest",
    ownerKind: "guest",
    ownerId: guestId,
    ip,
    ipHash,
  };
}
