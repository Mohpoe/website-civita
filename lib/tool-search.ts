import {
  PDF_TOOLS,
  TOOL_CATEGORIES,
  getToolCategory,
  type PdfTool,
  type ToolCategoryId,
} from "@/lib/pdf-tools";

export type ToolCategoryFilter = ToolCategoryId | "all";

/** Normalisasi teks pencarian agar cocok dengan nama, deskripsi, dan sinonim. */
export function normalizeToolSearch(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/×/g, "x")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function buildToolSearchText(tool: PdfTool): string {
  const category = getToolCategory(tool.category);
  return normalizeToolSearch(
    [
      tool.name,
      tool.shortName,
      tool.description,
      tool.id,
      category.label,
      ...tool.tags,
      ...tool.keywords,
    ].join(" "),
  );
}

const TOOL_SEARCH_INDEX = new Map<string, string>(
  PDF_TOOLS.map((tool) => [tool.id, buildToolSearchText(tool)]),
);

/** Cocokkan semua kata kunci query di dalam teks tool (AND, tidak peka huruf besar). */
export function toolMatchesQuery(tool: PdfTool, query: string): boolean {
  const tokens = normalizeToolSearch(query).split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return true;

  const haystack = TOOL_SEARCH_INDEX.get(tool.id) ?? buildToolSearchText(tool);
  return tokens.every((token) => haystack.includes(token));
}

export function filterTools({
  query = "",
  category = "all",
}: {
  query?: string;
  category?: ToolCategoryFilter;
} = {}): PdfTool[] {
  return PDF_TOOLS.filter(
    (tool) =>
      (category === "all" || tool.category === category) &&
      toolMatchesQuery(tool, query),
  );
}

export function countToolsByCategory(): Record<ToolCategoryId, number> {
  const counts = Object.fromEntries(
    TOOL_CATEGORIES.map((category) => [category.id, 0]),
  ) as Record<ToolCategoryId, number>;

  for (const tool of PDF_TOOLS) {
    counts[tool.category] += 1;
  }
  return counts;
}

/** Pisahkan alat satu kategori (terkait) dari sisanya untuk cross-nav. */
export function getRelatedTools(currentHref: string): {
  related: PdfTool[];
  others: PdfTool[];
} {
  const current = PDF_TOOLS.find((tool) => tool.href === currentHref);
  if (!current) {
    return { related: [], others: PDF_TOOLS };
  }

  return {
    related: PDF_TOOLS.filter(
      (tool) => tool.href !== currentHref && tool.category === current.category,
    ),
    others: PDF_TOOLS.filter(
      (tool) => tool.href !== currentHref && tool.category !== current.category,
    ),
  };
}
