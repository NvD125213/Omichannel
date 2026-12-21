"use client";

import { create } from "zustand";
import { detectPlatform, type ShortcutPlatform } from "./keys";

/**
 * Cài đặt phím tắt lưu theo trình duyệt (localStorage): một người dùng máy Mac ở nhà và máy Windows ở công ty
 * cần cài đặt khác nhau trên từng máy, nên không lưu theo tài khoản.
 */

export type PlatformSetting = "auto" | ShortcutPlatform;

export interface ShortcutSettings {
  platform: PlatformSetting;
  /** Tắt hẳn mọi phím tắt của sản phẩm (phím của trình duyệt vẫn chạy). */
  enabled: boolean;
  /** Phím tắt chỉ một phím ký tự (J, K, R, G rồi D, Shift+N...). Tắt khi hay gõ nhầm hoặc dùng trình đọc màn hình. */
  singleKeys: boolean;
}

const STORAGE_KEY = "omnihub:shortcuts";
const DEFAULTS: ShortcutSettings = {
  platform: "auto",
  enabled: true,
  singleKeys: true,
};

function readSettings(): ShortcutSettings {
  try {
    const raw = JSON.parse(
      localStorage.getItem(STORAGE_KEY) ?? "null",
    ) as Partial<ShortcutSettings> | null;
    if (!raw || typeof raw !== "object") return DEFAULTS;
    return {
      platform:
        raw.platform === "mac" || raw.platform === "windows"
          ? raw.platform
          : "auto",
      enabled: raw.enabled !== false,
      singleKeys: raw.singleKeys !== false,
    };
  } catch {
    return DEFAULTS;
  }
}

interface ShortcutState extends ShortcutSettings {
  hydrated: boolean;
  /** Hệ điều hành tự nhận của máy này */
  detected: ShortcutPlatform;
  helpOpen: boolean;
  /** Bước đầu của chuỗi phím đang chờ phím thứ hai, vd. "g" */
  pending: string | null;
  hydrate: () => void;
  update: (patch: Partial<ShortcutSettings>) => void;
  setHelpOpen: (open: boolean) => void;
  setPending: (pending: string | null) => void;
}

export const useShortcutStore = create<ShortcutState>((set, get) => ({
  ...DEFAULTS,
  hydrated: false,
  detected: "windows",
  helpOpen: false,
  pending: null,
  hydrate: () => {
    if (get().hydrated) return;
    set({ ...readSettings(), detected: detectPlatform(), hydrated: true });
  },
  update: (patch) => {
    const next = { ...get(), ...patch };
    set(patch);
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          platform: next.platform,
          enabled: next.enabled,
          singleKeys: next.singleKeys,
        }),
      );
    } catch {
      // Trình duyệt chặn lưu trữ: cài đặt chỉ giữ đến khi tải lại trang
    }
  },
  setHelpOpen: (helpOpen) => set({ helpOpen }),
  setPending: (pending) => set({ pending }),
}));

/** Hệ điều hành đang áp dụng cho cách hiện phím và phím bổ trợ. */
export function useShortcutPlatform(): ShortcutPlatform {
  return useShortcutStore((state) =>
    state.platform === "auto" ? state.detected : state.platform,
  );
}
