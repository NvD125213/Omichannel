import apiClient from "@/lib/api-client";

export type ZaloOaStatus = "connected" | "need_auth";

export interface ZaloOaConnection {
  id: string;
  name: string | null;
  app_id: string;
  oa_id: number | null;
  inbox_id: number | null;
  status: ZaloOaStatus;
  token_expires_at: string | null;
  created_at: string | null;
  /** Chỉ có ngay sau khi tạo */
  authorization_url?: string | null;
}

export interface ZaloOaSetupInfo {
  oauth_callback_url: string;
  zalo_webhook_url: string;
  messaging_webhook_url: string;
}

interface ApiBody<T> {
  status: string;
  status_code: number;
  message: string;
  data: T;
}

const base = (tenantId: string) => `/messaging/tenants/${tenantId}/zalo-oa`;

export const getZaloOaSetup = async (tenantId: string) =>
  (await apiClient.get<ApiBody<ZaloOaSetupInfo>>(`${base(tenantId)}/setup`))
    .data;

export const listZaloOa = async (tenantId: string) =>
  (
    await apiClient.get<ApiBody<{ items: ZaloOaConnection[]; total: number }>>(
      base(tenantId),
    )
  ).data;

export const createZaloOa = async (
  tenantId: string,
  payload: { name: string; app_id: string; secret_key: string },
) =>
  (await apiClient.post<ApiBody<ZaloOaConnection>>(base(tenantId), payload))
    .data;

export const authorizeZaloOa = async (tenantId: string, id: string) =>
  (
    await apiClient.post<
      ApiBody<{ reconnected: boolean; authorization_url: string | null }>
    >(`${base(tenantId)}/${id}/authorize`)
  ).data;

export const deleteZaloOa = async (
  tenantId: string,
  id: string,
  deleteInbox: boolean,
) =>
  (
    await apiClient.delete<ApiBody<unknown>>(`${base(tenantId)}/${id}`, {
      params: { delete_inbox: deleteInbox },
    })
  ).data;

// --- Xin thông tin khách trên hội thoại Zalo OA ---------------------------------------------

export interface ZaloInboxCapabilities {
  zalo_oa: boolean;
  authorized: boolean;
}

export type ZaloSharedInfo = Partial<
  Record<"name" | "phone" | "address" | "ward" | "district" | "city", string>
>;

export interface ZaloCustomerBrief {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
}

export type ZaloCustomerPlanStatus =
  | "linked"
  | "match"
  | "new"
  | "conflict"
  | "ambiguous"
  | "hidden"
  | "no_phone";

export interface ZaloMergeSuggestion {
  target: ZaloCustomerBrief;
  source: ZaloCustomerBrief;
}

/** Khách hàng sẽ nhận thông tin Zalo; null khi người xem không có quyền xem khách hàng. */
export interface ZaloCustomerPlan {
  status: ZaloCustomerPlanStatus;
  status_text: string;
  linked: ZaloCustomerBrief | null;
  matches: ZaloCustomerBrief[];
  merge_suggestion: ZaloMergeSuggestion | null;
}

export interface ZaloSaveCustomerResult {
  customer: ZaloCustomerBrief;
  created: boolean;
  filled: string[];
  merge_suggestion: ZaloMergeSuggestion | null;
}

export interface ZaloConversationInfo {
  shared_info: ZaloSharedInfo;
  customer: ZaloCustomerPlan | null;
  defaults: { title: string; subtitle: string };
  limits: { title: number; subtitle: number };
}

export const getZaloInboxCapabilities = async (
  tenantId: string,
  inboxId: number,
) =>
  (
    await apiClient.get<ApiBody<ZaloInboxCapabilities>>(
      `${base(tenantId)}/inboxes/${inboxId}/capabilities`,
    )
  ).data;

export const getZaloConversationInfo = async (
  tenantId: string,
  conversationId: number,
) =>
  (
    await apiClient.get<ApiBody<ZaloConversationInfo>>(
      `/messaging/tenants/${tenantId}/conversations/${conversationId}/zalo-info`,
    )
  ).data;

export const requestZaloUserInfo = async (
  tenantId: string,
  conversationId: number,
  body: { title: string; subtitle: string },
) =>
  (
    await apiClient.post<ApiBody<{ zalo_message_id?: string | null }>>(
      `/messaging/tenants/${tenantId}/conversations/${conversationId}/zalo-info/request`,
      body,
    )
  ).data;

export const saveZaloInfoToCustomer = async (
  tenantId: string,
  conversationId: number,
  customerId?: string,
) =>
  (
    await apiClient.post<ApiBody<ZaloSaveCustomerResult>>(
      `/messaging/tenants/${tenantId}/conversations/${conversationId}/zalo-info/save-customer`,
      customerId ? { customer_id: customerId } : {},
    )
  ).data;

// --- Tình trạng kênh -----------------------------------------------------------------------

export interface ZaloChannelProblem {
  code: string;
  level: "error" | "warning";
  text: string;
}

export interface ZaloChannelHealth {
  inbox_id: number | null;
  name: string | null;
  status: "ok" | "warning" | "error";
  checked_at: string | null;
  problem_since: string | null;
  healed: { action: string; ok: boolean; at: string; count?: number }[];
  oa_name: string | null;
  token_expires_at: string | null;
  events?: {
    last_at: string | null;
    last_customer_message_at: string | null;
    last_oa_send_at: string | null;
    count_24h: number;
  };
  queue?: {
    pending: number;
    failed_24h: number;
    oldest_pending_at: string | null;
  };
  reconcile?: {
    last_run_at: string | null;
    backfilled_in_7d: number;
    backfilled_out_7d: number;
  };
  problems: ZaloChannelProblem[];
}

export const getZaloOaHealth = async (tenantId: string) =>
  (
    await apiClient.get<ApiBody<{ items: ZaloChannelHealth[] }>>(
      `${base(tenantId)}/health`,
    )
  ).data;

export const checkZaloOaHealth = async (tenantId: string, confId: string) =>
  (
    await apiClient.post<ApiBody<{ items: ZaloChannelHealth[] }>>(
      `${base(tenantId)}/${confId}/health-check`,
    )
  ).data;
