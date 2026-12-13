"use client";

import { ThemeProvider } from "next-themes";
import type { ReactNode } from "react";
import { I18nProvider } from "@/lib/i18n";
import { Footer } from "./footer";
import { Header } from "./header";
import { NotifyProvider } from "./notify";

export function Providers({ children, pin }: { children: ReactNode; pin: string }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="dark" enableSystem disableTransitionOnChange>
      <I18nProvider>
        <NotifyProvider>
          <Header />
          <main id="content">{children}</main>
          <Footer pin={pin} />
        </NotifyProvider>
      </I18nProvider>
    </ThemeProvider>
  );
}
