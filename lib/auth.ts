/**
 * Helper identitas user.
 *
 * Sebelumnya kode memakai `emailAddresses[0]`, yang belum tentu email utama
 * (primary). Akibatnya user dengan beberapa email bisa "kehilangan" riwayat
 * pembeliannya. Gunakan email primary, dengan fallback ke email pertama yang
 * terverifikasi.
 */
interface ClerkUserLike {
  primaryEmailAddress?: { emailAddress: string } | null;
  emailAddresses: { emailAddress: string; id: string }[];
  primaryEmailAddressId?: string | null;
}

/**
 * Ambil peran pengguna dari klaim sesi Clerk tanpa memanggil Clerk API.
 *
 * `known: false` berarti klaim `metadata` tidak tersedia di token (misalnya
 * token Clerk belum dikustomisasi), sehingga pemanggil sebaiknya fallback ke
 * `currentUser()` agar pemeriksaan admin tetap aman.
 */
export function resolveRoleFromSessionClaims(
  sessionClaims: unknown,
): { known: boolean; role?: string } {
  const metadata = (sessionClaims as { metadata?: unknown } | null | undefined)
    ?.metadata;

  if (!metadata || typeof metadata !== "object" || Array.isArray(metadata)) {
    return { known: false };
  }

  const role = (metadata as { role?: unknown }).role;
  return { known: true, role: typeof role === "string" ? role : undefined };
}

export function getPrimaryEmail(
  user: ClerkUserLike | null | undefined,
): string | null {
  if (!user) return null;

  const primaryFromId = user.primaryEmailAddressId
    ? user.emailAddresses.find((item) => item.id === user.primaryEmailAddressId)
    : undefined;

  return (
    user.primaryEmailAddress?.emailAddress ||
    primaryFromId?.emailAddress ||
    user.emailAddresses[0]?.emailAddress ||
    null
  );
}
