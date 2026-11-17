"use client";

import {
  DEFAULT_LOCALE,
  LOCALE_STORAGE_KEY,
  isLocale,
  setActiveLocale,
  translate,
  type Locale,
} from "@/lib/i18n/translate";
import * as React from "react";

export interface LocaleContextValue {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  /** Dịch một câu tiếng Việt. Bản tiếng Việt trả lại nguyên câu. */
  t: (message: string, vars?: Record<string, string>) => string;
  /** Dịch nếu là chuỗi. Giá trị khác (số, phần tử) giữ nguyên. */
  tx: <T>(value: T, vars?: Record<string, string>) => T extends string ? string : T;
}

export const LocaleContext = React.createContext<LocaleContextValue | null>(null);

function readStoredLocale(): Locale {
  try {
    const stored = window.localStorage.getItem(LOCALE_STORAGE_KEY);
    if (isLocale(stored)) return stored;
  } catch {
    // Trình duyệt chặn lưu trữ: giữ tiếng Việt
  }
  return DEFAULT_LOCALE;
}

export function LocaleProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = React.useState<Locale>(DEFAULT_LOCALE);
  const [hydrated, setHydrated] = React.useState(false);

  // Đọc trước khi trình duyệt vẽ để không nháy tiếng Việt rồi mới đổi
  React.useLayoutEffect(() => {
    setLocaleState(readStoredLocale());
    setHydrated(true);
  }, []);

  React.useLayoutEffect(() => {
    document.documentElement.lang = locale;
    if (!hydrated) return;
    try {
      window.localStorage.setItem(LOCALE_STORAGE_KEY, locale);
    } catch {
      // Không lưu được thì lần sau về tiếng Việt
    }
  }, [locale, hydrated]);

  const setLocale = React.useCallback((next: Locale) => {
    setLocaleState(next);
  }, []);

  setActiveLocale(locale);

  const t = React.useCallback(
    (message: string, vars?: Record<string, string>) => translate(locale, message, vars),
    [locale],
  );
  const tx = React.useCallback(
    <T,>(value: T, vars?: Record<string, string>): T extends string ? string : T =>
      (typeof value === "string" ? translate(locale, value, vars) : value) as T extends string
        ? string
        : T,
    [locale],
  );

  const value = React.useMemo(
    () => ({ locale, setLocale, t, tx }),
    [locale, setLocale, t, tx],
  );

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export function useLocale() {
  const context = React.useContext(LocaleContext);
  if (!context) {
    throw new Error("useLocale phải nằm trong LocaleProvider");
  }
  return context;
}
