import type { SidebarData } from "@/lib/types";
import {
  IconChartBar,
  IconLayoutDashboard,
  IconMessages,
  IconReportMoney,
  IconSend,
  IconSettings,
  IconUsers,
  IconPhoneCall,
} from "@tabler/icons-react";
import { Command, UserStar } from "lucide-react";
import { PERMISSIONS } from "@/constants/permission";

export const sidebarData: SidebarData = {
  teams: [
    {
      name: "Omichannel",
      logo: Command,
      plan: "Omichannel",
    },
  ],
  navGroups: [
    {
      title: "Công việc",
      items: [
        {
          title: "Dashboard",
          url: "/dashboard",
          icon: IconLayoutDashboard,
        },
        {
          title: "Trò chuyện",
          url: "/chats",
          badgeColor: "green",
          icon: IconMessages,
          permissions: [
            PERMISSIONS.VIEW_MESSAGING_CONVERSATIONS,
            PERMISSIONS.SEND_MESSAGING_MESSAGE,
          ],
        },
        {
          title: "Ticket",
          url: "/tickets",
          icon: IconReportMoney,
          permissions: [PERMISSIONS.VIEW_TICKETS],
        },
        {
          title: "Cuộc gọi",
          url: "/call-logs",
          icon: IconPhoneCall,
          permissions: [PERMISSIONS.VIEW_CALL_LOGS],
        },
        {
          title: "Khách hàng",
          url: "/customers",
          icon: IconUsers,
          permissions: [PERMISSIONS.VIEW_CUSTOMERS],
        },
        {
          title: "Khách hàng tiềm năng",
          url: "/lead",
          icon: UserStar,
          permissions: [PERMISSIONS.VIEW_CUSTOMERS],
        },
        {
          title: "Nhắn hàng loạt",
          url: "/broadcasts",
          icon: IconSend,
          permissions: [PERMISSIONS.SEND_BROADCAST],
        },
      ],
    },
    {
      title: "Phân tích",
      items: [
        {
          title: "Báo cáo",
          icon: IconChartBar,
          permissions: [PERMISSIONS.VIEW_MESSAGING_REPORTS],
          items: [
            {
              title: "Vận hành",
              url: "/reports",
              icon: IconChartBar,
              permissions: [PERMISSIONS.VIEW_MESSAGING_REPORTS],
            },
            {
              title: "Hội thoại",
              url: "/reports/conversations",
              icon: IconMessages,
              permissions: [PERMISSIONS.VIEW_MESSAGING_REPORTS],
            },
            {
              title: "Hiệu suất nhân viên",
              url: "/reports/performance",
              icon: IconUsers,
              permissions: [PERMISSIONS.VIEW_MESSAGING_REPORTS],
            },
            {
              title: "Đánh giá CSAT",
              url: "/reports/csat",
              icon: IconChartBar,
              permissions: [PERMISSIONS.VIEW_MESSAGING_REPORTS],
            },
          ],
        },
      ],
    },
    {
      title: "Hệ thống",
      items: [
        {
          title: "Thiết lập",
          url: "/settings",
          icon: IconSettings,
        },
      ],
    },
  ],
};
