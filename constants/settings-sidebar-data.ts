import {
  IconArrowLeft,
  IconArrowsShuffle,
  IconBell,
  IconBolt,
  IconBuilding,
  IconBuildingStore,
  IconCalendarTime,
  IconCategory2,
  IconClockHour4,
  IconFingerprint,
  IconKeyboard,
  IconForms,
  IconListDetails,
  IconLock,
  IconMessageBolt,
  IconMessages,
  IconPalette,
  IconPhoneCall,
  IconShieldCheck,
  IconShieldLock,
  IconTag,
  IconUserCheck,
  IconUserCog,
  IconUserPlus,
  IconUsersGroup,
  IconWebhook,
  IconHeartHandshake,
  IconMessageCircle,
} from "@tabler/icons-react";
import { Workflow } from "lucide-react";
import { PERMISSIONS } from "@/constants/permission";
import type { SidebarData } from "@/lib/types";

/**
 * Thay menu làm việc khi vào khu thiết lập, nên mỗi lúc chỉ có một menu.
 * Nhóm đầu ("Quay lại làm việc") phải đứng đầu: ô tìm kiếm bỏ nhóm này bằng slice(1).
 */
export const settingsSidebarData: SidebarData = {
  teams: [],
  navGroups: [
    {
      title: "Thiết lập",
      items: [
        { title: "Quay lại làm việc", url: "/dashboard", icon: IconArrowLeft },
      ],
    },
    {
      title: "Tài khoản của tôi",
      items: [
        { title: "Hồ sơ", url: "/settings", icon: IconUserCog },
        { title: "Bảo mật", url: "/settings/account", icon: IconShieldCheck },
        { title: "Thông báo", url: "/settings/notifications", icon: IconBell },
        { title: "Giao diện", url: "/settings/appearance", icon: IconPalette },
        { title: "Phím tắt", url: "/settings/shortcuts", icon: IconKeyboard },
      ],
    },
    {
      title: "Doanh nghiệp",
      items: [
        {
          title: "Thông tin doanh nghiệp",
          url: "/settings/tenant",
          icon: IconBuildingStore,
          hideForPlatformAdmin: true,
          permissions: [
            PERMISSIONS.VIEW_OWN_TENANT_SETTINGS,
            PERMISSIONS.EDIT_OWN_TENANT_SETTINGS,
          ],
        },
        {
          title: "Bảo vệ dữ liệu AI",
          url: "/settings/ai-privacy",
          module: "ai_bot",
          icon: IconShieldLock,
          permissions: [
            PERMISSIONS.VIEW_OWN_TENANT_SETTINGS,
            PERMISSIONS.MANAGE_AI_PRIVACY,
            PERMISSIONS.MANAGE_KG_RESOURCES,
          ],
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
          permissions: [PERMISSIONS.VIEW_DEPARTMENTS],
        },
        {
          title: "Đội nhóm",
          url: "/settings/team",
          module: "messaging",
          icon: IconUsersGroup,
          permissions: [
            PERMISSIONS.VIEW_MESSAGING_TEAMS,
            PERMISSIONS.CREATE_MESSAGING_TEAM,
          ],
        },
        {
          title: "Vai trò",
          url: "/roles",
          icon: IconFingerprint,
          permissions: [PERMISSIONS.VIEW_ROLES],
        },
        {
          title: "Phân quyền",
          url: "/permissions",
          icon: IconLock,
          permissions: [PERMISSIONS.ASSIGN_PERMISSIONS_TO_ROLE],
        },
      ],
    },
    {
      title: "Khách hàng",
      items: [
        {
          title: "Trường thông tin khách",
          url: "/settings/object-schema",
          module: "customers",
          icon: IconListDetails,
          permissions: [PERMISSIONS.MANAGE_OBJECT_SCHEMAS],
        },
        {
          title: "Tag khách hàng",
          url: "/customers/tags",
          module: "customers",
          icon: IconTag,
          permissions: [PERMISSIONS.VIEW_TAGS, PERMISSIONS.VIEW_CUSTOMERS],
        },
        {
          title: "Chăm sóc khách hàng",
          url: "/settings/customer-care",
          module: "customers",
          icon: IconHeartHandshake,
          permissions: [PERMISSIONS.MANAGE_CUSTOMER_CARE],
        },
      ],
    },
    {
      title: "Kênh liên lạc",
      items: [
        {
          title: "Kênh chat",
          url: "/settings/channel",
          module: "messaging",
          icon: IconMessages,
          permissions: [
            PERMISSIONS.VIEW_MESSAGING_INBOXES,
            PERMISSIONS.CREATE_MESSAGING_INBOX,
          ],
        },
        {
          title: "Tổng đài",
          url: "/settings/telephony",
          module: "calls",
          icon: IconPhoneCall,
          permissions: [
            PERMISSIONS.VIEW_OWN_TENANT_SETTINGS,
            PERMISSIONS.MANAGE_CALL_SETTINGS,
          ],
        },
        {
          title: "Zalo ZBS và ZCC",
          url: "/settings/zalo-zbs",
          module: "zalo_zbs",
          icon: IconMessageCircle,
          permissions: [
            PERMISSIONS.MANAGE_ZALO_TEMPLATES,
            PERMISSIONS.VIEW_ZALO_WALLET,
            PERMISSIONS.MANAGE_ZALO_CALL,
          ],
        },
      ],
    },
    {
      title: "Trò chuyện",
      items: [
        {
          title: "Chia chat",
          url: "/settings/chat-distribution",
          module: "messaging",
          icon: IconUserCheck,
          permissions: [PERMISSIONS.MANAGE_CHAT_DISTRIBUTION],
        },
        {
          title: "Ca trực",
          url: "/settings/chat-shifts",
          module: "messaging",
          icon: IconCalendarTime,
          permissions: [PERMISSIONS.MANAGE_CHAT_SHIFTS],
        },
        {
          title: "Tin nhắn nhanh",
          url: "/settings/canned-response",
          module: "messaging",
          icon: IconMessageBolt,
          permissions: [PERMISSIONS.VIEW_MESSAGING_CONVERSATIONS],
        },
        {
          title: "Nhãn hội thoại",
          url: "/settings/label",
          module: "messaging",
          icon: IconTag,
          permissions: [
            PERMISSIONS.VIEW_MESSAGING_LABELS,
            PERMISSIONS.CREATE_MESSAGING_LABEL,
          ],
        },
        {
          title: "Thuộc tính tùy chỉnh",
          url: "/settings/custom-attribute",
          module: "messaging",
          icon: IconForms,
          permissions: [
            PERMISSIONS.VIEW_OWN_TENANT_SETTINGS,
            PERMISSIONS.MANAGE_CUSTOM_ATTRIBUTES,
          ],
        },
      ],
    },
    {
      title: "Ticket",
      items: [
        {
          title: "Luồng xử lý",
          url: "/tickets/flows",
          module: "tickets",
          icon: Workflow,
          permissions: [PERMISSIONS.VIEW_TICKET_FLOWS],
        },
        {
          title: "SLA",
          url: "/tickets/slas",
          module: "tickets",
          icon: IconClockHour4,
          permissions: [
            PERMISSIONS.VIEW_TICKETS,
            PERMISSIONS.MANAGE_TICKET_SLAS,
          ],
        },
        {
          title: "Mẫu ticket",
          url: "/tickets/templates",
          module: "tickets",
          icon: IconCategory2,
          permissions: [PERMISSIONS.VIEW_TICKET_TEMPLATES],
        },
        {
          title: "Phân phối ticket",
          url: "/tickets/distribution",
          module: "tickets",
          icon: IconArrowsShuffle,
          permissions: [
            PERMISSIONS.VIEW_OWN_TENANT_SETTINGS,
            PERMISSIONS.MANAGE_TICKET_DISTRIBUTION,
          ],
        },
        {
          title: "Tag ticket",
          url: "/tickets/tags",
          module: "tickets",
          icon: IconTag,
          permissions: [PERMISSIONS.VIEW_TAGS],
        },
      ],
    },
    {
      title: "Tự động và tích hợp",
      items: [
        {
          title: "Tự động hóa",
          url: "/settings/automation",
          module: "messaging",
          icon: IconBolt,
          permissions: [
            PERMISSIONS.VIEW_OWN_TENANT_SETTINGS,
            PERMISSIONS.MANAGE_AUTOMATION,
          ],
        },
        {
          title: "Webhook",
          url: "/settings/webhook",
          module: "messaging",
          icon: IconWebhook,
          permissions: [
            PERMISSIONS.VIEW_OWN_TENANT_SETTINGS,
            PERMISSIONS.MANAGE_WEBHOOKS,
          ],
        },
      ],
    },
  ],
};

const SETTINGS_PREFIXES = [
  "/settings",
  "/users",
  "/departments",
  "/roles",
  "/permissions",
  "/customers/tags",
  "/tickets/flows",
  "/tickets/slas",
  "/tickets/templates",
  "/tickets/distribution",
  "/tickets/tags",
];

export function isSettingsPath(pathname: string) {
  return SETTINGS_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}
