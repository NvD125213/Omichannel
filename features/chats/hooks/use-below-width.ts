"use client";

import { useEffect, useLayoutEffect, useState, type RefObject } from "react";
import { SIDEBAR_RESIZE_SETTLE_MS } from "@/components/ui/sidebar";

const useIsomorphicLayoutEffect =
  typeof window === "undefined" ? useEffect : useLayoutEffect;

/**
 * `true` khi chiều rộng của phần tử nhỏ hơn `breakpoint` (px). Đo trước khi vẽ nên không nháy giao diện;
 * chỉ vẽ lại khi vượt qua mốc chứ không vẽ lại theo từng pixel khi kéo giãn.
 */
export function useBelowWidth(
  ref: RefObject<HTMLElement | null>,
  breakpoint: number,
): boolean {
  const [isBelow, setIsBelow] = useState(false);

  useIsomorphicLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;

    let timer: number | undefined;
    const update = () => {
      // Thanh menu đang thu/mở: chiều rộng còn đổi theo từng khung hình, đổi bố cục lúc này làm animation khựng
      if (element.closest("[data-sidebar-resizing]")) {
        window.clearTimeout(timer);
        timer = window.setTimeout(update, SIDEBAR_RESIZE_SETTLE_MS);
        return;
      }
      setIsBelow(element.clientWidth < breakpoint);
    };
    update();

    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => {
      observer.disconnect();
      window.clearTimeout(timer);
    };
  }, [ref, breakpoint]);

  return isBelow;
}
