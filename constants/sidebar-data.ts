import type { SidebarData } from "@/lib/types";
import {
  IconArrowsShuffle,
  IconCategory2,
  IconChartBar,
  IconClockHour4,
  IconLayoutDashboard,
  IconLock,
  IconMessages,
  IconReportMoney,
  IconSend,
  IconSettings,
  IconUsers,
  IconUserPlus,
  IconShieldCheck,
  IconBuilding,
  IconFingerprint,
  IconTag,
  IconPhoneCall,
} from "@tabler/icons-react";
import { Command, Workflow, UserStar } from "lucide-react";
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
      ],
    },
    {
      title: "Tiếp cận khách",
      items: [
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
      title: "Quản trị",
      items: [
        {
          title: "Thiết lập",
          icon: IconSettings,
          items: [
            {
              title: "Tổng đài",
              url: "/settings/telephony",
              icon: IconPhoneCall,
              permissions: [PERMISSIONS.VIEW_OWN_TENANT_SETTINGS],
            },
            {
              title: "Tin nhắn nhanh",
              url: "/settings/canned-response",
              icon: IconMessages,
            },
            {
              title: "Luồng xử lý",
              url: "/tickets/flows",
              icon: Workflow,
              permissions: [PERMISSIONS.VIEW_TICKET_FLOWS],
            },
            {
              title: "SLA",
              url: "/tickets/slas",
              icon: IconClockHour4,
              permissions: [PERMISSIONS.VIEW_TICKETS],
            },
            {
              title: "Mẫu ticket",
              url: "/tickets/templates",
              icon: IconCategory2,
              permissions: [PERMISSIONS.VIEW_TICKET_TEMPLATES],
            },
            {
              title: "Phân phối ticket",
              url: "/tickets/distribution",
              icon: IconArrowsShuffle,
              permissions: [PERMISSIONS.VIEW_OWN_TENANT_SETTINGS],
            },
            {
              title: "Tag ticket",
              url: "/tickets/tags",
              icon: IconTag,
              permissions: [PERMISSIONS.VIEW_TAGS],
            },
            {
              title: "Tag khách hàng",
              url: "/customers/tags",
              icon: IconTag,
              permissions: [PERMISSIONS.VIEW_TAGS, PERMISSIONS.VIEW_CUSTOMERS],
            },
            {
              title: "Người dùng",
              url: "/users",
              icon: IconUserPlus,
              permissions: [PERMISSIONS.VIEW_USERS],
            },
            {
              title: "Phòng ban",
              url: "/departments",
              icon: IconBuilding,
              permissions: [
                PERMISSIONS.VIEW_DEPARTMENTS,
                PERMISSIONS.VIEW_GROUPS,
              ],
            },
            {
              title: "Vai trò",
              url: "/roles",
              icon: IconShieldCheck,
              permissions: [PERMISSIONS.VIEW_ROLES],
            },
            {
              title: "Phân quyền",
              url: "/permissions",
              icon: IconLock,
              permissions: [PERMISSIONS.ASSIGN_PERMISSIONS_TO_ROLE],
            },
            {
              title: "Cài đặt",
              icon: IconSettings,
              url: "/settings",
            },
          ],
        },
      ],
    },
  ],
};
