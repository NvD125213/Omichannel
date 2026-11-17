import type { SidebarData } from "@/lib/types";
import {
  IconChartBar,
  IconChartLine,
  IconChecklist,
  IconGauge,
  IconHeartHandshake,
  IconLayoutDashboard,
  IconMessageCircle,
  IconMessages,
  IconLock,
  IconMoodSmile,
  IconPhoneCall,
  IconSend,
  IconSettings,
  IconTargetArrow,
  IconTicket,
  IconUserCheck,
  IconUsers,
  IconUserStar,
} from "@tabler/icons-react";
import { Command } from "lucide-react";
import { PERMISSIONS } from "@/constants/permission";

/**
 * Menu làm việc. Nhóm theo việc người dùng đang làm: việc của mình, trả lời khách, hồ sơ khách, gửi tin đi, xem số liệu.
 * Đổi tên hay thứ tự ở đây thì ô tìm kiếm (Ctrl K) đổi theo.
 */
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
      title: "Tổng quan",
      items: [
        {
          title: "Dashboard",
          url: "/dashboard",
          icon: IconLayoutDashboard,
        },
        {
          title: "Công việc",
          url: "/tasks",
          module: "customers",
          icon: IconChecklist,
          permissions: [PERMISSIONS.VIEW_TASKS],
        },
      ],
    },
    {
      title: "Hỗ trợ khách hàng",
      items: [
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
          title: "Zalo của tôi",
          url: "/zalo-private",
          module: "zalo_personal",
          icon: IconLock,
          permissions: [PERMISSIONS.USE_ZALO_PRIVATE],
        },
        {
          title: "Cuộc gọi",
          url: "/call-logs",
          module: "calls",
          icon: IconPhoneCall,
          permissions: [PERMISSIONS.VIEW_CALL_LOGS],
        },
        {
          title: "Ticket",
          url: "/tickets",
          module: "tickets",
          icon: IconTicket,
          permissions: [PERMISSIONS.VIEW_TICKETS],
        },
      ],
    },
    {
      title: "Khách hàng",
      items: [
        {
          title: "Khách hàng",
          url: "/customers",
          module: "customers",
          icon: IconUsers,
          permissions: [PERMISSIONS.VIEW_CUSTOMERS],
        },
        {
          title: "Khách hàng tiềm năng",
          url: "/lead",
          module: "customers",
          icon: IconTargetArrow,
          permissions: [PERMISSIONS.VIEW_CUSTOMERS],
        },
        {
          title: "Chăm sóc",
          url: "/customer-care",
          module: "customers",
          icon: IconHeartHandshake,
          permissions: [PERMISSIONS.VIEW_CUSTOMER_CARE],
        },
      ],
    },
    {
      title: "Gửi tin chủ động",
      items: [
        {
          title: "Nhắn hàng loạt",
          url: "/broadcasts",
          module: "broadcast",
          icon: IconSend,
          permissions: [
            PERMISSIONS.VIEW_BROADCASTS,
            PERMISSIONS.SEND_BROADCAST,
          ],
        },
        {
          title: "Zalo ZBS",
          url: "/zalo-campaigns",
          module: "zalo_zbs",
          icon: IconMessageCircle,
          permissions: [
            PERMISSIONS.SEND_ZALO_TEMPLATE,
            PERMISSIONS.VIEW_ZALO_CAMPAIGNS,
            PERMISSIONS.SEND_ZALO_CALL_REQUEST,
          ],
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
          // Mục con tự lọc theo quyền của từng báo cáo; không còn mục con nào thì "Báo cáo" cũng ẩn
          // Thứ tự: tổng quan, theo kênh, theo khách hàng, theo nhân viên
          items: [
            {
              title: "Tổng quan điều hành",
              url: "/reports",
              icon: IconGauge,
              permissions: [PERMISSIONS.VIEW_EXECUTIVE_REPORTS],
            },
            {
              title: "Hội thoại",
              url: "/reports/conversations",
              icon: IconMessages,
              permissions: [PERMISSIONS.VIEW_MESSAGING_REPORTS],
            },
            {
              title: "Chia chat",
              url: "/reports/chat-queue",
              icon: IconUserCheck,
              permissions: [PERMISSIONS.VIEW_MESSAGING_REPORTS],
            },
            {
              title: "Cuộc gọi",
              url: "/reports/calls",
              icon: IconPhoneCall,
              permissions: [PERMISSIONS.VIEW_CALL_REPORTS],
            },
            {
              title: "Ticket và SLA",
              url: "/reports/tickets",
              icon: IconTicket,
              permissions: [PERMISSIONS.VIEW_TICKET_REPORTS],
            },
            {
              title: "Zalo ZBS và ZCC",
              url: "/reports/zalo",
              module: "zalo_zbs",
              icon: IconMessageCircle,
              permissions: [
                PERMISSIONS.VIEW_MESSAGING_REPORTS,
                PERMISSIONS.VIEW_ZALO_CAMPAIGNS,
              ],
            },
            {
              title: "Khách hàng",
              url: "/reports/customers",
              icon: IconUsers,
              permissions: [PERMISSIONS.VIEW_CUSTOMER_REPORTS],
            },
            {
              title: "Đánh giá CSAT",
              url: "/reports/csat",
              icon: IconMoodSmile,
              permissions: [PERMISSIONS.VIEW_CSAT_REPORTS],
            },
            {
              title: "Bảng điểm nhân viên",
              url: "/reports/agents",
              icon: IconUserStar,
              permissions: [PERMISSIONS.VIEW_AGENT_REPORTS],
            },
            {
              title: "Hiệu suất nhân viên",
              url: "/reports/performance",
              icon: IconChartLine,
              permissions: [PERMISSIONS.VIEW_MESSAGING_REPORTS],
            },
          ],
        },
      ],
    },
    {
      title: "Hệ thống",
      // Ghim ở đáy thanh menu, tách khỏi các mục làm việc hằng ngày
      footer: true,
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
