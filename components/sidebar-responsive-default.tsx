"use client";

import { useEffect, useRef } from "react";
import { useSidebar } from "@/components/ui/sidebar";

/** Cửa sổ nhỏ hơn mức này (px) thì thanh menu trái bắt đầu ở dạng thu gọn. */
const COLLAPSED_BELOW_WIDTH = 1100;

/**
 * Máy tính bảng (768–1099px): thanh menu trái 280px chiếm gần một phần ba màn hình nên mặc định thu gọn thành cột
 * biểu tượng. Chỉ áp dụng một lần khi vào ứng dụng; người dùng mở lại thì giữ theo ý họ. Điện thoại dùng ngăn kéo
 * riêng của thanh menu nên không bị ảnh hưởng.
 */
export function SidebarResponsiveDefault() {
  const { setOpen, isMobile } = useSidebar();
  const setOpenRef = useRef(setOpen);
  const applied = useRef(false);

  useEffect(() => {
    setOpenRef.current = setOpen;
  });

  useEffect(() => {
    if (applied.current || isMobile) return;
    applied.current = true;
    if (window.innerWidth < COLLAPSED_BELOW_WIDTH) setOpenRef.current(false);
  }, [isMobile]);

  return null;
}
