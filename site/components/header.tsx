"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useTheme } from "next-themes";
import { useI18n } from "@/lib/i18n";
import { NotifyButton } from "./notify";

const LINKS = [
  ["/#how", "how"],
  ["/#features", "features"],
  ["/gallery", "gallery"],
  ["/packs", "packs"],
  ["/mcp", "mcp"],
  ["/#pricing", "pricing"],
] as const;

export function Header() {
  const { t, locale, setLocale } = useI18n();
  const pathname = usePathname();
  const { resolvedTheme, setTheme } = useTheme();
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);
  useEffect(() => setOpen(false), [pathname]);

  const labels: Record<(typeof LINKS)[number][1], string> = {
    how: t.nav.how,
    features: t.nav.features,
    gallery: t.nav.gallery,
    packs: t.nav.packs,
    mcp: t.nav.mcp,
    pricing: t.product.pricing,
  };
  const dark = mounted && resolvedTheme === "dark";

  return (
    <header className="sticky top-0 z-40 border-b border-line/80 bg-bg/80 backdrop-blur-md">
      <a className="skip" href="#content">{t.skip}</a>
      <div className="shell flex h-16 items-center gap-3">
        <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight">
          <img src="/brand/app_icon_128.png" alt="" width={36} height={36} className="size-9 rounded-full" />
          KonniBot
        </Link>
        <nav aria-label={t.nav.primary} className="ml-4 hidden items-center gap-1 lg:flex">
          {LINKS.map(([href, key]) => {
            const current = href.startsWith("/#") ? false : pathname === href || pathname.startsWith(`${href}/`);
            return (
              <Link key={href} href={href} aria-current={current ? "page" : undefined} className="rounded-full px-3 py-2 text-sm text-muted hover:text-fg">
                {labels[key]}
              </Link>
            );
          })}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <div role="group" aria-label={t.language.label} className="flex rounded-full border border-line p-0.5 text-xs font-semibold">
            {(["en", "de"] as const).map((code) => (
              <button
                key={code}
                type="button"
                aria-pressed={locale === code}
                className={`rounded-full px-2 py-1 ${locale === code ? "bg-accent text-accent-fg" : "text-muted"}`}
                onClick={() => setLocale(code)}
              >
                {code.toUpperCase()}
              </button>
            ))}
          </div>
          <button
            type="button"
            className="btn hidden h-10 min-h-10 px-3 sm:inline-flex"
            aria-label={dark ? t.theme.toLight : t.theme.toDark}
            onClick={() => setTheme(dark ? "light" : "dark")}
          >
            {dark ? "Light" : "Dark"}
          </button>
          <NotifyButton className="btn btn-primary hidden sm:inline-flex" />
          <button
            type="button"
            className="btn h-10 min-h-10 px-3 lg:hidden"
            aria-expanded={open}
            aria-controls="mobile-nav"
            onClick={() => setOpen((value) => !value)}
          >
            {t.nav.menu}
          </button>
        </div>
      </div>
      {open && (
        <nav id="mobile-nav" aria-label={t.nav.primary} className="border-t border-line lg:hidden">
          <div className="shell flex flex-col gap-1 py-3">
            {LINKS.map(([href, key]) => (
              <Link key={href} href={href} className="rounded-xl px-3 py-3 hover:bg-chip">{labels[key]}</Link>
            ))}
            <Link href="/#faq" className="rounded-xl px-3 py-3 hover:bg-chip">{t.nav.faq}</Link>
            <div className="mt-2 flex gap-2">
              <button type="button" className="btn" onClick={() => setTheme(dark ? "light" : "dark")}>{dark ? "Light" : "Dark"}</button>
              <NotifyButton className="btn btn-primary" />
            </div>
          </div>
        </nav>
      )}
    </header>
  );
}
