/**
 * Map đường dẫn `(dashboard)` → quyền bắt buộc (hasAnyPermission).
 * Đồng bộ resource VIEW/CREATE/EDIT/… với `constants/permission.ts`.
 */

import { PERMISSIONS, type Permission } from "@/constants/permission";

function normalizePath(pathname: string): string {
  const bare = pathname.split("?")[0]?.split("#")[0] ?? pathname;
  if (bare.length > 1 && bare.endsWith("/")) return bare.slice(0, -1);
  return bare || "/";
}

function matches(path: string, prefix: string): boolean {
  return path === prefix || path.startsWith(`${prefix}/`);
}

/**
 * Trả về danh sách quyền cần có (any-of) cho route.
 * `null` = chỉ cần đăng nhập (không check permission).
 */
export function getRequiredPermissionsForPath(
  pathname: string,
): Permission[] | null {
  const path = normalizePath(pathname);

  // ── Tickets ──────────────────────────────────────────────────────────
  if (/^\/tickets\/flows\/[^/]+\/steps$/.test(path)) {
    return [PERMISSIONS.VIEW_TICKET_FLOW_STEPS];
  }
  if (matches(path, "/tickets/flows")) {
    return [PERMISSIONS.VIEW_TICKET_FLOWS];
  }
  if (matches(path, "/tickets/templates")) {
    return [PERMISSIONS.VIEW_TICKET_TEMPLATES];
  }
  if (matches(path, "/tickets/distribution")) {
    return [
      PERMISSIONS.VIEW_OWN_TENANT_SETTINGS,
      PERMISSIONS.MANAGE_TICKET_DISTRIBUTION,
    ];
  }
  if (matches(path, "/tickets/slas")) {
    return [PERMISSIONS.VIEW_TICKETS, PERMISSIONS.MANAGE_TICKET_SLAS];
  }
  if (matches(path, "/tickets/tags")) {
    return [PERMISSIONS.VIEW_TAGS];
  }
  if (matches(path, "/tickets")) {
    return [PERMISSIONS.VIEW_TICKETS];
  }

  // ── Customers ────────────────────────────────────────────────────────
  if (matches(path, "/broadcasts")) {
    return [PERMISSIONS.VIEW_BROADCASTS, PERMISSIONS.SEND_BROADCAST];
  }
  if (matches(path, "/zalo-campaigns")) {
    return [
      PERMISSIONS.SEND_ZALO_TEMPLATE,
      PERMISSIONS.VIEW_ZALO_CAMPAIGNS,
      PERMISSIONS.SEND_ZALO_CALL_REQUEST,
    ];
  }
  if (matches(path, "/reports/zalo")) {
    return [
      PERMISSIONS.VIEW_MESSAGING_REPORTS,
      PERMISSIONS.VIEW_ZALO_CAMPAIGNS,
      PERMISSIONS.SEND_ZALO_TEMPLATE,
      PERMISSIONS.SEND_ZALO_CALL_REQUEST,
    ];
  }
  // Mỗi báo cáo một quyền; báo cáo hội thoại, hiệu suất, chia chat dùng quyền báo cáo hội thoại
  if (path === "/reports") return [PERMISSIONS.VIEW_EXECUTIVE_REPORTS];
  if (matches(path, "/reports/tickets"))
    return [PERMISSIONS.VIEW_TICKET_REPORTS];
  if (matches(path, "/reports/calls")) return [PERMISSIONS.VIEW_CALL_REPORTS];
  if (matches(path, "/reports/customers"))
    return [PERMISSIONS.VIEW_CUSTOMER_REPORTS];
  if (matches(path, "/reports/agents")) return [PERMISSIONS.VIEW_AGENT_REPORTS];
  if (matches(path, "/reports/csat")) return [PERMISSIONS.VIEW_CSAT_REPORTS];
  if (matches(path, "/reports")) {
    return [PERMISSIONS.VIEW_MESSAGING_REPORTS];
  }

  if (matches(path, "/customers/tags")) {
    return [PERMISSIONS.VIEW_TAGS, PERMISSIONS.VIEW_CUSTOMERS];
  }
  if (matches(path, "/customer-care")) {
    return [PERMISSIONS.VIEW_CUSTOMER_CARE];
  }
  if (matches(path, "/tasks")) {
    return [PERMISSIONS.VIEW_TASKS];
  }
  if (matches(path, "/customers/leads") || matches(path, "/lead")) {
    return [PERMISSIONS.VIEW_CUSTOMERS];
  }
  if (matches(path, "/customers")) {
    return [PERMISSIONS.VIEW_CUSTOMERS];
  }

  // ── Users / roles / permissions / tenants ────────────────────────────
  if (matches(path, "/users")) {
    return [PERMISSIONS.VIEW_USERS];
  }
  if (matches(path, "/roles")) {
    return [PERMISSIONS.VIEW_ROLES];
  }
  if (matches(path, "/permissions")) {
    return [
      PERMISSIONS.VIEW_PERMISSIONS,
      PERMISSIONS.ASSIGN_PERMISSIONS_TO_ROLE,
    ];
  }
  if (matches(path, "/tenants")) {
    return [PERMISSIONS.VIEW_TENANTS];
  }

  // ── Departments & groups ─────────────────────────────────────────────
  if (matches(path, "/departments") && path.includes("/groups")) {
    return [PERMISSIONS.VIEW_GROUPS, PERMISSIONS.VIEW_DEPARTMENTS];
  }
  if (matches(path, "/departments")) {
    // /departments/[id] hiện hiển thị nhóm — cho phép VIEW_DEPARTMENTS hoặc VIEW_GROUPS
    return [PERMISSIONS.VIEW_DEPARTMENTS, PERMISSIONS.VIEW_GROUPS];
  }

  // ── Messaging — chats ────────────────────────────────────────────────
  if (matches(path, "/chats")) {
    return [
      PERMISSIONS.VIEW_MESSAGING_CONVERSATIONS,
      PERMISSIONS.SEND_MESSAGING_MESSAGE,
      PERMISSIONS.BULK_MESSAGING_ACTIONS,
    ];
  }

  // ── Messaging — settings ─────────────────────────────────────────────
  if (matches(path, "/settings/channel/new")) {
    return [
      PERMISSIONS.CREATE_MESSAGING_INBOX,
      PERMISSIONS.VIEW_MESSAGING_INBOXES,
    ];
  }
  if (
    matches(path, "/settings/channel") &&
    (path.includes("/edit") || /\/settings\/channel\/[^/]+/.test(path))
  ) {
    return [
      PERMISSIONS.EDIT_MESSAGING_INBOX,
      PERMISSIONS.VIEW_MESSAGING_INBOXES,
      PERMISSIONS.MANAGE_MESSAGING_INBOX_MEMBERS,
    ];
  }
  if (matches(path, "/settings/channel")) {
    return [PERMISSIONS.VIEW_MESSAGING_INBOXES];
  }

  if (matches(path, "/settings/team/new")) {
    return [
      PERMISSIONS.CREATE_MESSAGING_TEAM,
      PERMISSIONS.VIEW_MESSAGING_TEAMS,
    ];
  }
  if (
    matches(path, "/settings/team") &&
    (path.includes("/edit") || /\/settings\/team\/[^/]+/.test(path))
  ) {
    return [
      PERMISSIONS.EDIT_MESSAGING_TEAM,
      PERMISSIONS.VIEW_MESSAGING_TEAMS,
      PERMISSIONS.MANAGE_MESSAGING_TEAM_MEMBERS,
    ];
  }
  if (matches(path, "/settings/team")) {
    return [PERMISSIONS.VIEW_MESSAGING_TEAMS];
  }

  if (matches(path, "/settings/agent")) {
    return [
      PERMISSIONS.VIEW_MESSAGING_AGENTS,
      PERMISSIONS.CREATE_MESSAGING_AGENT,
      PERMISSIONS.EDIT_MESSAGING_AGENT,
    ];
  }

  if (matches(path, "/settings/label")) {
    return [
      PERMISSIONS.VIEW_MESSAGING_LABELS,
      PERMISSIONS.CREATE_MESSAGING_LABEL,
      PERMISSIONS.DELETE_MESSAGING_LABEL,
    ];
  }

  if (matches(path, "/settings/ai-privacy")) {
    return [
      PERMISSIONS.VIEW_OWN_TENANT_SETTINGS,
      PERMISSIONS.MANAGE_AI_PRIVACY,
      PERMISSIONS.MANAGE_KG_RESOURCES,
    ];
  }
  if (matches(path, "/settings/customer-care")) {
    return [PERMISSIONS.MANAGE_CUSTOMER_CARE];
  }
  if (matches(path, "/settings/zalo-zbs")) {
    return [
      PERMISSIONS.MANAGE_ZALO_TEMPLATES,
      PERMISSIONS.VIEW_ZALO_WALLET,
      PERMISSIONS.MANAGE_ZALO_CALL,
    ];
  }
  if (matches(path, "/settings/chat-shifts")) {
    return [PERMISSIONS.MANAGE_CHAT_SHIFTS];
  }
  if (matches(path, "/settings/chat-distribution")) {
    return [PERMISSIONS.MANAGE_CHAT_DISTRIBUTION];
  }

  if (matches(path, "/settings/telephony")) {
    return [
      PERMISSIONS.VIEW_OWN_TENANT_SETTINGS,
      PERMISSIONS.MANAGE_CALL_SETTINGS,
    ];
  }
  if (matches(path, "/settings/automation")) {
    return [
      PERMISSIONS.VIEW_OWN_TENANT_SETTINGS,
      PERMISSIONS.MANAGE_AUTOMATION,
    ];
  }
  if (matches(path, "/settings/custom-attribute")) {
    return [
      PERMISSIONS.VIEW_OWN_TENANT_SETTINGS,
      PERMISSIONS.MANAGE_CUSTOM_ATTRIBUTES,
    ];
  }
  if (matches(path, "/settings/webhook")) {
    return [PERMISSIONS.VIEW_OWN_TENANT_SETTINGS, PERMISSIONS.MANAGE_WEBHOOKS];
  }
  if (matches(path, "/settings/canned-response")) {
    return [PERMISSIONS.VIEW_MESSAGING_CONVERSATIONS];
  }

  if (matches(path, "/settings/object-schema")) {
    return [PERMISSIONS.MANAGE_OBJECT_SCHEMAS];
  }

  if (matches(path, "/settings/tenant")) {
    return [
      PERMISSIONS.VIEW_OWN_TENANT_SETTINGS,
      PERMISSIONS.EDIT_OWN_TENANT_SETTINGS,
    ];
  }

  if (
    matches(path, "/settings/agent-bot") ||
    matches(path, "/settings/agentbots")
  ) {
    return [
      PERMISSIONS.VIEW_MESSAGING_AGENT_BOTS,
      PERMISSIONS.CREATE_MESSAGING_AGENT_BOT,
      PERMISSIONS.EDIT_MESSAGING_AGENT_BOT,
    ];
  }

  // Settings cá nhân / theme — auth only
  if (matches(path, "/settings")) {
    return null;
  }

  // ── Logs / VoIP ──────────────────────────────────────────────────────
  if (matches(path, "/call-logs")) {
    return [PERMISSIONS.VIEW_CALL_LOGS];
  }

  return null;
}

/** Route chỉ dành cho platform admin (`is_platform_admin` từ `/user/current`). */
export function requiresPlatformAdminForPath(pathname: string): boolean {
  const path = normalizePath(pathname);
  return matches(path, "/tenants") || matches(path, "/admin");
}

/** Toàn bộ permission key trong hệ thống (dùng audit / tooling). */
export const ALL_PERMISSIONS: Permission[] = Object.values(PERMISSIONS);
