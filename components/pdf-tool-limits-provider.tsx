"use client";

import { useAuth } from "@clerk/nextjs";
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { limitsForTier, type PdfToolLimits } from "@/lib/pdf-tool-limits";

const GUEST_LIMITS = limitsForTier("guest");
const CACHE_TTL_MS = 5 * 60 * 1000;

type LimitsCache = {
  userId: string;
  limits: PdfToolLimits;
  fetchedAt: number;
};

// Cache modul supaya berpindah antar halaman tool tidak memicu request ulang.
let limitsCache: LimitsCache | null = null;

const PdfToolLimitsContext = createContext<PdfToolLimits>(GUEST_LIMITS);

export function PdfToolLimitsProvider({ children }: { children: ReactNode }) {
  const { isLoaded, isSignedIn, userId } = useAuth();
  const [resolved, setResolved] = useState<{
    userId: string;
    limits: PdfToolLimits;
  } | null>(null);

  useEffect(() => {
    if (!isLoaded || !isSignedIn || !userId) return;

    const controller = new AbortController();
    let cancelled = false;

    const applyLimits = (limits: PdfToolLimits) => {
      if (cancelled) return;
      setResolved({ userId, limits });
    };

    if (
      limitsCache &&
      limitsCache.userId === userId &&
      Date.now() - limitsCache.fetchedAt < CACHE_TTL_MS
    ) {
      // Cache dibaca setelah mount supaya render tetap murni.
      const cachedLimits = limitsCache.limits;
      Promise.resolve().then(() => applyLimits(cachedLimits));
      return () => {
        cancelled = true;
      };
    }

    fetch("/api/pdf-tools/limits", {
      cache: "no-store",
      signal: controller.signal,
    })
      .then((response) => (response.ok ? response.json() : null))
      .then((data: { limits?: PdfToolLimits } | null) => {
        if (cancelled || !data?.limits) return;
        limitsCache = { userId, limits: data.limits, fetchedAt: Date.now() };
        applyLimits(data.limits);
      })
      .catch(() => {
        // Biarkan batas tamu bila permintaan gagal/dibatalkan.
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [isLoaded, isSignedIn, userId]);

  const value = useMemo(() => {
    if (!isLoaded || !isSignedIn || !userId) return GUEST_LIMITS;
    if (resolved?.userId === userId) return resolved.limits;
    return GUEST_LIMITS;
  }, [isLoaded, isSignedIn, userId, resolved]);

  return (
    <PdfToolLimitsContext.Provider value={value}>
      {children}
    </PdfToolLimitsContext.Provider>
  );
}

export function usePdfToolLimits(): PdfToolLimits {
  return useContext(PdfToolLimitsContext);
}
