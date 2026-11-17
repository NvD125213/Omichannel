import {
  IconMessageCircle,
  IconBuildingSkyscraper,
  IconHistory,
} from "@tabler/icons-react";
import type { SidebarData } from "@/lib/types";

/** Menu riêng của workspace Super Admin, tách khỏi menu vận hành của tenant. */
export const adminSidebarData: SidebarData = {
  teams: [],
  navGroups: [
    {
      title: "Quản trị nền tảng",
      items: [
        {
          title: "Doanh nghiệp",
          url: "/admin",
          icon: IconBuildingSkyscraper,
          requirePlatformAdmin: true,
        },
        {
          title: "Zalo ZBS",
          url: "/admin/zalo",
          icon: IconMessageCircle,
          requirePlatformAdmin: true,
        },
        {
          title: "Nhật ký hoạt động",
          url: "/admin/logs",
          icon: IconHistory,
          requirePlatformAdmin: true,
        },
      ],
    },
  ],
};

export function isAdminPath(pathname: string) {
  return pathname === "/admin" || pathname.startsWith("/admin/");
}
