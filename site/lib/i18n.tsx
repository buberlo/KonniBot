"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { copy, type Copy, type Locale } from "./copy";

interface I18nValue {
  locale: Locale;
  t: Copy;
  setLocale: (locale: Locale) => void;
}

const I18nContext = createContext<I18nValue>({
  locale: "en",
  t: copy.en,
  setLocale: () => {},
});

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>("en");

  useEffect(() => {
    const saved = localStorage.getItem("konnibot-locale");
    if (saved === "de" || saved === "en") setLocaleState(saved);
  }, []);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const setLocale = (next: Locale) => {
    setLocaleState(next);
    localStorage.setItem("konnibot-locale", next);
  };

  return <I18nContext.Provider value={{ locale, t: copy[locale], setLocale }}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nValue {
  return useContext(I18nContext);
}
