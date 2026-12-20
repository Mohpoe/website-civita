"use client";

import { ROUTES } from "@/lib/constants";
import { getToolCategory, type PdfTool } from "@/lib/pdf-tools";
import { getRelatedTools } from "@/lib/tool-search";
import { ArrowRight, Search as SearchIcon } from "lucide-react";
import Link from "next/link";

function CrossNavToolCard({ tool }: { tool: PdfTool }) {
  const Icon = tool.icon;
  const categoryLabel = getToolCategory(tool.category).label;

  return (
    <Link
      href={tool.href}
      className="nb-sm nb-hover group flex items-center gap-3 rounded-lg bg-paper p-4"
    >
      <div
        className={`flex size-10 shrink-0 items-center justify-center rounded-md border-2 border-ink text-on-accent ${
          tool.accent === "red" ? "bg-coral" : "bg-butter"
        }`}
      >
        <Icon className="size-5" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="text-sm font-bold leading-tight">{tool.name}</div>
        <div className="mt-0.5 text-xs leading-snug text-ink-soft">
          {tool.shortName !== tool.name ? `${tool.shortName} · ` : ""}
          {categoryLabel}
        </div>
      </div>
      <ArrowRight className="size-4 shrink-0 opacity-60 transition-all group-hover:translate-x-0.5 group-hover:opacity-100" />
    </Link>
  );
}

export function PdfToolsCrossNav({ currentHref }: { currentHref: string }) {
  const { related, others } = getRelatedTools(currentHref);
  const hasRelated = related.length > 0;
  const primaryTools = hasRelated ? related : others;

  if (primaryTools.length === 0) return null;

  return (
    <section aria-label="Alat lainnya" className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold tracking-tight">
            {hasRelated ? "Alat Terkait" : "Alat Lainnya"}
          </h2>
          <p className="mt-1 text-xs text-ink-soft">
            {hasRelated
              ? "Alat lain dalam kategori yang sama."
              : "Jelajahi alat gratis lainnya di CIVITA."}
          </p>
        </div>
        <Link
          href={ROUTES.TOOLS}
          className="nb-sm nb-press inline-flex items-center gap-2 rounded-md bg-paper px-3 py-2 text-xs font-semibold text-ink hover:bg-paper-2"
        >
          <SearchIcon className="size-3.5" />
          Cari semua alat
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {primaryTools.map((tool) => (
          <CrossNavToolCard key={tool.id} tool={tool} />
        ))}
      </div>

      {hasRelated && others.length > 0 ? (
        <div className="space-y-3">
          <h3 className="text-sm font-bold">Alat Lainnya</h3>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {others.map((tool) => (
              <CrossNavToolCard key={tool.id} tool={tool} />
            ))}
          </div>
        </div>
      ) : null}
    </section>
  );
}
