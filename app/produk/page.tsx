import {
  ProductCatalog,
  type CatalogProduct,
} from "@/components/products/product-catalog";
import { APP_CONFIG } from "@/lib/constants";
import { getActiveProducts } from "@/lib/products";
import { isWorksheetCategory } from "@/lib/product-categories";
import { createPageMetadata } from "@/lib/seo";

export const metadata = createPageMetadata({
  title: "Template CV, Resume & Surat Lamaran Siap Edit",
  description:
    "Download template CV ATS, resume, dan surat lamaran untuk berbagai profesi. Bayar sekali, unduh, lalu edit kapan saja.",
  path: "/produk",
  keywords: [
    "template cv",
    "template cv ats",
    "template resume",
    "template surat lamaran",
    "download template cv",
    "template cv profesional",
  ],
});

export const revalidate = 3600;

export default async function ProductsPage() {
  const products = await getActiveProducts();
  const careerProducts = products.filter(
    (product) => !isWorksheetCategory(product.category?.slug),
  );

  // Hanya field yang dibutuhkan katalog yang dikirim ke client. `file_url`
  // dan field privat lain tidak pernah ikut terserialisasi.
  const catalogProducts: CatalogProduct[] = products.map((product) => ({
    id: product.id,
    slug: product.slug ?? null,
    title: product.title,
    short_desc: product.short_desc,
    long_desc: product.long_desc,
    price: product.price,
    image_url: product.image_url,
    created_at: product.created_at,
    category: product.category
      ? { name: product.category.name, slug: product.category.slug }
      : null,
  }));

  const itemListJsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Katalog Template Karier CIVITA",
    itemListElement: careerProducts.map((product, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: product.title,
      url: `${APP_CONFIG.URL}/produk/${product.slug || product.id}`,
    })),
  };

  return (
    <main className="bg-paper">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(itemListJsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <section className="border-b-2 border-ink bg-paper-2 px-4 pt-28 pb-10 sm:px-6 md:pt-32 md:pb-14">
        <div className="mx-auto max-w-6xl">
          <span className="nb-sm inline-flex items-center rounded-full bg-paper px-3 py-1 text-[11px] font-semibold uppercase tracking-widest text-ink">
            Katalog Produk
          </span>
          <h1 className="mt-4 max-w-2xl text-3xl font-bold tracking-tight text-ink sm:text-4xl">
            Template CV &amp; resume siap pakai.
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-ink-soft md:text-base">
            Pilih template yang cocok dengan posisi yang kamu lamar. Bayar
            sekali, lalu unduh dan pakai berkali-kali.
          </p>
        </div>
      </section>

      <ProductCatalog products={catalogProducts} />
    </main>
  );
}
