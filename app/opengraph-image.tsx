import { APP_CONFIG } from "@/lib/constants";
import {
  OG_CONTENT_TYPE,
  OG_COLORS,
  OG_SIZE,
  OgTemplate,
  getOgFonts,
} from "@/lib/og";
import { ImageResponse } from "next/og";

export const alt = `${APP_CONFIG.NAME} - Jasa Pembuatan CV, Resume & Surat Lamaran`;
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default async function Image() {
  const fonts = await getOgFonts();

  return new ImageResponse(
    (
      <OgTemplate
        eyebrow="Jasa CV & Lamaran Kerja"
        title="Berkas lamaran rapi, siap dikirim."
        description="CV ATS-friendly, CV kreatif, resume, dan surat lamaran. Dikerjakan custom sesuai pengalamanmu, tersedia dalam bahasa Indonesia dan Inggris."
        chips={[
          { label: "CV ATS-friendly", background: OG_COLORS.white },
          { label: "CV Kreatif", background: OG_COLORS.butter },
          { label: "Surat Lamaran", background: OG_COLORS.coral },
          { label: "Resume", background: OG_COLORS.sage },
        ]}
        accent="coral"
        sticker="Revisi minor 48 jam"
        footerLeft={APP_CONFIG.DOMAIN}
        footerRight="Rapi • Siap kirim • Bisa revisi"
        badge="ID & EN"
      />
    ),
    { ...size, fonts },
  );
}
