import type { SidebarData } from "@/lib/types";
import {
  IconChartBar,
  IconChecklist,
  IconGauge,
  IconLayoutDashboard,
  IconMessages,
  IconReportMoney,
  IconSend,
  IconSettings,
  IconTicket,
  IconUsers,
  IconUserStar,
  IconPhoneCall,
  IconHeartHandshake,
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
          module: "messaging",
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
          module: "tickets",
          icon: IconReportMoney,
          permissions: [PERMISSIONS.VIEW_TICKETS],
        },
        {
          title: "Cuộc gọi",
          url: "/call-logs",
          module: "calls",
          icon: IconPhoneCall,
          permissions: [PERMISSIONS.VIEW_CALL_LOGS],
        },
        {
          title: "Khách hàng",
          url: "/customers",
          module: "customers",
          icon: IconUsers,
          permissions: [PERMISSIONS.VIEW_CUSTOMERS],
        },
        {
          title: "Chăm sóc",
          url: "/customer-care",
          module: "customers",
          icon: IconHeartHandshake,
          permissions: [PERMISSIONS.VIEW_CUSTOMERS],
        },
        {
          title: "Công việc",
          url: "/tasks",
          module: "customers",
          icon: IconChecklist,
          permissions: [PERMISSIONS.VIEW_CUSTOMERS],
        },
        {
          title: "Khách hàng tiềm năng",
          url: "/lead",
          module: "customers",
          icon: UserStar,
          permissions: [PERMISSIONS.VIEW_CUSTOMERS],
        },
        {
          title: "Nhắn hàng loạt",
          url: "/broadcasts",
          module: "broadcast",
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
          module: "analytics",
          icon: IconChartBar,
          permissions: [PERMISSIONS.VIEW_MESSAGING_REPORTS],
          items: [
            {
              title: "Tổng quan điều hành",
              url: "/reports",
              icon: IconGauge,
              permissions: [PERMISSIONS.VIEW_MESSAGING_REPORTS],
            },
            {
              title: "Ticket và SLA",
              url: "/reports/tickets",
              icon: IconTicket,
              permissions: [PERMISSIONS.VIEW_MESSAGING_REPORTS],
            },
            {
              title: "Cuộc gọi",
              url: "/reports/calls",
              icon: IconPhoneCall,
              permissions: [PERMISSIONS.VIEW_MESSAGING_REPORTS],
            },
            {
              title: "Chia chat",
              url: "/reports/chat-queue",
              icon: IconMessages,
              permissions: [PERMISSIONS.VIEW_MESSAGING_REPORTS],
            },
            {
              title: "Khách hàng",
              url: "/reports/customers",
              icon: IconUsers,
              permissions: [PERMISSIONS.VIEW_MESSAGING_REPORTS],
            },
            {
              title: "Bảng điểm nhân viên",
              url: "/reports/agents",
              icon: IconUserStar,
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
