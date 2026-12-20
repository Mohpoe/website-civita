"use client";

import { buttonVariants } from "@/components/ui/button";
import { PDF_TOOLS, TOOL_CATEGORIES, getToolCategory } from "@/lib/pdf-tools";
import {
  countToolsByCategory,
  filterTools,
  normalizeToolSearch,
  type ToolCategoryFilter,
} from "@/lib/tool-search";
import { cn } from "@/lib/utils";
import { ArrowRight, Search as SearchIcon, SearchX as SearchXIcon, X as XIcon } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";

const CATEGORY_COUNTS = countToolsByCategory();
const QUICK_PICK_TOOLS = PDF_TOOLS.filter((tool) => tool.quickPick);

export function ToolsDirectory({
  showQuickPicks = false,
  searchId = "tools-search",
  className,
}: {
  showQuickPicks?: boolean;
  searchId?: string;
  className?: string;
}) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<ToolCategoryFilter>("all");
  const searchInputRef = useRef<HTMLInputElement>(null);

  const filteredTools = useMemo(
    () => filterTools({ query, category }),
    [query, category],
  );
  const hasActiveFilter =
    normalizeToolSearch(query).length > 0 || category !== "all";
  const showQuickPicksNow = showQuickPicks && !hasActiveFilter;

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "/" || event.defaultPrevented) return;
      if (event.ctrlKey || event.metaKey || event.altKey) return;

      const target = event.target as HTMLElement | null;
      if (target) {
        const tag = target.tagName;
        if (
          tag === "INPUT" ||
          tag === "TEXTAREA" ||
          tag === "SELECT" ||
          target.isContentEditable
        ) {
          return;
        }
        if (target.closest('[role="dialog"]')) return;
      }

      event.preventDefault();
      searchInputRef.current?.focus();
      searchInputRef.current?.select();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const resetFilters = () => {
    setQuery("");
    setCategory("all");
    searchInputRef.current?.focus();
  };

  return (
    <div className={cn("space-y-5", className)}>
      <div className="space-y-3">
        <div className="relative">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink-soft" />
          <input
            ref={searchInputRef}
            id={searchId}
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Escape" && query) {
                event.preventDefault();
                setQuery("");
              }
            }}
            placeholder="Cari alat… mis. kompres pdf, gabung, atau pasfoto"
            aria-label="Cari alat gratis"
            aria-controls={`${searchId}-results`}
            autoComplete="off"
            enterKeyHint="search"
            className="nb-sm h-12 w-full rounded-lg bg-paper pr-14 pl-10 text-sm text-ink placeholder:text-ink-soft/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink [&::-webkit-search-cancel-button]:hidden"
          />
          <div className="absolute top-1/2 right-2.5 flex -translate-y-1/2 items-center">
            {query ? (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  searchInputRef.current?.focus();
                }}
                aria-label="Hapus pencarian"
                className="nb-sm nb-press flex size-8 items-center justify-center rounded-md bg-paper text-ink hover:bg-paper-2"
              >
                <XIcon className="size-3.5" />
              </button>
            ) : (
              <kbd
                aria-hidden="true"
                title="Tekan / untuk mencari"
                className="hidden rounded border border-ink/30 bg-paper-2 px-1.5 py-0.5 text-[10px] font-semibold text-ink-soft sm:inline-block"
              >
                /
              </kbd>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div
            role="group"
            aria-label="Filter kategori alat"
            className="flex flex-wrap gap-2"
          >
            <button
              type="button"
              aria-pressed={category === "all"}
              onClick={() => setCategory("all")}
              className={cn(
                "nb-sm nb-press inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold",
                category === "all"
                  ? "bg-ink text-paper"
                  : "bg-paper text-ink hover:bg-paper-2",
              )}
            >
              Semua{" "}
              <span className="text-[10px] tabular-nums opacity-75">
                {PDF_TOOLS.length}
              </span>
            </button>
            {TOOL_CATEGORIES.map((item) => {
              const selected = category === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setCategory(item.id)}
                  className={cn(
                    "nb-sm nb-press inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold",
                    selected
                      ? "bg-ink text-paper"
                      : "bg-paper text-ink hover:bg-paper-2",
                  )}
                >
                  {item.label}{" "}
                  <span className="text-[10px] tabular-nums opacity-75">
                    {CATEGORY_COUNTS[item.id]}
                  </span>
                </button>
              );
            })}
          </div>

          <p
            aria-live="polite"
            aria-atomic="true"
            className="text-[11px] font-semibold text-ink-soft tabular-nums"
          >
            {hasActiveFilter
              ? `${filteredTools.length} dari ${PDF_TOOLS.length} alat`
              : `${PDF_TOOLS.length} alat tersedia`}
          </p>
        </div>
      </div>

      {showQuickPicksNow ? (
        <section aria-label="Akses cepat alat" className="space-y-2">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
            <h3 className="text-xs font-bold uppercase tracking-widest text-ink">
              Mulai dari sini
            </h3>
            <p className="text-[11px] text-ink-soft">
              Akses cepat ke alat yang sering dibutuhkan.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {QUICK_PICK_TOOLS.map((tool) => {
              const Icon = tool.icon;
              return (
                <Link
                  key={tool.id}
                  href={tool.href}
                  className="nb-sm nb-hover flex items-center gap-2.5 rounded-lg bg-paper p-3"
                >
                  <span
                    className={cn(
                      "flex size-8 shrink-0 items-center justify-center rounded-md border-2 border-ink text-on-accent",
                      tool.accent === "red" ? "bg-coral" : "bg-butter",
                    )}
                  >
                    <Icon className="size-4" />
                  </span>
                  <span className="min-w-0 flex-1 truncate text-xs font-bold text-ink">
                    {tool.shortName}
                  </span>
                  <ArrowRight className="size-3.5 shrink-0 opacity-60" />
                </Link>
              );
            })}
          </div>
        </section>
      ) : null}

      <div id={`${searchId}-results`}>
        {filteredTools.length > 0 ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 md:gap-4">
            {filteredTools.map((tool) => {
              const Icon = tool.icon;
              const categoryLabel = getToolCategory(tool.category).label;
              return (
                <Link
                  key={tool.id}
                  href={tool.href}
                  className="nb nb-hover group flex flex-col gap-3 rounded-lg bg-paper p-4"
                >
                  <div className="flex items-start gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border-2 border-ink bg-sky text-on-accent">
                      <Icon className="size-5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <h3 className="text-sm font-bold">{tool.name}</h3>
                      <p className="mt-1 line-clamp-3 text-xs leading-relaxed text-ink-soft">
                        {tool.description}
                      </p>
                    </div>
                  </div>
                  <div className="mt-auto flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap gap-1">
                      <span className="rounded-full border border-ink/30 px-2 py-0.5 text-[10px] font-semibold text-ink-soft">
                        {categoryLabel}
                      </span>
                      {tool.tags.map((tag) => (
                        <span
                          key={tag}
                          className="rounded-full border border-ink/30 bg-paper-2 px-2 py-0.5 text-[10px] font-semibold text-ink-soft"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold">
                      Buka alat
                      <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        ) : (
          <div className="nb rounded-lg bg-paper-2 p-6 text-center">
            <SearchXIcon className="mx-auto size-8 text-ink-soft" />
            <p className="mt-2 text-sm font-bold text-ink">
              Tidak ada alat yang cocok
            </p>
            <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-ink-soft">
              Coba kata kunci lain seperti “kompres pdf”, “gabung”, “jpg ke pdf”,
              atau “pasfoto”, atau pilih kategori yang berbeda.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className={cn(
                buttonVariants({ variant: "default" }),
                "nb-sm nb-press mt-4 h-9 bg-ink px-4 text-xs font-semibold text-paper hover:bg-ink",
              )}
            >
              Reset pencarian
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
