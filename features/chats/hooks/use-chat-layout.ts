"use client";

import { useEffect, useLayoutEffect, useState, type RefObject } from "react";
import { SIDEBAR_RESIZE_SETTLE_MS } from "@/components/ui/sidebar";

/**
 * Kiểu bố cục màn hình trò chuyện, tính theo CHIỀU RỘNG CỦA CHÍNH KHUNG CHỨA (không phải cửa sổ trình duyệt),
 * vì thanh menu trái của ứng dụng lúc rộng lúc thu gọn nên cùng một cửa sổ có thể cho ra khung chứa rất khác nhau.
 *
 * - `narrow` (< 768px, điện thoại): hiện lần lượt danh sách hoặc hội thoại, như một ứng dụng nhắn tin.
 * - `medium` (768–1119px): danh sách + hội thoại, thông tin khách mở bằng ngăn kéo.
 * - `wide` (≥ 1120px): danh sách + hội thoại + cột thông tin khách ghim bên phải.
 */
export type ChatLayout = "narrow" | "medium" | "wide";

export const CHAT_NARROW_MAX_WIDTH = 768;
export const CHAT_WIDE_MIN_WIDTH = 1120;

export function bucketChatLayout(width: number): ChatLayout {
  if (width < CHAT_NARROW_MAX_WIDTH) return "narrow";
  if (width < CHAT_WIDE_MIN_WIDTH) return "medium";
  return "wide";
}

// Trên máy chủ không có layout effect; dùng useEffect để khỏi cảnh báo, trên trình duyệt đo trước khi vẽ.
const useIsomorphicLayoutEffect =
  typeof window === "undefined" ? useEffect : useLayoutEffect;

/**
 * Chỉ lưu "nhóm" bố cục (3 giá trị) chứ không lưu chiều rộng, nên kéo giãn cửa sổ chỉ làm màn hình
 * vẽ lại đúng lúc đổi nhóm. Giá trị ban đầu là `wide` để khớp với bản dựng trên máy chủ; ngay trước
 * khi vẽ lần đầu trên trình duyệt nó được đo lại.
 */
export function useChatLayout(ref: RefObject<HTMLElement | null>): ChatLayout {
  const [layout, setLayout] = useState<ChatLayout>("wide");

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
      setLayout(bucketChatLayout(element.clientWidth));
    };
    update();

    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => {
      observer.disconnect();
      window.clearTimeout(timer);
    };
  }, [ref]);

  return layout;
}
