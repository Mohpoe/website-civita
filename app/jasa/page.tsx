import {
  ServiceCatalog,
  type CatalogService,
} from "@/components/services/service-catalog";
import { APP_CONFIG, ROUTES } from "@/lib/constants";
import { getActiveServices } from "@/lib/service-catalog";
import { createPageMetadata } from "@/lib/seo";

export const metadata = createPageMetadata({
  title: "Jasa Pembuatan CV, Resume & Surat Lamaran",
  description:
    "Jasa buat CV ATS, resume, surat lamaran, dan cover letter. Dikerjakan custom dari data dan posisi yang kamu lamar, rapi dan siap kirim ke HR.",
  path: ROUTES.SERVICES,
  keywords: [
    "jasa pembuatan cv",
    "jasa bikin cv",
    "jasa cv ats",
    "jasa resume",
    "jasa surat lamaran",
    "jasa cover letter",
  ],
});

export const revalidate = 3600;

export default async function ServicesPage() {
  const services = await getActiveServices();

  const catalogServices: CatalogService[] = services.map((service) => ({
    id: service.id,
    slug: service.slug,
    name: service.name,
    description: service.description,
    price: service.price,
    prices: service.prices,
    icon: service.icon,
    accent: service.accent,
    tags: service.tags,
    languages: service.languages,
    sort_order: service.sort_order,
  }));

  const itemListJsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Katalog Jasa CIVITA",
    itemListElement: services.map((service, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: service.name,
      url: `${APP_CONFIG.URL}${ROUTES.SERVICES}/${service.slug}`,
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
            Katalog Jasa
          </span>
          <h1 className="mt-4 max-w-2xl text-3xl font-bold tracking-tight text-ink sm:text-4xl">
            Jasa bikin berkas lamaran, dari CV sampai surat resign.
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-ink-soft md:text-base">
            Semua dikerjakan custom dari riwayat pendidikan, pengalaman, dan
            pencapaianmu. Pilih layanan, isi data, lalu pantau pengerjaannya
            dari dashboard.
          </p>
        </div>
      </section>

      <ServiceCatalog services={catalogServices} />
    </main>
  );
}
