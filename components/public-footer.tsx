"use client";

import { useSiteSettings } from "@/components/site-settings-provider";
import { ROUTES } from "@/lib/constants";
import { PDF_TOOLS, TOOL_CATEGORIES } from "@/lib/pdf-tools";
import { Mail } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { SiInstagram as Instagram, SiWhatsapp } from "react-icons/si";
import { TfiLinkedin } from "react-icons/tfi";

const FALLBACK_SERVICE_LINKS = [
  { label: "Semua Jasa", href: "/jasa" },
];

const PRIMARY_PRODUCT_LINKS = [
  { slug: "template-cv-ats-friendly", label: "Template CV ATS" },
  { slug: "template-cv-kreatif", label: "CV Kreatif" },
  { slug: "resume-ats-friendly", label: "Resume ATS" },
  { slug: "surat-lamaran", label: "Surat Lamaran" },
  { slug: "cover-letter", label: "Cover Letter" },
] as const;

function buildProductLinks(categories: { name: string; slug: string }[]) {
  const activeSlugs = new Set(categories.map((category) => category.slug));

  return [
    ...PRIMARY_PRODUCT_LINKS.filter(
      (link) => activeSlugs.size === 0 || activeSlugs.has(link.slug),
    ).map((link) => ({
      label: link.label,
      href: `${ROUTES.PRODUCTS}?kategori=${link.slug}`,
    })),
    { label: "Semua produk", href: ROUTES.PRODUCTS },
  ];
}

export function PublicFooter({
  services = [],
  productCategories = [],
}: {
  /** Layanan aktif dari database; dipakai agar tautan footer tidak basi. */
  services?: { name: string; slug: string }[];
  /** Kategori produk aktif dari database; dipakai agar tautan footer tidak basi. */
  productCategories?: { name: string; slug: string }[];
}) {
  const { settings, links } = useSiteSettings();
  const year = new Date().getFullYear();

  const serviceLinks =
    services.length > 0
      ? [
        { label: "Semua Jasa", href: ROUTES.SERVICES },
        ...services.slice(0, 4).map((service) => ({
          label: service.name,
          href: `${ROUTES.SERVICES}/${service.slug}`,
        })),
      ]
      : FALLBACK_SERVICE_LINKS;
  const productLinks = buildProductLinks(productCategories);

  return (
    <footer className="border-t-2 border-ink bg-paper px-4 pt-12 pb-8 sm:px-6">
      <div className="mx-auto max-w-6xl">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-[1.25fr_0.85fr_0.85fr]">
          <div className="flex flex-col gap-4 sm:col-span-2 lg:col-span-1">
            <Link href={ROUTES.ROOT} className="flex w-max items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-md border-2 border-ink bg-[#221f1b]">
                <Image
                  alt=""
                  src={settings.logoUrl}
                  className="size-4 [filter:brightness(0)_invert(1)]"
                  width={16}
                  height={16}
                />
              </span>
              <span className="text-lg font-bold tracking-tight text-ink">{settings.brandName}</span>
            </Link>

            <p className="max-w-sm text-sm leading-relaxed text-ink-soft">
              {settings.description}
            </p>

            <div className="flex flex-wrap items-center gap-2">
              <a
                href={links.whatsapp}
                target="_blank"
                rel="noreferrer"
                className="nb-sm nb-press inline-flex h-9 items-center gap-2 rounded-md bg-sage px-3 text-xs font-semibold text-on-accent"
              >
                <SiWhatsapp className="size-4" /> WhatsApp
              </a>
              <a
                href={links.emailSupport}
                className="nb-sm nb-press inline-flex h-9 items-center gap-2 rounded-md bg-paper px-3 text-xs font-semibold text-ink"
              >
                <Mail className="size-4" /> Email
              </a>
              {settings.instagramUrl ? (
                <a
                  href={links.instagram}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="Instagram"
                  className="nb-sm nb-press inline-flex h-9 w-9 items-center justify-center rounded-md bg-coral text-on-accent"
                >
                  <Instagram className="size-4" />
                </a>
              ) : null}
              {settings.linkedinUrl ? (
                <a
                  href={links.linkedin}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="LinkedIn"
                  className="nb-sm nb-press inline-flex h-9 w-9 items-center justify-center rounded-md bg-sky text-on-accent"
                >
                  <TfiLinkedin className="size-4" />
                </a>
              ) : null}
            </div>
          </div>

          <nav aria-label="Layanan" className="flex flex-col gap-2.5">
            <h2 className="text-[11px] font-semibold uppercase tracking-widest text-ink-soft">
              Layanan
            </h2>
            {serviceLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="w-max text-sm text-ink transition-colors hover:text-coral-deep"
              >
                {link.label}
              </Link>
            ))}
          </nav>

          <nav aria-label="Produk" className="flex flex-col gap-2.5">
            <h2 className="text-[11px] font-semibold uppercase tracking-widest text-ink-soft">
              Produk
            </h2>
            {productLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="w-max max-w-full text-sm leading-5 text-ink transition-colors hover:text-coral-deep"
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </div>

        <nav
          aria-label="Alat gratis"
          className="mt-10 flex flex-col gap-3 border-t-2 border-ink/10 pt-12"
        >
          <h2 className="text-[11px] font-semibold uppercase tracking-widest text-ink-soft">
            Alat Gratis
          </h2>
          <div className="grid grid-cols-2 gap-x-6 gap-y-6 lg:grid-cols-4">
            {TOOL_CATEGORIES.map((category) => (
              <div key={category.id} className="min-w-0">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-ink-soft/80">
                  {category.label}
                </p>
                <ul className="mt-2 space-y-1.5">
                  {PDF_TOOLS.filter(
                    (tool) => tool.category === category.id,
                  ).map((tool) => (
                    <li key={tool.id}>
                      <Link
                        href={tool.href}
                        className="block text-sm leading-5 text-ink transition-colors hover:text-coral-deep"
                      >
                        {tool.shortName}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <Link
            href={ROUTES.TOOLS}
            className="mt-1 w-max text-[11px] font-semibold text-ink underline decoration-2 underline-offset-2 transition-colors hover:text-coral-deep"
          >
            Semua alat
          </Link>
        </nav>

        <div className="mt-10 flex flex-col items-start justify-between gap-4 border-t-2 border-ink pt-5 text-xs text-ink-soft sm:flex-row sm:items-center">
          <p className="flex flex-wrap items-center gap-1.5">
            © {year} {settings.brandName}. Dibuat oleh{" "}
            <a
              href="https://mohpoe.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-ink underline decoration-2 underline-offset-4"
            >
              Mohpoe
            </a>
            .
          </p>

          <div className="flex flex-wrap items-center gap-2">
            <Link href={ROUTES.HELP} className="hover:text-ink">
              Bantuan
            </Link>
            •
            <Link href={ROUTES.TERMS} className="hover:text-ink">
              Syarat & Ketentuan
            </Link>
            •
            <Link href={ROUTES.POLICY} className="hover:text-ink">
              Kebijakan Privasi
            </Link>
            •
            <a href={links.consult} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 hover:text-ink">
              <SiWhatsapp className="size-3.5" /> Konsultasi
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
