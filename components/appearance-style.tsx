"use client";

import { useAppearance } from "@/contexts/appearance-context";
import { APPEARANCE_STYLE_ELEMENT_ID } from "@/lib/appearance/theme-engine";

/**
 * Chèn CSS giao diện (bảng màu, màu chủ đạo, bo góc...) vào trang. Chỉ đặt ở layout khu làm việc
 * (dashboard, chatbot): rời khỏi khu này (đăng xuất, trang công khai) thẻ biến mất và trang về
 * màu mặc định. Đặt ngoài ProtectedRoute để cả màn hình chờ đăng nhập cũng đúng màu.
 *
 * Lần render đầu ở server dùng CSS mặc định nên người dùng mới không bị nháy màu; người đã tùy chỉnh
 * được <AppearanceBootScript /> thay bằng CSS đã lưu trước khi trang vẽ.
 */
export function AppearanceStyle() {
  const { css } = useAppearance();
  return (
    <style
      id={APPEARANCE_STYLE_ELEMENT_ID}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: css }}
    />
  );
}
