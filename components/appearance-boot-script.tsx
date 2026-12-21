"use client";

import {
  APPEARANCE_CSS_STORAGE_KEY,
  APPEARANCE_STYLE_ELEMENT_ID,
} from "@/lib/appearance/theme-engine";
import { useSyncExternalStore } from "react";

/**
 * Script chạy ngay khi trình duyệt đọc tới nó, trước khi trang vẽ: thay CSS mặc định trong thẻ
 * <style> của <AppearanceStyle /> bằng CSS người dùng đã lưu, để người đã tùy chỉnh không thấy màu
 * mặc định nháy lên một nhịp. Phải đặt ngay sau <AppearanceStyle /> (thẻ cần tồn tại trước).
 */
const BOOT_SCRIPT = `(function(){try{var c=localStorage.getItem(${JSON.stringify(
  APPEARANCE_CSS_STORAGE_KEY,
)});var e=document.getElementById(${JSON.stringify(
  APPEARANCE_STYLE_ELEMENT_ID,
)});if(c&&e)e.textContent=c;}catch(x){}})();`;

const subscribe = () => () => {};

/**
 * Chỉ xuất hiện ở lần render đầu từ server (và lần hydrate khớp với nó). Khi đã chuyển trang phía
 * trình duyệt, script sẽ không bao giờ chạy lại mà React còn báo lỗi nếu tạo thẻ <script>, nên bỏ qua.
 */
export function AppearanceBootScript() {
  const fromServer = useSyncExternalStore(
    subscribe,
    () => false,
    () => true,
  );
  if (!fromServer) return null;
  return <script dangerouslySetInnerHTML={{ __html: BOOT_SCRIPT }} />;
}
