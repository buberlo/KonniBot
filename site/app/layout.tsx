import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Outfit } from "next/font/google";
import { getCatalog } from "@/lib/catalog";
import { siteUrl } from "@/lib/site";
import { Providers } from "@/components/providers";
import "./globals.css";

const outfit = Outfit({ subsets: ["latin"], display: "swap", variable: "--font-outfit" });

const description = "KonniBot is a standalone desktop workspace for autonomous AI agents, with a cross-harness Template Gallery and AAF Gate tool policy.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: "KonniBot — Autonomous desktop agents", template: "%s · KonniBot" },
  description,
  applicationName: "KonniBot",
  alternates: { canonical: "/" },
  openGraph: {
    title: "KonniBot — Autonomous desktop agents",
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
