import { useSyncExternalStore } from "react";

/**
 * Theo dõi một media query (ví dụ `(pointer: coarse)` cho thiết bị cảm ứng).
 * Trên máy chủ và lần vẽ đầu tiên trả về `false` để khớp với bản dựng sẵn.
 */
export function useMatchMedia(query: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const mql = window.matchMedia(query);
      mql.addEventListener("change", onChange);
      return () => mql.removeEventListener("change", onChange);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}
