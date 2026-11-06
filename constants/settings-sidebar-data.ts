import {
  IconArrowLeft,
  IconArrowsShuffle,
  IconBell,
  IconBuilding,
  IconBuildingStore,
  IconCategory2,
  IconClockHour4,
  IconFingerprint,
  IconListDetails,
  IconLock,
  IconMessageBolt,
  IconMessages,
  IconPalette,
  IconPhoneCall,
  IconShieldCheck,
  IconTag,
  IconUserCog,
  IconUserPlus,
  IconUsersGroup,
} from "@tabler/icons-react";
import { Workflow } from "lucide-react";
import { PERMISSIONS } from "@/constants/permission";
import type { SidebarData } from "@/lib/types";

/** Thay menu làm việc khi vào khu thiết lập, nên mỗi lúc chỉ có một menu. */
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
          title: "Trường thông tin khách",
          url: "/settings/object-schema",
          icon: IconListDetails,
          permissions: [PERMISSIONS.EDIT_OWN_TENANT_SETTINGS],
        },
        {
          title: "Tag khách hàng",
          url: "/customers/tags",
          icon: IconTag,
          permissions: [PERMISSIONS.VIEW_TAGS, PERMISSIONS.VIEW_CUSTOMERS],
        },
      ],
    },
    {
      title: "Nhân sự",
      items: [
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
      title: "Kênh liên lạc",
      items: [
        {
          title: "Kênh chat",
          url: "/settings/channel",
          icon: IconMessages,
          permissions: [
            PERMISSIONS.VIEW_MESSAGING_INBOXES,
            PERMISSIONS.CREATE_MESSAGING_INBOX,
          ],
        },
        {
          title: "Tổng đài",
          url: "/settings/telephony",
          icon: IconPhoneCall,
          permissions: [PERMISSIONS.VIEW_OWN_TENANT_SETTINGS],
        },
        {
          title: "Tin nhắn nhanh",
          url: "/settings/canned-response",
          icon: IconMessageBolt,
          permissions: [PERMISSIONS.VIEW_MESSAGING_CONVERSATIONS],
        },
        {
          title: "Nhãn hội thoại",
          url: "/settings/label",
          icon: IconTag,
          permissions: [
            PERMISSIONS.VIEW_MESSAGING_LABELS,
            PERMISSIONS.CREATE_MESSAGING_LABEL,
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
