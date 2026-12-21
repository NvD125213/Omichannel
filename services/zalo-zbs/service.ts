import apiClient from "@/lib/api-client";
import { cleanParams } from "@/utils/clean-params";

/** Khớp app/api/v1/endpoints/zalo_zbs.py của backend (docs/zalo_zbs_chien_dich.md) */
export type ZbsChannel = "uid" | "phone";
export type ZbsMessageStatus =
  | "invalid"
  | "draft"
  | "queued"
  | "sending"
  | "sent"
  | "delivered"
  | "failed"
  | "skipped"
  | "expired"
  | "cancelled";
export type ZbsCampaignStatus =
  | "draft"
  | "validating"
  | "ready"
  | "scheduled"
  | "running"
  | "paused"
  | "done"
  | "cancelled"
  | "failed";

export interface ZbsParam {
  name: string;
  type: "STRING" | "NUMBER" | "DATE" | string;
  max_length: number | null;
  min_length: number;
  required: boolean;
  accept_null: boolean;
}

export interface ZbsPrice {
  price: number;
  cost: number;
}

export type ZbsPreviewBlock =
  | { kind: "title" | "paragraph" | "otp"; text: string }
  | { kind: "table"; rows: { title: string; value: string }[] }
  | { kind: "buttons"; items: string[] }
  | { kind: "image" };

export interface ZbsTemplate {
  id: string;
  conf_id: string;
  oa_id: string | null;
  /** authentication: tin xác thực (OTP); lỗi không báo ai */
  category: "authentication" | "normal";
  is_authentication: boolean;
  /** Nội dung hiển thị khi Zalo không trả bố cục; chỗ trống dạng <ten_tham_so> */
  preview_text: string | null;
  /** Bố cục để dựng bản xem trước */
  layout: ZbsPreviewBlock[];
  template_id: string;
  name: string;
  display_name: string | null;
  label: string;
  tag: string | null;
  is_promotion: boolean;
  status: string;
  quality: string | null;
  params: ZbsParam[];
  preview_url: string | null;
  uid_capable: boolean;
  /** false khi Zalo báo mẫu chỉ gửi qua SĐT (price_uid = 0) */
  uid_supported?: boolean;
  staff_enabled: boolean;
  usable: boolean;
  synced_at: string | null;
  prices?: Record<ZbsChannel, ZbsPrice>;
}

export interface ZbsComposeTemplate extends ZbsTemplate {
  channels: Record<ZbsChannel, boolean>;
  prefill: Record<string, string>;
}

export interface ZbsCompose {
  recipient: {
    customer_id: string | null;
    name: string | null;
    phone: string | null;
    conversation_id: number | null;
  };
  templates: ZbsComposeTemplate[];
  /** OA gửi được; đang chat trong kênh một OA thì chỉ có OA đó */
  oas: ZbsOa[];
  chat_oa: string | null;
  wallet: { available: number };
  paused: boolean;
}

export interface ZbsOa {
  conf_id: string;
  oa_id: string | null;
  inbox_id: number | null;
  name: string;
  daily_quota: number | null;
  remaining_quota: number | null;
  quality: string | null;
  paused: boolean;
  paused_reason: string | null;
}

export interface ZbsMessage {
  id: string;
  campaign_id: string | null;
  source: string;
  source_ref: string | null;
  customer_id: string | null;
  conversation_id: number | null;
  template_ref: string;
  template_label: string | null;
  is_authentication: boolean;
  phone: string | null;
  has_uid: boolean;
  planned_channel: ZbsChannel | null;
  channel: ZbsChannel | null;
  template_data: Record<string, string>;
  status: ZbsMessageStatus;
  error_code: string | null;
  error_message: string | null;
  price: number | null;
  held: number;
  charged: boolean;
  sent_by: { id: string; name: string } | null;
  created_at: string;
  sent_at: string | null;
  delivered_at: string | null;
}

export interface ZbsLookup {
  phone: string;
  customer: { id: string; name: string; email: string | null } | null;
  /** Khách đã nhắn với OA: gửi qua chat được, rẻ hơn */
  has_chat: boolean;
  suppressed: boolean;
}

export interface ZbsHistoryItem extends ZbsMessage {
  campaign_name: string | null;
  customer_name: string | null;
}

export interface ZbsSendPayload {
  template_ref: string;
  source: "chat" | "ticket" | "customer" | "manual";
  channel: ZbsChannel;
  customer_id?: string | null;
  ticket_id?: string | null;
  conversation_id?: number | null;
  phone?: string | null;
  template_data: Record<string, string>;
}

export interface ZbsCampaignCounts {
  by_status: Partial<Record<ZbsMessageStatus, number>>;
  by_channel: Record<ZbsChannel, number>;
  planned: Record<ZbsChannel, number>;
  held: number;
  charged: number;
}

export interface ZbsCampaign {
  id: string;
  name: string;
  conf_id: string;
  template_ref: string;
  template_label: string | null;
  is_promotion: boolean;
  is_authentication: boolean;
  source: "file" | "selection";
  prefer_uid: boolean;
  fallback_phone: boolean;
  status: ZbsCampaignStatus;
  status_reason: string | null;
  file_name: string | null;
  rows_total: number;
  rows_valid: number;
  rows_invalid: number;
  window_start: string;
  window_end: string;
  scheduled_at: string | null;
  estimated_amount: number;
  saved_amount: number;
  pilot: boolean;
  pilot_passed: boolean | null;
  consent_at: string | null;
  started_at: string | null;
  finished_at: string | null;
  created_at: string;
  counts: ZbsCampaignCounts;
  template?: ZbsTemplate;
  sample_errors?: { row: number; error: string }[];
  /** Dữ liệu dòng hợp lệ đầu tiên, để xem trước tin khách nhận */
  sample_data?: Record<string, string> | null;
  failure_reasons?: {
    code: string | null;
    message: string | null;
    count: number;
  }[];
}

export interface ZbsPagination {
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface ZbsWallet {
  balance: number;
  held: number;
  credit_limit: number;
  available: number;
  low_alert: number;
  spent_this_month: number;
  paused: boolean;
  paused_reason: string | null;
  daily_cap: number | null;
}

export interface ZbsWalletEntry {
  id: string;
  kind: "topup" | "charge" | "refund" | "adjust";
  kind_label: string;
  amount: number;
  balance_after: number;
  campaign_id: string | null;
  message_id: string | null;
  reference: string | null;
  note: string | null;
  created_at: string;
}

export interface ZbsBillingConfig {
  markup_percent: number | null;
  min_price: number | null;
  uid_cost_percent: number | null;
  default_cost: number | null;
  daily_cap: number | null;
  zcc_request_cost: number | null;
  sending_paused: boolean | null;
  paused_reason: string | null;
}

export interface ZbsPlatformTenant {
  tenant_id: string;
  name: string;
  module_enabled: boolean;
  oa_count: number;
  wallet: Omit<
    ZbsWallet,
    "spent_this_month" | "paused" | "paused_reason" | "daily_cap"
  > | null;
  config: ZbsBillingConfig;
  month: { revenue: number; cost: number; messages: number };
}

interface ApiBody<T> {
  status: string;
  status_code: number;
  message: string;
  data: T;
}

export class ZbsError extends Error {
  constructor(
    message: string,
    readonly statusCode: number,
    readonly data?: unknown,
  ) {
    super(message);
  }
}

/** Backend trả lỗi nghiệp vụ dạng JSON với HTTP 200, nên phải xem `status_code` trong nội dung. */
function unwrap<T>(body: ApiBody<T>): T {
  if (body.status_code >= 400)
    throw new ZbsError(body.message, body.status_code, body.data);
  return body.data;
}

async function blob(path: string) {
  const res = await apiClient.get<Blob>(path, { responseType: "blob" });
  if (res.data.type.includes("application/json")) {
    const body = JSON.parse(await res.data.text()) as ApiBody<unknown>;
    throw new ZbsError(body.message, body.status_code);
  }
  return res.data;
}

const BASE = "/zalo-zbs";
const get = async <T>(path: string, params?: object) =>
  unwrap(
    (
      await apiClient.get<ApiBody<T>>(`${BASE}${path}`, {
        params: params
          ? cleanParams(params as Record<string, unknown>)
          : undefined,
      })
    ).data,
  );
const post = async <T>(path: string, body?: unknown) =>
  unwrap((await apiClient.post<ApiBody<T>>(`${BASE}${path}`, body ?? {})).data);
const patch = async <T>(path: string, body: unknown) =>
  unwrap((await apiClient.patch<ApiBody<T>>(`${BASE}${path}`, body)).data);

export interface ZccConfig {
  conf_id: string;
  oa_id: string | null;
  name: string;
  enabled: boolean;
  prefix: string | null;
  number_format: "local" | "intl";
  call_type: "audio" | "video" | "audio_and_video";
  reason_code: number | null;
  /** Ví dụ chuỗi quay cho số 0912345678 */
  sample_dial: string | null;
}

export type ZccStatus =
  | "queued"
  | "sending"
  | "requested"
  | "accepted"
  | "rejected"
  | "expired"
  | "failed"
  | "cancelled"
  | "call_expired";

export interface ZccConsent {
  id: string;
  conf_id: string;
  phone: string;
  customer_id: string | null;
  customer_name: string | null;
  source: string;
  status: ZccStatus;
  error_code: string | null;
  error_message: string | null;
  requested_at: string | null;
  responded_at: string | null;
  reply_expires_at: string | null;
  call_expires_at: string | null;
  price: number | null;
  sent_by: { id: string; name: string } | null;
  called_at: string | null;
  created_at: string;
  can_call: boolean;
  /** Chuỗi softphone quay: prefix + số */
  dial: string | null;
}

/** Một OA gọi được ngay cho một số (khách đã đồng ý, còn hạn) */
export interface ZccCallOption {
  conf_id: string;
  name: string;
  dial: string;
  consent_id: string;
  call_expires_at: string;
  days_left: number;
}

/** `0912 345 678`, `+84912345678` thành `84912345678`; không phải số di động VN thì null */
export function normalizeVnPhone(raw: string | null | undefined) {
  if (!raw) return null;
  let digits = raw.replace(/\D/g, "");
  if (digits.startsWith("0") && digits.length === 10)
    digits = `84${digits.slice(1)}`;
  else if (digits.length === 9 && "35789".includes(digits[0]))
    digits = `84${digits}`;
  return /^84(3|5|7|8|9)\d{8}$/.test(digits) ? digits : null;
}

export interface ZccCallInfo {
  phone: string;
  oas: (ZccConfig & { dial: string; consent: ZccConsent | null })[];
  request_price: ZbsPrice;
}

/** Kết quả hỏi Zalo trực tiếp: khách đã cấp quyền gọi cho OA chưa (không tốn phí) */
export interface ZccConsentStatus {
  phone: string;
  granted: boolean;
  oas: (ZccConfig & {
    granted: boolean;
    result: "granted" | "none" | "unknown";
    call_expires_at: string | null;
    zalo_error: number | string | null;
    zalo_message: string | null;
    consent: ZccConsent | null;
  })[];
}

export const zbsService = {
  oas: () => get<ZbsOa[]>("/oas"),
  templates: (params: { conf_id?: string; all?: boolean } = {}) =>
    get<ZbsTemplate[]>("/templates", params),
  syncTemplates: (confId: string) =>
    post<{ synced: number }>("/templates/sync", { conf_id: confId }),
  updateTemplate: (
    id: string,
    payload: Partial<
      Pick<
        ZbsTemplate,
        | "display_name"
        | "staff_enabled"
        | "uid_capable"
        | "preview_text"
        | "category"
      >
    >,
  ) => patch<ZbsTemplate>(`/templates/${id}`, payload),
  sampleFile: (id: string) => blob(`${BASE}/templates/${id}/sample-file`),
  pauseOa: (confId: string, paused: boolean, reason?: string) =>
    post<ZbsOa>(`/oas/${confId}/pause`, { paused, reason }),

  compose: (params: {
    customer_id?: string;
    ticket_id?: string;
    conversation_id?: number;
  }) => get<ZbsCompose>("/compose", params),
  send: (payload: ZbsSendPayload) => post<ZbsMessage>("/messages", payload),
  composeManual: () => get<ZbsCompose>("/compose/manual"),
  lookup: (phone: string, confId?: string) =>
    get<ZbsLookup>("/lookup", { phone, conf_id: confId }),
  history: (params: {
    source?: string;
    status?: string;
    mine?: boolean;
    search?: string;
    page?: number;
    page_size?: number;
  }) =>
    get<{ items: ZbsHistoryItem[]; pagination: ZbsPagination }>(
      "/history",
      params,
    ),
  messages: (params: {
    customer_id?: string;
    ticket_id?: string;
    conversation_id?: number;
    page?: number;
    page_size?: number;
  }) =>
    get<{ items: ZbsMessage[]; pagination: ZbsPagination }>(
      "/messages",
      params,
    ),

  campaigns: (params: { status?: string; page?: number; page_size?: number }) =>
    get<{ items: ZbsCampaign[]; pagination: ZbsPagination }>(
      "/campaigns",
      params,
    ),
  campaign: (id: string) => get<ZbsCampaign>(`/campaigns/${id}`),
  createCampaign: (payload: {
    name: string;
    template_ref: string;
    prefer_uid: boolean;
    fallback_phone: boolean;
    window_start: string;
    window_end: string;
  }) => post<ZbsCampaign>("/campaigns", payload),
  updateCampaign: (
    id: string,
    payload: Partial<
      Pick<
        ZbsCampaign,
        "name" | "prefer_uid" | "fallback_phone" | "window_start" | "window_end"
      >
    >,
  ) => patch<ZbsCampaign>(`/campaigns/${id}`, payload),
  deleteCampaign: async (id: string) =>
    unwrap(
      (
        await apiClient.delete<ApiBody<{ id: string }>>(
          `${BASE}/campaigns/${id}`,
        )
      ).data,
    ),
  uploadFile: async (id: string, file: File) => {
    const form = new FormData();
    form.append("file", file);
    return unwrap(
      (
        await apiClient.post<ApiBody<ZbsCampaign>>(
          `${BASE}/campaigns/${id}/file`,
          form,
          {
            headers: { "Content-Type": "multipart/form-data" },
          },
        )
      ).data,
    );
  },
  errorsFile: (id: string) => blob(`${BASE}/campaigns/${id}/errors-file`),
  reportFile: (id: string) => blob(`${BASE}/campaigns/${id}/report-file`),
  testSend: (id: string, phone: string) =>
    post<{ phone: string }>(`/campaigns/${id}/test`, { phone }),
  start: (
    id: string,
    payload: { scheduled_at?: string | null; consent: boolean },
  ) => post<ZbsCampaign>(`/campaigns/${id}/start`, payload),
  pause: (id: string) => post<ZbsCampaign>(`/campaigns/${id}/pause`),
  resume: (id: string) => post<ZbsCampaign>(`/campaigns/${id}/resume`),
  cancel: (id: string) => post<ZbsCampaign>(`/campaigns/${id}/cancel`),

  zccConfigs: () =>
    get<{ oas: ZccConfig[]; request_price: ZbsPrice }>("/zcc/config"),
  updateZccConfig: async (
    confId: string,
    payload: Partial<
      Pick<
        ZccConfig,
        "enabled" | "prefix" | "number_format" | "call_type" | "reason_code"
      >
    >,
  ) =>
    unwrap(
      (
        await apiClient.put<ApiBody<ZccConfig>>(
          `${BASE}/zcc/config/${confId}`,
          payload,
        )
      ).data,
    ),
  requestConsents: (payload: {
    conf_id: string;
    phones: string[];
    source?: "manual" | "customer" | "chat" | "ticket" | "bulk";
    source_ref?: string;
    customer_id?: string;
  }) =>
    post<{
      queued: number;
      skipped: { phone: string; reason: string }[];
      invalid: string[];
      amount: number;
      items: ZccConsent[];
    }>("/zcc/consents", payload),
  consents: (params: {
    status?: string;
    search?: string;
    customer_id?: string;
    mine?: boolean;
    page?: number;
    page_size?: number;
  }) =>
    get<{
      items: ZccConsent[];
      counts: {
        waiting: number;
        accepted: number;
        rejected: number;
        expired: number;
        failed: number;
      };
      pagination: ZbsPagination;
    }>("/zcc/consents", params),
  callInfo: (phone: string) => get<ZccCallInfo>("/zcc/call", { phone }),
  consentStatus: (phone: string, confId?: string) =>
    get<ZccConsentStatus>(
      "/zcc/consent-status",
      confId ? { phone, conf_id: confId } : { phone },
    ),
  markCalled: (id: string) =>
    post<{ id: string }>(`/zcc/consents/${id}/called`),
  callable: (phones: string[]) =>
    get<{ items: Record<string, ZccCallOption[]> }>("/zcc/callable", {
      phones: phones.join(","),
    }),

  wallet: () => get<ZbsWallet>("/wallet"),
  walletEntries: (params: {
    kind?: string;
    page?: number;
    page_size?: number;
  }) =>
    get<{ items: ZbsWalletEntry[]; pagination: ZbsPagination }>(
      "/wallet/entries",
      params,
    ),
};

const PLATFORM = "/platform/zalo";

export const zbsPlatformService = {
  overview: async () =>
    unwrap(
      (
        await apiClient.get<
          ApiBody<{ default: ZbsBillingConfig; tenants: ZbsPlatformTenant[] }>
        >(PLATFORM)
      ).data,
    ),
  updateDefault: async (payload: Partial<ZbsBillingConfig>) =>
    unwrap(
      (
        await apiClient.put<ApiBody<ZbsBillingConfig>>(
          `${PLATFORM}/config`,
          payload,
        )
      ).data,
    ),
  updateTenantConfig: async (
    tenantId: string,
    payload: Partial<ZbsBillingConfig>,
  ) =>
    unwrap(
      (
        await apiClient.put<ApiBody<ZbsBillingConfig>>(
          `${PLATFORM}/tenants/${tenantId}/config`,
          payload,
        )
      ).data,
    ),
  updateWallet: async (
    tenantId: string,
    payload: { credit_limit?: number; low_alert?: number },
  ) =>
    unwrap(
      (
        await apiClient.put<ApiBody<unknown>>(
          `${PLATFORM}/tenants/${tenantId}/wallet`,
          payload,
        )
      ).data,
    ),
  addEntry: async (
    tenantId: string,
    payload: {
      kind: "topup" | "adjust" | "refund";
      amount: number;
      reference?: string;
      note?: string;
    },
  ) =>
    unwrap(
      (
        await apiClient.post<ApiBody<unknown>>(
          `${PLATFORM}/tenants/${tenantId}/entries`,
          payload,
        )
      ).data,
    ),
  entries: async (tenantId: string, page = 1) =>
    unwrap(
      (
        await apiClient.get<
          ApiBody<{ items: ZbsWalletEntry[]; pagination: ZbsPagination }>
        >(`${PLATFORM}/tenants/${tenantId}/entries`, { params: { page } })
      ).data,
    ),
};

export const formatVnd = (value: number | null | undefined) =>
  `${Math.round(value ?? 0).toLocaleString("vi-VN")}đ`;

export function saveBlob(data: Blob, filename: string) {
  const url = URL.createObjectURL(data);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
