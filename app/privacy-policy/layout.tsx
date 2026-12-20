import type { Metadata } from "next";
import type { ReactNode } from "react";
import { ROUTES } from "@/lib/constants";
import { createPageMetadata } from "@/lib/seo";

export const metadata: Metadata = createPageMetadata({
  title: "Kebijakan Privasi",
  description:
    "Pelajari bagaimana CIVITA mengumpulkan, menggunakan, dan melindungi data kamu, termasuk pemrosesan berkas pada alat gratis dan penggunaan hasil desain sebagai portofolio.",
  path: ROUTES.POLICY,
});

export default function PrivacyPolicyLayout({ children }: { children: ReactNode }) {
  return children;
}
