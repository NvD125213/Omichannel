"use client";

import * as React from "react";

export interface SidebarConfig {
  variant: "sidebar" | "floating" | "inset";
  collapsible: "offcanvas" | "icon" | "none";
  side: "left" | "right";
}

export interface SidebarContextValue {
  config: SidebarConfig;
  updateConfig: (config: Partial<SidebarConfig>) => void;
  /** Đưa kiểu thanh menu về mặc định. */
  resetConfig: () => void;
}

export const SidebarContext = React.createContext<SidebarContextValue | null>(
  null,
);

const STORAGE_KEY = "app-sidebar-config";

export const DEFAULT_SIDEBAR_CONFIG: SidebarConfig = {
  variant: "inset",
  collapsible: "icon",
  side: "left",
};

/** Đọc cấu hình đã lưu, từng trường sai giá trị thì dùng mặc định. */
function readStored(): SidebarConfig {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SIDEBAR_CONFIG;
    const data = JSON.parse(raw) as Partial<
      Record<keyof SidebarConfig, unknown>
    >;
    const pick = <K extends keyof SidebarConfig>(
      key: K,
      allowed: SidebarConfig[K][],
    ): SidebarConfig[K] =>
      allowed.includes(data[key] as SidebarConfig[K])
        ? (data[key] as SidebarConfig[K])
        : DEFAULT_SIDEBAR_CONFIG[key];
    return {
      variant: pick("variant", ["sidebar", "floating", "inset"]),
      collapsible: pick("collapsible", ["offcanvas", "icon", "none"]),
      side: pick("side", ["left", "right"]),
    };
  } catch {
    return DEFAULT_SIDEBAR_CONFIG;
  }
}

export function SidebarConfigProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [config, setConfig] = React.useState<SidebarConfig>(
    DEFAULT_SIDEBAR_CONFIG,
  );
  const [hydrated, setHydrated] = React.useState(false);

  React.useEffect(() => {
    setConfig(readStored());
    setHydrated(true);
  }, []);

  React.useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
    } catch {
      // Trình duyệt chặn lưu trữ: cấu hình vẫn đổi trong phiên này
    }
  }, [config, hydrated]);

  const updateConfig = React.useCallback(
    (newConfig: Partial<SidebarConfig>) => {
      setConfig((prev) => ({ ...prev, ...newConfig }));
    },
    [],
  );

  const resetConfig = React.useCallback(
    () => setConfig(DEFAULT_SIDEBAR_CONFIG),
    [],
  );

  return (
    <SidebarContext.Provider value={{ config, updateConfig, resetConfig }}>
      {children}
    </SidebarContext.Provider>
  );
}

export function useSidebarConfig() {
  const context = React.useContext(SidebarContext);
  if (!context) {
    throw new Error(
      "useSidebarConfig must be used within a SidebarConfigProvider",
    );
  }
  return context;
}
