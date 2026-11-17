import apiClient from "@/lib/api-client";

interface ApiBody<T> {
  status: string;
  status_code: number;
  message: string;
  data: T;
}

export interface PlatformTenantStats {
  users: number;
  customers: number;
  tickets: number;
  open_tickets: number;
  calls_30d: number;
}

export interface PlatformTenant {
  id: string;
  name: string;
  description: string | null;
  is_active: number;
  messaging_account_id: number | null;
  chatbot_enabled: boolean;
  default_responder: "bot" | "agent" | null;
  conversation_rating_enabled: boolean;
  stats: PlatformTenantStats;
}

export interface PlatformTotals extends PlatformTenantStats {
  tenants: number;
  active_tenants: number;
}

export interface PlatformSwitch {
  key: string;
  label: string;
  description: string;
  enabled: boolean;
}

export interface PlatformTenantActivity {
  tickets_30d: number;
  customers_30d: number;
  calls_total: number;
  last_ticket_at: string | null;
  last_call_at: string | null;
}

export interface PlatformTenantDetail extends PlatformTenant {
  modules: PlatformSwitch[];
  bot_flags: PlatformSwitch[];
  activity: PlatformTenantActivity;
  graph_id: string | null;
  graph_activated: number | null;
  webcall_configured: boolean;
  messaging_bot_count: number;
  kg_agents: {
    id: string;
    label: string | null;
    key: string;
    inbox_id: number | null;
    is_default: boolean;
    is_active: boolean;
  }[];
  users: {
    id: string;
    username: string;
    fullname: string | null;
    email: string | null;
    role: string | null;
    is_active: number;
  }[];
  messaging: {
    account_id: number | null;
    reachable: boolean;
    webhook_connected: boolean;
    inbox_count: number | null;
  };
  plan: string | null;
  limits: PlatformPlan | null;
  usage: {
    users: number;
    inboxes: number | null;
    ai_tokens_month: number | null;
    zalo_personal_accounts?: number | null;
  };
  plans: Record<string, PlatformPlan>;
}

export interface PlatformPlan {
  label: string;
  max_users: number;
  max_inboxes: number;
  max_ai_tokens_month: number;
  max_documents: number;
  max_storage_mb: number;
  max_zalo_personal_accounts?: number;
}

export interface PlatformTenantSettings {
  plan?: string;
  chatbot_enabled?: boolean;
  default_responder?: "bot" | "agent";
  conversation_rating_enabled?: boolean;
  /** Chỉ gửi hệ thống cần đổi, ví dụ { tickets: false } */
  modules?: Record<string, boolean>;
  bot_handoff?: boolean;
  bot_human_request?: boolean;
  bot_memory?: boolean;
  bot_customer_memory?: boolean;
  bot_auto_lead?: boolean;
  bot_auto_task?: boolean;
}

export interface ActivityLogItem {
  id: string;
  user_name: string | null;
  action: string;
  create_time: string;
}

export const platformService = {
  listLogs: async (params: {
    page: number;
    page_size: number;
    search?: string;
    tenant_id?: string;
  }) => {
    const response = await apiClient.get<ApiBody<{ logs: ActivityLogItem[] }>>(
      "/logs",
      { params },
    );
    return response.data;
  },

  listTenants: async () => {
    const response =
      await apiClient.get<
        ApiBody<{ items: PlatformTenant[]; totals: PlatformTotals }>
      >("/platform/tenants");
    return response.data;
  },

  getTenant: async (tenantId: string) => {
    const response = await apiClient.get<ApiBody<PlatformTenantDetail>>(
      `/platform/tenants/${tenantId}`,
    );
    return response.data;
  },

  updateSettings: async (tenantId: string, data: PlatformTenantSettings) => {
    const response = await apiClient.patch<ApiBody<null>>(
      `/platform/tenants/${tenantId}/settings`,
      data,
    );
    return response.data;
  },

  updateStatus: async (tenantId: string, isActive: boolean) => {
    const response = await apiClient.post<ApiBody<null>>(
      `/platform/tenants/${tenantId}/status`,
      { is_active: isActive },
    );
    return response.data;
  },

  connectWebhook: async (tenantId: string) => {
    const response = await apiClient.post<ApiBody<null>>(
      `/platform/tenants/${tenantId}/webhook`,
    );
    return response.data;
  },

  createTenantAdmin: async (
    tenantId: string,
    data: {
      username: string;
      email: string;
      password: string;
      fullname?: string;
    },
  ) => {
    const response = await apiClient.post<ApiBody<{ username: string }>>(
      `/platform/tenants/${tenantId}/admins`,
      data,
    );
    return response.data;
  },

  exportTenant: async (tenantId: string) => {
    const response = await apiClient.get<Blob>(
      `/platform/tenants/${tenantId}/export`,
      { responseType: "blob" },
    );
    return response.data;
  },

  deleteTenant: async (tenantId: string, confirmName: string) => {
    const response = await apiClient.post<ApiBody<unknown>>(
      `/platform/tenants/${tenantId}/delete`,
      { confirm_name: confirmName },
    );
    return response.data;
  },

  startView: async (tenantId: string) => {
    const response = await apiClient.post<ApiBody<null>>(
      `/platform/tenants/${tenantId}/view`,
    );
    return response.data;
  },
};
