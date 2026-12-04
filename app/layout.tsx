import type { Metadata, Viewport } from "next";
import { Archivo, Inter_Tight, JetBrains_Mono, Sansation } from "next/font/google";
import "./globals.css";
import { copy } from "@/content/copy";
import { offices, contactEmail, socials } from "@/content/offices";
import AppShell from "@/components/AppShell";
import Footer from "@/components/Footer";

const display = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--font-display", display: "swap" });
const text = Inter_Tight({ subsets: ["latin"], variable: "--font-text", display: "swap" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono", display: "swap" });
const brand = Sansation({ subsets: ["latin"], weight: ["300", "700"], variable: "--font-brand", display: "swap" });

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://nobicorporation.com";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: copy.title, template: "%s | Nobi Corporation" },
  description: copy.description,
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    siteName: copy.siteName,
    title: copy.title,
    description: copy.description,
    url: "/",
    locale: "en_US",
  },
  twitter: { card: "summary_large_image", title: copy.title, description: copy.description },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#EEF0F7",
  width: "device-width",
  initialScale: 1,
};

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${siteUrl}/#org`,
      name: copy.siteName,
      url: siteUrl,
      logo: `${siteUrl}/icon.svg`,
      email: contactEmail,
      slogan: "One stop destination for your business solutions",
      sameAs: socials.map((s) => s.href),
    },
    ...offices.map((o) => ({
      "@type": "LocalBusiness",
      "@id": `${siteUrl}/#${o.id}`,
      name: `${copy.siteName} (${o.city})`,
      parentOrganization: { "@id": `${siteUrl}/#org` },
      url: siteUrl,
      email: contactEmail,
      telephone: o.phones[0],
      address: {
        "@type": "PostalAddress",
        streetAddress: o.postal.street,
        addressLocality: o.postal.locality,
        addressRegion: o.postal.region,
        postalCode: o.postal.code,
        addressCountry: o.postal.country,
      },
      geo: { "@type": "GeoCoordinates", latitude: o.lat, longitude: o.lon },
    })),
  ],
};

/** Runs before paint: sets mode classes so there is no flash of the wrong state. */
const boot = `(function(){var d=document.documentElement;d.classList.remove('no-js');d.classList.add('js');
try{var rm=matchMedia('(prefers-reduced-motion: reduce)').matches;if(rm)d.classList.add('reduce-motion');
var c=document.createElement('canvas');var gl=!!(navigator.gpu||c.getContext('webgl2'));
var lite=localStorage.getItem('nobi-lite')==='1'||!gl;if(lite)d.classList.add('lite');else d.classList.add('is-preloading');
if(matchMedia('(hover: hover) and (pointer: fine)').matches)d.classList.add('has-cursor');}catch(e){}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`no-js ${display.variable} ${text.variable} ${mono.variable} ${brand.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: boot }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      </head>
      <body>
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        <AppShell>{children}</AppShell>
        <Footer />
      </body>
    </html>
  );
}
