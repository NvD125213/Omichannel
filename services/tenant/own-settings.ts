import apiClient from "@/lib/api-client";

export type TenantDefaultResponder = "bot" | "agent";

/** Cài đặt vận hành tenant hiện tại (CSAT, chatbot) — GET/PATCH /tenants/me/settings */
export interface OwnTenantSettings {
  conversation_rating_enabled?: boolean | null;
  chatbot_enabled?: boolean | null;
  default_responder?: TenantDefaultResponder | null;
  bot_handoff?: boolean | null;
  bot_human_request?: boolean | null;
  bot_memory?: boolean | null;
  bot_customer_memory?: boolean | null;
  bot_auto_lead?: boolean | null;
  bot_auto_task?: boolean | null;
  /** Giờ làm việc để tính hạn công việc; days: 0 = thứ Hai ... 6 = Chủ nhật */
  work_hours?: { start: string; end: string; days: number[] } | null;
  /** Hệ thống tenant được dùng (chỉ Super Admin đổi) */
  modules?: Record<string, boolean> | null;
  /** Cấu hình bot messaging (nếu BE trả về) */
  messaging_bots?: Record<string, unknown> | unknown[] | null;
}

export interface OwnTenantSettingsResponse {
  status: string | number;
  status_code?: number;
  message: string;
  data: OwnTenantSettings;
}

/** PATCH: field không gửi thì giữ nguyên. */
export interface UpdateOwnTenantSettingsRequest {
  conversation_rating_enabled?: boolean | null;
  chatbot_enabled?: boolean | null;
  default_responder?: TenantDefaultResponder | null;
  bot_handoff?: boolean | null;
  bot_human_request?: boolean | null;
  bot_memory?: boolean | null;
  bot_customer_memory?: boolean | null;
  bot_auto_lead?: boolean | null;
  bot_auto_task?: boolean | null;
  /** Giờ làm việc để tính hạn công việc; days: 0 = thứ Hai ... 6 = Chủ nhật */
  work_hours?: { start: string; end: string; days: number[] } | null;
  messaging_bots?: Record<string, unknown> | unknown[] | null;
}

/** GET /api/v1/tenants/me/settings — admin-partner */
export async function getOwnTenantSettingsApi() {
  const response = await apiClient.get<OwnTenantSettingsResponse>(
    "/tenants/me/settings",
  );
  return response.data;
}

/** PATCH /api/v1/tenants/me/settings */
export async function updateOwnTenantSettingsApi(
  data: UpdateOwnTenantSettingsRequest,
) {
  const response = await apiClient.patch<OwnTenantSettingsResponse>(
    "/tenants/me/settings",
    data,
  );
  return response.data;
}
