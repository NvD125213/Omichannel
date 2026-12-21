"use client";

import {
  DEFAULT_FONT,
  DEFAULT_FONT_SIZE,
  FONT_OPTIONS,
  FONT_SIZE_STORAGE_KEY,
  FONT_SIZE_VALUES,
  FONT_STORAGE_KEY,
  FONT_VALUES,
  LEGACY_FONT_ALIASES,
  LEGACY_FONT_STORAGE_KEY,
  fontSizePercent,
  type FontOption,
  type FontSizeOption,
} from "@/config/app-fonts";
import * as React from "react";

export type { FontOption, FontSizeOption };

export interface FontContextValue {
  font: FontOption;
  setFont: (font: FontOption) => void;
  fontSize: FontSizeOption;
  setFontSize: (size: FontSizeOption) => void;
  /** Đưa phông và cỡ chữ về mặc định. */
  reset: () => void;
}

export const FontContext = React.createContext<FontContextValue | null>(null);

function readStoredFont(): FontOption {
  try {
    const stored = window.localStorage.getItem(FONT_STORAGE_KEY);
    if (stored && FONT_VALUES.includes(stored)) return stored as FontOption;
    // Khóa cũ: "inter" ngày trước là Noto Sans, nên ánh xạ chứ không dùng thẳng
    const legacy = window.localStorage.getItem(LEGACY_FONT_STORAGE_KEY);
    if (
      legacy &&
      Object.prototype.hasOwnProperty.call(LEGACY_FONT_ALIASES, legacy)
    ) {
      return LEGACY_FONT_ALIASES[legacy];
    }
  } catch {
    // Trình duyệt chặn lưu trữ: dùng mặc định
  }
  return DEFAULT_FONT;
}

function readStoredFontSize(): FontSizeOption {
  try {
    const stored = window.localStorage.getItem(FONT_SIZE_STORAGE_KEY);
    if (stored && FONT_SIZE_VALUES.includes(stored)) {
      return stored as FontSizeOption;
    }
  } catch {
    // Trình duyệt chặn lưu trữ: dùng mặc định
  }
  return DEFAULT_FONT_SIZE;
}

/** Gỡ mọi class `font-<khóa>` rồi gắn class của phông đang chọn lên <html>. */
function applyFontClass(font: FontOption) {
  const root = document.documentElement;
  for (const option of FONT_OPTIONS)
    root.classList.remove(`font-${option.value}`);
  root.classList.add(`font-${font}`);
}

function applyFontSize(size: FontSizeOption) {
  // Mọi cỡ chữ và khoảng cách trong ứng dụng tính theo rem nên chỉ cần đổi cỡ gốc
  const percent = fontSizePercent(size);
  document.documentElement.style.fontSize =
    percent === 100 ? "" : `${percent}%`;
}

export function FontProvider({ children }: { children: React.ReactNode }) {
  const [font, setFontState] = React.useState<FontOption>(DEFAULT_FONT);
  const [fontSize, setFontSizeState] =
    React.useState<FontSizeOption>(DEFAULT_FONT_SIZE);
  const [hydrated, setHydrated] = React.useState(false);

  // Đọc trước khi trình duyệt vẽ để không nháy phông mặc định
  React.useLayoutEffect(() => {
    setFontState(readStoredFont());
    setFontSizeState(readStoredFontSize());
    setHydrated(true);
  }, []);

  React.useLayoutEffect(() => {
    if (!hydrated) return;
    applyFontClass(font);
    try {
      window.localStorage.setItem(FONT_STORAGE_KEY, font);
    } catch {
      // Không lưu được thì lần sau về mặc định
    }
  }, [font, hydrated]);

  React.useLayoutEffect(() => {
    if (!hydrated) return;
    applyFontSize(fontSize);
    try {
      window.localStorage.setItem(FONT_SIZE_STORAGE_KEY, fontSize);
    } catch {
      // Không lưu được thì lần sau về mặc định
    }
  }, [fontSize, hydrated]);

  const setFont = React.useCallback((next: FontOption) => {
    setFontState(next);
  }, []);
  const setFontSize = React.useCallback((next: FontSizeOption) => {
    setFontSizeState(next);
  }, []);
  const reset = React.useCallback(() => {
    setFontState(DEFAULT_FONT);
    setFontSizeState(DEFAULT_FONT_SIZE);
  }, []);

  const value = React.useMemo(
    () => ({ font, setFont, fontSize, setFontSize, reset }),
    [font, setFont, fontSize, setFontSize, reset],
  );

  return <FontContext.Provider value={value}>{children}</FontContext.Provider>;
}

export function useFont() {
  const context = React.useContext(FontContext);
  if (!context) {
    throw new Error("useFont must be used within a FontProvider");
  }
  return context;
}
