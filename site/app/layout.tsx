import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Outfit } from "next/font/google";
import { getCatalog } from "@/lib/catalog";
import { siteUrl } from "@/lib/site";
import { Providers } from "@/components/providers";
import "./globals.css";

const outfit = Outfit({ subsets: ["latin"], display: "swap", variable: "--font-outfit" });

const description = "KonniBot is its own desktop AI agent for macOS and Windows, not an add-on for Grok Bot or another bot service. Templates are the feature: describe a job and it ranks the right ones on your machine. Coming soon.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: "KonniBot — Tell it what you want done", template: "%s · KonniBot" },
  description,
  applicationName: "KonniBot",
  alternates: { canonical: "/" },
  openGraph: {
    title: "KonniBot — Tell it what you want done",
    description,
    siteName: "KonniBot",
    type: "website",
    locale: "en_US",
  },
  twitter: { card: "summary_large_image", title: "KonniBot", description },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f4f0e6" },
    { media: "(prefers-color-scheme: dark)", color: "#0c1424" },
  ],
};

export default function RootLayout({ children }: { children: ReactNode }) {
  const catalog = getCatalog();
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: "KonniBot",
    applicationCategory: "DesktopApplication",
    operatingSystem: "macOS, Windows",
    description,
    url: siteUrl(),
  };
  return (
    <html lang="en" className={outfit.variable} suppressHydrationWarning>
      <body className="font-sans antialiased">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
        <Providers pin={catalog.pin.templates}>{children}</Providers>
      </body>
    </html>
  );
}
