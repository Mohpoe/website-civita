"use client";

import { ProductCard, type ProductCardData } from "@/components/products/product-card";
import { CatalogPagination } from "@/components/products/catalog-pagination";
import { buttonVariants } from "@/components/ui/button";
import { isWorksheetCategory, WORKSHEET_CATEGORY_SLUG } from "@/lib/product-categories";
import { cn } from "@/lib/utils";
import { Search, X } from "lucide-react";
import Link from "next/link";
import {
  useEffect,
  useMemo,
  useState,
  type FormEvent,
  type MouseEvent,
} from "react";

const PAGE_SIZE = 9;

const SORTS = [
  { value: "terbaru", label: "Terbaru" },
  { value: "termurah", label: "Termurah" },
  { value: "termahal", label: "Termahal" },
] as const;

type SortValue = (typeof SORTS)[number]["value"];

type CatalogParams = {
  q: string;
  kategori: string;
  urut: SortValue;
  halaman: number;
};

const DEFAULT_PARAMS: CatalogParams = {
  q: "",
  kategori: "",
  urut: "terbaru",
  halaman: 1,
};

export type CatalogProduct = ProductCardData & {
  long_desc: string;
  created_at: string;
  category?: { name: string; slug: string } | null;
};

function parseParams(search: string): CatalogParams {
  const searchParams = new URLSearchParams(search);
  const q = (searchParams.get("q") ?? "").trim();
  const kategori = (searchParams.get("kategori") ?? "").trim();
  const requestedSort = (searchParams.get("urut") ?? "").trim();
  const urut: SortValue = SORTS.some((item) => item.value === requestedSort)
    ? (requestedSort as SortValue)
    : "terbaru";
  const requestedPage = Math.max(
    1,
    Number(searchParams.get("halaman") ?? "") || 1,
  );

  return { q, kategori, urut, halaman: requestedPage };
}

function buildHref(
  params: CatalogParams,
  overrides: Partial<CatalogParams> = {},
): string {
  const next = {
    ...params,
    halaman: 1,
    ...overrides,
  };
  const search = new URLSearchParams();

  if (next.q) search.set("q", next.q);
  if (next.kategori) search.set("kategori", next.kategori);
  if (next.urut && next.urut !== "terbaru") search.set("urut", next.urut);
  if (next.halaman && next.halaman > 1) {
    search.set("halaman", String(next.halaman));
  }

  const value = search.toString();
  return value ? `/produk?${value}` : "/produk";
}

/**
 * Katalog produk interaktif yang tetap dirender statis.
 *
 * Filter, urutan, dan halaman disinkronkan ke query string lewat History API
 * supaya tautan bisa dibagikan dan tombol back/forward bekerja tanpa memicu
 * render dinamis di server.
 */
export function ProductCatalog({ products }: { products: CatalogProduct[] }) {
  const [params, setParams] = useState<CatalogParams>(DEFAULT_PARAMS);
  const [queryInput, setQueryInput] = useState("");

  useEffect(() => {
    const syncFromLocation = () => {
      const next = parseParams(window.location.search);
      setParams(next);
      setQueryInput(next.q);
    };

    syncFromLocation();
    window.addEventListener("popstate", syncFromLocation);
    return () => window.removeEventListener("popstate", syncFromLocation);
  }, []);

  const commitHref = (href: string) => {
    const url = new URL(href, window.location.origin);
    const next = parseParams(url.search);
    window.history.pushState(null, "", `${url.pathname}${url.search}`);
    setParams(next);
    setQueryInput(next.q);
  };

  const handleLinkClick = (href: string, event: MouseEvent<HTMLAnchorElement>) => {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }
    event.preventDefault();
    commitHref(href);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    commitHref(buildHref(params, { q: queryInput.trim(), halaman: 1 }));
  };

  const { q: query, kategori: categorySlug, urut: sort, halaman } = params;

  // Kategori diturunkan dari produk aktif supaya filter tidak menampilkan
  // kategori kosong. Worksheet punya tautan katalog sendiri.
  const categories = useMemo(
    () =>
      Array.from(
        new Map(
          products
            .filter(
              (product) =>
                product.category &&
                !isWorksheetCategory(product.category.slug),
            )
            .map((product) => product.category!)
            .map((category) => [category.slug, category]),
        ).values(),
      ).sort((a, b) => a.name.localeCompare(b.name, "id")),
    [products],
  );

  const isWorksheetView = categorySlug === WORKSHEET_CATEGORY_SLUG;
  const worksheetProducts = products.filter((product) =>
    isWorksheetCategory(product.category?.slug),
  );
  const careerProducts = products.filter(
    (product) => !isWorksheetCategory(product.category?.slug),
  );
  const scopedProducts = isWorksheetView ? worksheetProducts : careerProducts;

  const normalizedQuery = query.toLowerCase();
  const filtered = scopedProducts.filter((product) => {
    const matchesQuery = normalizedQuery
      ? [
          product.title,
          product.short_desc,
          product.long_desc,
          product.category?.name,
        ]
          .filter(Boolean)
          .some((value) => value!.toLowerCase().includes(normalizedQuery))
      : true;

    const matchesCategory = categorySlug
      ? product.category?.slug === categorySlug
      : true;

    return matchesQuery && matchesCategory;
  });

  const sorted = [...filtered].sort((a, b) => {
    if (sort === "termurah") return a.price - b.price;
    if (sort === "termahal") return b.price - a.price;
    return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
  });

  const totalPages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  const currentPage = Math.min(halaman, totalPages);
  const startIndex = (currentPage - 1) * PAGE_SIZE;
  const pageItems = sorted.slice(startIndex, startIndex + PAGE_SIZE);

  const hrefFor = (
    overrides: Partial<{
      q: string;
      kategori: string;
      urut: string;
      halaman: number;
    }> = {},
  ) => buildHref(params, overrides as Partial<CatalogParams>);

  const hasFilter = Boolean(query || categorySlug || sort !== "terbaru");
  const showingFrom = sorted.length === 0 ? 0 : startIndex + 1;
  const showingTo = Math.min(startIndex + PAGE_SIZE, sorted.length);
  const resetHref = isWorksheetView
    ? `/produk?kategori=${WORKSHEET_CATEGORY_SLUG}`
    : "/produk";
  const listingScope = isWorksheetView ? "worksheet" : "produk";

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 md:py-14">
      <form
        action="/produk"
        method="get"
        onSubmit={handleSubmit}
        className="flex flex-col gap-3 sm:flex-row sm:items-center"
      >
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-soft" />
          <input
            type="search"
            name="q"
            value={queryInput}
            onChange={(event) => setQueryInput(event.target.value)}
            placeholder="Cari template, misalnya CV ATS..."
            className="nb-sm h-11 w-full rounded-md bg-paper pr-3 pl-9 text-sm text-ink placeholder:text-ink-soft/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
          />
        </div>
        {categorySlug ? (
          <input type="hidden" name="kategori" value={categorySlug} />
        ) : null}
        {sort !== "terbaru" ? (
          <input type="hidden" name="urut" value={sort} />
        ) : null}
        <button
          type="submit"
          className={cn(
            buttonVariants({ variant: "default" }),
            "nb-sm nb-press h-11 bg-ink px-5 text-sm font-semibold text-paper hover:bg-ink",
          )}
        >
          Cari produk
        </button>
        {hasFilter ? (
          <Link
            href={resetHref}
            onClick={(event) => handleLinkClick(resetHref, event)}
            className="inline-flex h-11 items-center justify-center gap-1.5 rounded-md px-3 text-xs font-semibold text-ink-soft hover:text-ink"
          >
            <X className="size-3.5" /> Reset
          </Link>
        ) : null}
      </form>

      {categorySlug ? (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-ink-soft">
          <p>
            Kategori:{" "}
            <span className="font-semibold text-ink">
              {isWorksheetView
                ? "Worksheet Anak"
                : categories.find((item) => item.slug === categorySlug)?.name ??
                  categorySlug}
            </span>
          </p>
          <Link
            href={isWorksheetView ? "/produk" : `/produk?kategori=${WORKSHEET_CATEGORY_SLUG}`}
            onClick={(event) =>
              handleLinkClick(
                isWorksheetView
                  ? "/produk"
                  : `/produk?kategori=${WORKSHEET_CATEGORY_SLUG}`,
                event,
              )
            }
            className="font-semibold text-ink underline decoration-2 underline-offset-4 hover:text-coral-deep"
          >
            {isWorksheetView
              ? "Kembali ke template karier"
              : "Lihat Worksheet Anak"}
          </Link>
        </div>
      ) : (
        <div className="mt-4 text-xs text-ink-soft">
          <Link
            href={`/produk?kategori=${WORKSHEET_CATEGORY_SLUG}`}
            onClick={(event) =>
              handleLinkClick(
                `/produk?kategori=${WORKSHEET_CATEGORY_SLUG}`,
                event,
              )
            }
            className="font-semibold text-ink underline decoration-2 underline-offset-4 hover:text-coral-deep"
          >
            Cari worksheet anak? Lihat katalognya di sini.
          </Link>
        </div>
      )}

      <div className="mt-5 flex flex-col gap-4 border-b-2 border-ink/10 pb-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          {!isWorksheetView ? (
            <>
              <Link
                href={hrefFor({ kategori: "", halaman: 1 })}
                onClick={(event) =>
                  handleLinkClick(hrefFor({ kategori: "", halaman: 1 }), event)
                }
                className={cn(
                  "nb-sm rounded-full px-3 py-1 text-xs font-semibold transition-colors",
                  categorySlug
                    ? "bg-paper text-ink hover:bg-paper-2"
                    : "bg-coral text-on-accent",
                )}
              >
                Semua karier
              </Link>
              {categories.map((category) => {
                const href = hrefFor({ kategori: category.slug, halaman: 1 });
                return (
                  <Link
                    key={category.slug}
                    href={href}
                    onClick={(event) => handleLinkClick(href, event)}
                    className={cn(
                      "nb-sm rounded-full px-3 py-1 text-xs font-semibold transition-colors",
                      categorySlug === category.slug
                        ? "bg-coral text-on-accent"
                        : "bg-paper text-ink hover:bg-paper-2",
                    )}
                  >
                    {category.name}
                  </Link>
                );
              })}
            </>
          ) : (
            <span className="nb-sm rounded-full bg-coral px-3 py-1 text-xs font-semibold text-on-accent">
              Worksheet Anak
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs lg:shrink-0 lg:flex-nowrap">
          <span className="font-semibold uppercase tracking-widest text-ink-soft">
            Urutkan
          </span>
          {SORTS.map((item) => {
            const href = hrefFor({ urut: item.value, halaman: 1 });
            return (
              <Link
                key={item.value}
                href={href}
                onClick={(event) => handleLinkClick(href, event)}
                className={cn(
                  "whitespace-nowrap rounded-full px-2.5 py-1 font-semibold transition-colors",
                  sort === item.value
                    ? "bg-ink text-paper"
                    : "text-ink-soft hover:bg-paper-2 hover:text-ink",
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-2 text-xs text-ink-soft">
        <p>
          {sorted.length > 0 ? (
            <>
              Menampilkan{" "}
              <span className="font-bold text-ink">
                {showingFrom}–{showingTo}
              </span>{" "}
              dari <span className="font-bold text-ink">{sorted.length}</span>{" "}
              {listingScope}
            </>
          ) : (
            `Tidak ada ${listingScope} untuk filter ini.`
          )}
        </p>
      </div>

      {pageItems.length === 0 ? (
        <div className="nb mt-8 flex flex-col items-start gap-3 rounded-lg bg-paper p-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-bold text-ink">
              {scopedProducts.length === 0
                ? isWorksheetView
                  ? "Katalog worksheet sedang disiapkan."
                  : "Katalog produk sedang disiapkan."
                : isWorksheetView
                  ? "Belum ada worksheet yang cocok."
                  : "Belum ada produk yang cocok."}
            </p>
            <p className="mt-1 text-xs leading-relaxed text-ink-soft">
              {scopedProducts.length === 0
                ? "Sementara itu, chat admin untuk rekomendasi yang cocok dengan kebutuhanmu."
                : isWorksheetView
                  ? "Coba kata kunci lain atau lihat semua worksheet yang tersedia."
                  : "Coba kata kunci lain atau lihat semua template karier yang tersedia."}
            </p>
          </div>
          <Link
            href={resetHref}
            onClick={(event) => handleLinkClick(resetHref, event)}
            className={cn(
              buttonVariants({ variant: "outline" }),
              "nb-sm nb-press h-10 shrink-0 border-2 border-ink bg-paper px-4 text-xs font-semibold text-ink hover:bg-paper-2",
            )}
          >
            {isWorksheetView ? "Lihat semua worksheet" : "Lihat semua produk"}
          </Link>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {pageItems.map((product, index) => (
            <ProductCard key={product.id} product={product} priority={index < 3} />
          ))}
        </div>
      )}

      <CatalogPagination
        currentPage={currentPage}
        totalPages={totalPages}
        buildHref={(page) => hrefFor({ halaman: page })}
        onNavigate={commitHref}
      />
    </div>
  );
}
