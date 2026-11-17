/**
 * Permission Constants
 * Đồng bộ với danh sách `permission_names` trong `app/seeds/rbac.py` của backend
 */

export const PERMISSIONS = {
  VIEW_CALL_LOGS: "view_call_logs",
  VIEW_CALL_LOG_EVENTS: "view_call_log_events",
  CREATE_CALL_LOG: "create_call_log",
  EDIT_CALL_LOG: "edit_call_log",

  // Customers
  VIEW_CUSTOMERS: "view_customers",
  CREATE_CUSTOMER: "create_customer",
  EDIT_CUSTOMER: "edit_customer",
  DELETE_CUSTOMER: "delete_customer",

  // Customer provided info
  VIEW_CUSTOMER_PROVIDED_INFO: "view_customer_provided_info",
  CREATE_CUSTOMER_PROVIDED_INFO: "create_customer_provided_info",
  EDIT_CUSTOMER_PROVIDED_INFO: "edit_customer_provided_info",
  DELETE_CUSTOMER_PROVIDED_INFO: "delete_customer_provided_info",

  // Users
  VIEW_USERS: "view_users",
  CREATE_USERS: "create_users",
  EDIT_USERS: "edit_users",
  DELETE_USERS: "delete_users",
  CURRENT_USER: "current_user",

  // Roles
  VIEW_ROLES: "view_roles",
  CREATE_ROLES: "create_roles",
  EDIT_ROLES: "edit_roles",
  DELETE_ROLES: "delete_roles",
  ASSIGN_PERMISSIONS_TO_ROLE: "assign_permissions_to_role",
  DELETE_PERMISSION_FROM_ROLE: "delete_permission_from_role",

  // Permissions
  VIEW_PERMISSIONS: "view_permissions",
  CREATE_PERMISSIONS: "create_permissions",
  EDIT_PERMISSIONS: "edit_permissions",
  DELETE_PERMISSIONS: "delete_permissions",

  // Tickets
  VIEW_TICKETS: "view_tickets",
  CREATE_TICKET: "create_ticket",
  EDIT_TICKET: "edit_ticket",
  DELETE_TICKET: "delete_ticket",
  ASSIGN_TICKET: "assign_ticket",

  // Ticket Events
  VIEW_TICKET_EVENTS: "view_ticket_events",
  CREATE_TICKET_EVENT: "create_ticket_event",
  EDIT_TICKET_EVENT: "edit_ticket_event",
  DELETE_TICKET_EVENT: "delete_ticket_event",

  // Ticket Templates
  VIEW_TICKET_TEMPLATES: "view_ticket_templates",
  CREATE_TICKET_TEMPLATE: "create_ticket_template",
  EDIT_TICKET_TEMPLATE: "edit_ticket_template",
  DELETE_TICKET_TEMPLATE: "delete_ticket_template",

  // Ticket Contexts
  VIEW_TICKET_CONTEXTS: "view_ticket_contexts",
  CREATE_TICKET_CONTEXT: "create_ticket_context",
  EDIT_TICKET_CONTEXT: "edit_ticket_context",
  DELETE_TICKET_CONTEXT: "delete_ticket_context",

  // Ticket Extensions
  VIEW_TICKET_EXTENSIONS: "view_ticket_extensions",
  CREATE_TICKET_EXTENSION: "create_ticket_extension",
  EDIT_TICKET_EXTENSION: "edit_ticket_extension",
  DELETE_TICKET_EXTENSION: "delete_ticket_extension",

  // Ticket Flows
  VIEW_TICKET_FLOWS: "view_ticket_flows",
  CREATE_TICKET_FLOW: "create_ticket_flow",
  EDIT_TICKET_FLOW: "edit_ticket_flow",
  DELETE_TICKET_FLOW: "delete_ticket_flow",

  // Ticket Flow Instances
  VIEW_TICKET_FLOW_INSTANCES: "view_ticket_flow_instances",
  CREATE_TICKET_FLOW_INSTANCE: "create_ticket_flow_instance",
  EDIT_TICKET_FLOW_INSTANCE: "edit_ticket_flow_instance",
  DELETE_TICKET_FLOW_INSTANCE: "delete_ticket_flow_instance",

  // Ticket Flow Steps
  VIEW_TICKET_FLOW_STEPS: "view_ticket_flow_steps",
  CREATE_TICKET_FLOW_STEP: "create_ticket_flow_step",
  EDIT_TICKET_FLOW_STEP: "edit_ticket_flow_step",
  DELETE_TICKET_FLOW_STEP: "delete_ticket_flow_step",

  // Departments
  VIEW_DEPARTMENTS: "view_departments",
  CREATE_DEPARTMENT: "create_department",
  EDIT_DEPARTMENT: "edit_department",
  DELETE_DEPARTMENT: "delete_department",

  // Groups
  VIEW_GROUPS: "view_groups",
  CREATE_GROUP: "create_group",
  EDIT_GROUP: "edit_group",
  DELETE_GROUP: "delete_group",
  ASSIGN_USER_TO_GROUP: "assign_user_to_group",

  // Levels
  VIEW_LEVELS: "view_levels",
  CREATE_LEVEL: "create_level",
  EDIT_LEVEL: "edit_level",
  DELETE_LEVEL: "delete_level",

  // Tags
  VIEW_TAGS: "view_tags",
  CREATE_TAG: "create_tag",
  EDIT_TAG: "edit_tag",
  DELETE_TAG: "delete_tag",

  // Tenants
  VIEW_TENANTS: "view_tenants",
  CREATE_TENANT: "create_tenant",
  EDIT_TENANT: "edit_tenant",
  DELETE_TENANT: "delete_tenant",
  VIEW_OWN_TENANT_SETTINGS: "view_own_tenant_settings",
  EDIT_OWN_TENANT_SETTINGS: "edit_own_tenant_settings",
  MANAGE_KG_RESOURCES: "manage_kg_resources",
  SEND_BROADCAST: "send_broadcast",
  MANAGE_CUSTOMER_CARE: "manage_customer_care",
  // ZBS và ZCC
  VIEW_ZALO_CAMPAIGNS: "view_zalo_campaigns",
  MANAGE_ZALO_CAMPAIGNS: "manage_zalo_campaigns",
  RUN_ZALO_CAMPAIGNS: "run_zalo_campaigns",
  SEND_ZALO_TEMPLATE: "send_zalo_template",
  VIEW_ZALO_WALLET: "view_zalo_wallet",
  MANAGE_ZALO_TEMPLATES: "manage_zalo_templates",
  // ZCC: gửi yêu cầu cấp quyền gọi và gọi ra qua Zalo OA; cấu hình prefix gọi ra
  SEND_ZALO_CALL_REQUEST: "send_zalo_call_request",
  MANAGE_ZALO_CALL: "manage_zalo_call",
  // Kênh Zalo cá nhân: nối, quét lại QR, gỡ tài khoản
  MANAGE_ZALO_PERSONAL_CHANNEL: "manage_zalo_personal_channel",
  MANAGE_ZALO_GROUP_MEMBERS: "manage_zalo_group_members",
  ADMIN_ZALO_GROUP: "admin_zalo_group",
  USE_ZALO_PRIVATE: "use_zalo_private",

  // Công việc và chăm sóc khách hàng
  VIEW_TASKS: "view_tasks",
  MANAGE_TASKS: "manage_tasks",
  VIEW_CUSTOMER_CARE: "view_customer_care",

  // Chia chat, ca trực, SLA
  MANAGE_CHAT_DISTRIBUTION: "manage_chat_distribution",
  MANAGE_CHAT_SHIFTS: "manage_chat_shifts",
  MANAGE_TICKET_SLAS: "manage_ticket_slas",

  // Từng mục Thiết lập
  MANAGE_CANNED_RESPONSES: "manage_canned_responses",
  MANAGE_AUTOMATION: "manage_automation",
  MANAGE_CUSTOM_ATTRIBUTES: "manage_custom_attributes",
  MANAGE_WEBHOOKS: "manage_webhooks",
  MANAGE_CALL_SETTINGS: "manage_call_settings",
  MANAGE_TICKET_DISTRIBUTION: "manage_ticket_distribution",
  MANAGE_OBJECT_SCHEMAS: "manage_object_schemas",

  // Báo cáo theo loại (VIEW_MESSAGING_REPORTS còn lại cho báo cáo hội thoại, hiệu suất, chia chat, AI)
  VIEW_EXECUTIVE_REPORTS: "view_executive_reports",
  VIEW_TICKET_REPORTS: "view_ticket_reports",
  VIEW_CALL_REPORTS: "view_call_reports",
  VIEW_CUSTOMER_REPORTS: "view_customer_reports",
  VIEW_AGENT_REPORTS: "view_agent_reports",
  VIEW_CSAT_REPORTS: "view_csat_reports",
  VIEW_BROADCASTS: "view_broadcasts",
  // Che số điện thoại, email, địa chỉ khi gửi nội dung chat cho AI
  MANAGE_AI_PRIVACY: "manage_ai_privacy",

  // Logs
  VIEW_LOGS: "view_logs",

  // Messaging — accounts
  VIEW_MESSAGING_ACCOUNTS: "view_messaging_accounts",
  CREATE_MESSAGING_ACCOUNT: "create_messaging_account",
  EDIT_MESSAGING_ACCOUNT: "edit_messaging_account",
  DELETE_MESSAGING_ACCOUNT: "delete_messaging_account",
  SYNC_MESSAGING_INTEGRATION: "sync_messaging_integration",

  // Messaging — conversations
  VIEW_MESSAGING_CONVERSATIONS: "view_messaging_conversations",
  CREATE_MESSAGING_CONVERSATION: "create_messaging_conversation",
  EDIT_MESSAGING_CONVERSATION: "edit_messaging_conversation",
  DELETE_MESSAGING_CONVERSATION: "delete_messaging_conversation",
  ASSIGN_MESSAGING_CONVERSATION: "assign_messaging_conversation",
  REASSIGN_MESSAGING_CONVERSATION: "reassign_messaging_conversation",
  VIEW_MESSAGING_REPORTS: "view_messaging_reports",
  BULK_MESSAGING_ACTIONS: "bulk_messaging_actions",

  // Messaging — messages
  SEND_MESSAGING_MESSAGE: "send_messaging_message",
  DELETE_MESSAGING_MESSAGE: "delete_messaging_message",

  // Messaging — inboxes
  VIEW_MESSAGING_INBOXES: "view_messaging_inboxes",
  CREATE_MESSAGING_INBOX: "create_messaging_inbox",
  EDIT_MESSAGING_INBOX: "edit_messaging_inbox",
  MANAGE_MESSAGING_INBOX_MEMBERS: "manage_messaging_inbox_members",

  // Messaging — labels
  VIEW_MESSAGING_LABELS: "view_messaging_labels",
  CREATE_MESSAGING_LABEL: "create_messaging_label",
  DELETE_MESSAGING_LABEL: "delete_messaging_label",

  // Messaging — custom filters
  VIEW_MESSAGING_CUSTOM_FILTERS: "view_messaging_custom_filters",
  CREATE_MESSAGING_CUSTOM_FILTER: "create_messaging_custom_filter",
  EDIT_MESSAGING_CUSTOM_FILTER: "edit_messaging_custom_filter",
  DELETE_MESSAGING_CUSTOM_FILTER: "delete_messaging_custom_filter",

  // Messaging — agents
  VIEW_MESSAGING_AGENTS: "view_messaging_agents",
  CREATE_MESSAGING_AGENT: "create_messaging_agent",
  EDIT_MESSAGING_AGENT: "edit_messaging_agent",
  DELETE_MESSAGING_AGENT: "delete_messaging_agent",

  // Messaging — teams
  VIEW_MESSAGING_TEAMS: "view_messaging_teams",
  CREATE_MESSAGING_TEAM: "create_messaging_team",
  EDIT_MESSAGING_TEAM: "edit_messaging_team",
  DELETE_MESSAGING_TEAM: "delete_messaging_team",
  MANAGE_MESSAGING_TEAM_MEMBERS: "manage_messaging_team_members",

  // Messaging — agent bots
  VIEW_MESSAGING_AGENT_BOTS: "view_messaging_agent_bots",
  CREATE_MESSAGING_AGENT_BOT: "create_messaging_agent_bot",
  EDIT_MESSAGING_AGENT_BOT: "edit_messaging_agent_bot",
  DELETE_MESSAGING_AGENT_BOT: "delete_messaging_agent_bot",

  // Messaging — users
  VIEW_MESSAGING_USERS: "view_messaging_users",
  CREATE_MESSAGING_USER: "create_messaging_user",
  EDIT_MESSAGING_USER: "edit_messaging_user",
  DELETE_MESSAGING_USER: "delete_messaging_user",
} as const;

/**
 * Type helper for Permission values
 */
export type Permission = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

/**
 * Helper to check if a permission is a valid one
 */
export const isValidPermission = (
  permission: string,
): permission is Permission => {
  return Object.values(PERMISSIONS).includes(permission as Permission);
};
