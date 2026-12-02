import type { Metadata } from "next";
import type { ReactNode } from "react";
import { connection } from "next/server";
import "./globals.css";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import { getSettings } from "@/lib/site";

export const metadata: Metadata = {
  title: {
    default: "Multan Swiss Hotel — Boutique Stay on Northern Bypass, Multan",
    template: "%s · Multan Swiss Hotel",
  },
  description:
    "12-room boutique hotel on Northern Bypass, Multan. Family rooms, garden, banquet hall for weddings, mehndi and corporate events. Call or WhatsApp to book in PKR.",
  robots: { index: false, follow: false }, // noindex stays ON until owner says to remove
  openGraph: {
    type: "website",
    locale: "en_PK",
    siteName: "Multan Swiss Hotel",
    title: "Multan Swiss Hotel — Boutique Stay, Garden & Banquet in Multan",
    description: "12 rooms, garden and banquet hall on Northern Bypass, Multan. Families, business travellers and event bookers welcome.",
  },
  alternates: { canonical: "/" },
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  // Render per-request: needed for the CSP nonce (src/proxy.ts) and so admin
  // changes to phone/WhatsApp show up on every page immediately.
  await connection();
  const settings = await getSettings();
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Hotel",
    name: "Multan Swiss Hotel",
    description: "Boutique hotel with 12 rooms, garden and banquet hall on Northern Bypass, Multan.",
    address: {
      "@type": "PostalAddress",
      streetAddress: "Northern Bypass",
      addressLocality: "Multan",
      addressRegion: "Punjab",
      addressCountry: "PK",
    },
    telephone: settings.phone,
    email: settings.email,
    priceRange: "PKR",
    amenityFeature: [
      { "@type": "LocationFeatureSpecification", name: "Garden" },
      { "@type": "LocationFeatureSpecification", name: "Banquet hall" },
      { "@type": "LocationFeatureSpecification", name: "Free parking" },
    ],
  };

  return (
    <html lang="en">
      <head>
        <meta name="robots" content="noindex, nofollow" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,600;9..144,700&family=Inter:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      </head>
      <body className="min-h-screen">
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        <SiteHeader settings={settings} />
        <div id="main">{children}</div>
        <SiteFooter settings={settings} />
      </body>
    </html>
  );
}
