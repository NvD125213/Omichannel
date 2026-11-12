"use client";

import { SidebarProvider } from "@/components/ui/sidebar";
import { useSidebarConfig } from "@/contexts/sidebar-context";
import { cn } from "@/lib/utils";
import type * as React from "react";

/**
 * SidebarProvider theo cấu hình thanh menu của người dùng (Cài đặt → Giao diện).
 *
 * Thanh menu luôn được khai báo trước vùng nội dung trong DOM (các luật `peer-*` của SidebarInset cần
 * thứ tự đó). Khi đặt bên phải, đảo chiều hàng flex để khoảng đệm của thanh menu nằm bên phải cùng
 * thanh cố định, nếu không nó sẽ đè lên nội dung còn bên trái trống một khoảng.
 */
export function AppSidebarProvider({
  className,
  ...props
}: React.ComponentProps<typeof SidebarProvider>) {
  const { config } = useSidebarConfig();
  return (
    <SidebarProvider
      className={cn(config.side === "right" && "flex-row-reverse", className)}
      {...props}
    />
  );
}
