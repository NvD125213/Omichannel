"use client";

import {
  APPEARANCE_CSS_STORAGE_KEY,
  APPEARANCE_STATE_STORAGE_KEY,
  DEFAULT_APPEARANCE,
  buildThemeCss,
  buildThemeVars,
  normalizeHex,
  resolveTokenHex,
  sanitizeAppearance,
  sanitizeImportedTheme,
  type AppearanceState,
  type PageBackgroundStyle,
  type SidebarColorStyle,
  type ThemeMode,
} from "@/lib/appearance/theme-engine";
import type { ImportedTheme } from "@/lib/types";
import * as React from "react";

export interface AppearanceContextValue {
  state: AppearanceState;
  /** CSS đã tính cho cả hai chế độ (được chèn bởi <AppearanceStyle />) */
  css: string;
  /** Biến CSS đầy đủ của từng chế độ, để khung xem trước vẽ được cả chế độ đang không dùng */
  vars: Record<ThemeMode, Record<string, string>>;
  /** Chọn bảng màu: bỏ mọi chỉnh tay, giữ độ bo góc. */
  setPreset: (preset: string) => void;
  /** Dùng màu nhập từ CSS thay cho bảng màu. */
  setImported: (theme: ImportedTheme | null) => void;
  /** Đặt/bỏ màu chủ đạo; lần đầu đặt thì thanh menu và nền theo luôn. */
  setBrand: (hex: string | null) => void;
  setSidebarStyle: (style: SidebarColorStyle) => void;
  setPageBackground: (style: PageBackgroundStyle) => void;
  setRadius: (radius: string | null) => void;
  /** Chỉnh tay màu một thành phần ở một chế độ; hex = null để bỏ chỉnh. */
  setOverride: (mode: ThemeMode, token: string, hex: string | null) => void;
  clearOverrides: () => void;
  /** Về bảng màu mặc định, bỏ mọi tùy chỉnh màu và bo góc. */
  reset: () => void;
  /** Màu thực (#rrggbb) của một thành phần ở một chế độ, để hiện trên ô chọn màu. */
  resolveHex: (mode: ThemeMode, token: string) => string | null;
}

const AppearanceContext = React.createContext<AppearanceContextValue | null>(
  null,
);

function readStored(): AppearanceState {
  try {
    const raw = window.localStorage.getItem(APPEARANCE_STATE_STORAGE_KEY);
    return raw ? sanitizeAppearance(JSON.parse(raw)) : DEFAULT_APPEARANCE;
  } catch {
    return DEFAULT_APPEARANCE;
  }
}

/**
 * Giữ lựa chọn giao diện của người dùng (bảng màu, màu chủ đạo, kiểu thanh menu, nền, bo góc, màu
 * chỉnh tay) và tính ra CSS tương ứng.
 *
 * Provider đặt ở root để lựa chọn không mất khi đổi trang, nhưng chỉ khu làm việc (dashboard,
 * chatbot) mới chèn CSS đó vào trang qua <AppearanceStyle />; trang đăng nhập và các trang công khai
 * (vd. trang khách đánh giá) vẫn dùng màu mặc định của hệ thống.
 */
export function AppearanceProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [state, setState] = React.useState<AppearanceState>(DEFAULT_APPEARANCE);
  const [hydrated, setHydrated] = React.useState(false);

  // Đọc trước khi trình duyệt vẽ để không nháy màu mặc định
  React.useLayoutEffect(() => {
    setState(readStored());
    setHydrated(true);
  }, []);

  const vars = React.useMemo(
    () => ({
      light: buildThemeVars(state, "light"),
      dark: buildThemeVars(state, "dark"),
    }),
    [state],
  );
  const css = React.useMemo(() => buildThemeCss(state), [state]);

  React.useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(
        APPEARANCE_STATE_STORAGE_KEY,
        JSON.stringify(state),
      );
      // CSS tính sẵn để script đầu trang nạp được ngay, không chờ React
      window.localStorage.setItem(APPEARANCE_CSS_STORAGE_KEY, css);
    } catch {
      // Trình duyệt chặn lưu trữ: giao diện vẫn đổi trong phiên này
    }
  }, [state, css, hydrated]);

  const value = React.useMemo<AppearanceContextValue>(
    () => ({
      state,
      css,
      vars,
      // Chọn bảng màu mới thì bỏ các chỉnh tay cũ (chúng được chỉnh trên bảng màu khác), giữ bo góc
      setPreset: (preset) =>
        setState((s) => ({ ...DEFAULT_APPEARANCE, preset, radius: s.radius })),
      setImported: (imported) =>
        setState((s) => {
          const safe = sanitizeImportedTheme(imported);
          return safe
            ? { ...DEFAULT_APPEARANCE, imported: safe, radius: s.radius }
            : { ...DEFAULT_APPEARANCE, radius: s.radius };
        }),
      setBrand: (hex) =>
        setState((s) => {
          const brand = hex ? normalizeHex(hex) : null;
          if (brand) {
            return {
              ...s,
              brand,
              sidebarStyle:
                s.sidebarStyle === "palette" ? "brand" : s.sidebarStyle,
              pageBackground:
                s.pageBackground === "palette" ? "brand" : s.pageBackground,
            };
          }
          return {
            ...s,
            brand: null,
            sidebarStyle:
              s.sidebarStyle === "brand" ? "palette" : s.sidebarStyle,
            pageBackground:
              s.pageBackground === "brand" ? "palette" : s.pageBackground,
          };
        }),
      setSidebarStyle: (sidebarStyle) =>
        setState((s) => ({ ...s, sidebarStyle })),
      setPageBackground: (pageBackground) =>
        setState((s) => ({ ...s, pageBackground })),
      setRadius: (radius) => setState((s) => ({ ...s, radius })),
      setOverride: (mode, token, hex) =>
        setState((s) => {
          const next = { ...s.overrides[mode] };
          const safe = hex ? normalizeHex(hex) : null;
          if (safe) next[token] = safe;
          else delete next[token];
          return { ...s, overrides: { ...s.overrides, [mode]: next } };
        }),
      clearOverrides: () =>
        setState((s) => ({ ...s, overrides: { light: {}, dark: {} } })),
      reset: () => setState(DEFAULT_APPEARANCE),
      resolveHex: (mode, token) => resolveTokenHex(vars[mode], token),
    }),
    [state, css, vars],
  );

  return (
    <AppearanceContext.Provider value={value}>
      {children}
    </AppearanceContext.Provider>
  );
}

export function useAppearance() {
  const context = React.useContext(AppearanceContext);
  if (!context) {
    throw new Error("useAppearance must be used within an AppearanceProvider");
  }
  return context;
}
