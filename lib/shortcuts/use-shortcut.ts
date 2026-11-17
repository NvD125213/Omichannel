"use client";

import { useEffect, useRef } from "react";

type Handler = (event: KeyboardEvent) => void;

/** Nơi các màn hình đăng ký xử lý cho một phím tắt. Màn hình mở sau cùng được ưu tiên. */
const handlers = new Map<string, Array<{ current: Handler }>>();

export function getShortcutHandler(id: string): Handler | null {
  const list = handlers.get(id);
  const ref = list?.[list.length - 1];
  return ref ? ref.current : null;
}

export function hasShortcutHandler(id: string): boolean {
  return (handlers.get(id)?.length ?? 0) > 0;
}

/**
 * Gắn xử lý cho một phím tắt trong `lib/shortcuts/definitions.ts` khi component đang hiển thị.
 * `enabled=false` thì tạm bỏ (vd. chưa chọn hội thoại nào).
 */
export function useShortcut(id: string, handler: Handler, enabled = true) {
  const ref = useRef<{ current: Handler }>({ current: handler });
  useEffect(() => {
    ref.current.current = handler;
  });
  useEffect(() => {
    if (!enabled) return;
    const entry = ref.current;
    const list = handlers.get(id) ?? [];
    list.push(entry);
    handlers.set(id, list);
    return () => {
      const current = handlers.get(id) ?? [];
      const index = current.lastIndexOf(entry);
      if (index >= 0) current.splice(index, 1);
      if (current.length === 0) handlers.delete(id);
    };
  }, [id, enabled]);
}
