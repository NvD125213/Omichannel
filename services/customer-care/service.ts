import apiClient from "@/lib/api-client";
import { cleanParams } from "@/utils/clean-params";

/** Khớp app/services/v1/handle_customer_care.py của backend */
export type CustomerMode = "b2c" | "b2b";
export type CustomerKind = "contact" | "company";
export type CareState = "none" | "overdue" | "soon" | "scheduled";
export type HealthLevel = "ok" | "attention" | "risk";

export interface HealthReason {
  rule_id: string | null;
  signal: string;
  level: HealthLevel;
  value: number;
  /** Lý do đọc được, ví dụ "Chưa trao đổi 45 ngày" */
  text: string;
}

export interface HealthRule {
  id?: string;
  signal: string;
  threshold: number;
  level: "attention" | "risk";
  /** Rỗng là áp cho mọi khách; có tag thì chỉ áp cho khách mang tag đó */
  tag_id: string | null;
  tag_name?: string | null;
  active: boolean;
}

export interface HealthSignal {
  key: string;
  label: string;
  unit: string;
  /** Ngưỡng là "trong vòng N ngày gần đây" thay vì "từ N trở lên" */
  recent: boolean;
  b2b_only: boolean;
}

export interface HealthRulesResult {
  rules: HealthRule[];
  /** false là đang dùng bộ mặc định */
  customized: boolean;
  signals: HealthSignal[];
}

export interface HealthPreview {
  counts: Record<HealthLevel, number>;
  total: number;
  /** Chỉ xem thử trên 1000 khách đầu tiên */
  sampled: boolean;
  to_worse: number;
  to_better: number;
  examples: { id: string; name: string; reasons: string[] }[];
}

export interface ContactRole {
  key: string;
  label: string;
}

export interface CareSettings {
  customer_mode: CustomerMode;
  /** Việc của nhóm chưa ai nhận sau chừng này phút thì báo trưởng nhóm */
  unclaimed_alert_minutes: number;
  /** Hạn của việc chăm sóc vừa tạo, tính bằng phút làm việc */
  task_due_minutes: number;
  contact_roles: ContactRole[];
  /** Bật thì nhân viên chỉ thấy khách và việc của nhóm mình */
  restrict_to_group: boolean;
  /** Chat tự giao ưu tiên thành viên nhóm phụ trách khách */
  chat_prefer_owner_group: boolean;
  channels: Record<string, string>;
}

export type CareSettingsUpdate = Partial<Omit<CareSettings, "channels">>;

export interface CareRule {
  id: string;
  name: string;
  interval_days: number;
  is_active: boolean;
  is_default: boolean;
  tag: { id: string; name: string; color: string | null } | null;
  updated_at: string;
  /** Chỉ có trong phản hồi tạo, sửa: số khách vừa được tính lại hạn */
  customers_rescheduled?: number;
}

export interface CareRuleCreate {
  name: string;
  interval_days: number;
  tag_id?: string | null;
  is_active?: boolean;
}

export interface CarePerson {
  id: string;
  name: string;
}

export interface CareGroup {
  id: string;
  name: string;
  leader: CarePerson | null;
  deputy: CarePerson | null;
  member_count: number;
  customer_count: number;
  waiting_tasks: number;
  overdue_customers: number;
  risk_customers: number;
  attention_customers: number;
  is_mine: boolean;
  i_lead: boolean;
}

export interface CareUnit {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
  kind: CustomerKind;
  company_id: string | null;
  contact_role: string | null;
  is_primary_contact: boolean;
  owner_group_id: string | null;
  owner_group: { id: string; name: string } | null;
  company: { id: string; name: string } | null;
  contact_count: number;
  last_contact_at: string | null;
  last_inbound_at: string | null;
  last_channel: string | null;
  last_channel_label: string | null;
  next_care_at: string | null;
  next_care_manual: boolean;
  care_state: CareState;
  health_status: HealthLevel | null;
  health_reasons: HealthReason[];
  care_task: {
    id: string;
    due_at: string | null;
    assignee: CarePerson | null;
  } | null;
}

export interface CareContact {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
  contact_role: string | null;
  is_primary_contact: boolean;
  last_contact_at: string | null;
  last_inbound_at: string | null;
  last_channel: string | null;
}

export interface CareCard {
  customer_id: string;
  /** Khách đang xem là đầu mối của một công ty; `unit` là công ty đó */
  is_contact_of_company: boolean;
  self: Pick<
    CareUnit,
    | "kind"
    | "company_id"
    | "contact_role"
    | "is_primary_contact"
    | "last_contact_at"
    | "last_inbound_at"
    | "last_channel"
  >;
  unit: CareUnit;
  contacts: CareContact[];
  /** Số ngày phải liên hệ lại theo quy tắc đang áp dụng; null khi chưa có quy tắc */
  interval_days: number | null;
}

export interface CareCustomerUpdate {
  owner_group_id?: string | null;
  next_care_at?: string | null;
  kind?: CustomerKind;
  company_id?: string | null;
  contact_role?: string | null;
  is_primary_contact?: boolean;
}

export interface ListCareCustomersParams {
  /** "mine" | "none" | id nhóm */
  group?: string;
  state?: "overdue" | "soon" | "none";
  kind?: CustomerKind;
  /** issues = cần chú ý + rủi ro */
  health?: "issues" | "risk" | "attention" | "ok";
  search?: string;
  page?: number;
  page_size?: number;
}

export interface ListCareCustomersResult {
  items: CareUnit[];
  pagination: {
    total: number;
    page: number;
    page_size: number;
    total_pages: number;
  };
  counts: {
    all: number;
    mine: number;
    no_group: number;
    overdue: number;
    overdue_mine: number;
    risk: number;
    attention: number;
  };
}

interface ApiBody<T> {
  status: string;
  status_code: number;
  message: string;
  data: T;
}

export class CustomerCareError extends Error {
  constructor(
    message: string,
    readonly statusCode: number,
  ) {
    super(message);
  }
}

/** Backend trả lỗi nghiệp vụ dạng JSON với HTTP 200, nên phải xem `status_code` trong nội dung. */
function unwrap<T>(body: ApiBody<T>): T {
  if (body.status_code >= 400)
    throw new CustomerCareError(body.message, body.status_code);
  return body.data;
}

const BASE = "/customer-care";

/** Gửi lên đúng các trường backend nhận; `tag_name` chỉ để hiển thị */
const toPayload = (rule: HealthRule) => ({
  id: rule.id,
  signal: rule.signal,
  threshold: rule.threshold,
  level: rule.level,
  tag_id: rule.tag_id,
  active: rule.active,
});

export const customerCareService = {
  settings: async () =>
    unwrap(
      (await apiClient.get<ApiBody<CareSettings>>(`${BASE}/settings`)).data,
    ),

  updateSettings: async (payload: CareSettingsUpdate) =>
    unwrap(
      (
        await apiClient.patch<ApiBody<CareSettings>>(
          `${BASE}/settings`,
          payload,
        )
      ).data,
    ),

  rules: async () =>
    unwrap((await apiClient.get<ApiBody<CareRule[]>>(`${BASE}/rules`)).data),

  createRule: async (payload: CareRuleCreate) =>
    unwrap(
      (await apiClient.post<ApiBody<CareRule>>(`${BASE}/rules`, payload)).data,
    ),

  updateRule: async (
    id: string,
    payload: Partial<Pick<CareRule, "name" | "interval_days" | "is_active">>,
  ) =>
    unwrap(
      (await apiClient.patch<ApiBody<CareRule>>(`${BASE}/rules/${id}`, payload))
        .data,
    ),

  deleteRule: async (id: string) =>
    unwrap(
      (
        await apiClient.delete<ApiBody<{ customers_rescheduled: number }>>(
          `${BASE}/rules/${id}`,
        )
      ).data,
    ),

  healthRules: async () =>
    unwrap(
      (await apiClient.get<ApiBody<HealthRulesResult>>(`${BASE}/health/rules`))
        .data,
    ),

  saveHealthRules: async (rules: HealthRule[]) =>
    unwrap(
      (
        await apiClient.put<ApiBody<HealthRulesResult>>(
          `${BASE}/health/rules`,
          { rules: rules.map(toPayload) },
        )
      ).data,
    ),

  resetHealthRules: async () =>
    unwrap(
      (
        await apiClient.delete<ApiBody<HealthRulesResult>>(
          `${BASE}/health/rules`,
        )
      ).data,
    ),

  previewHealthRules: async (rules: HealthRule[]) =>
    unwrap(
      (
        await apiClient.post<ApiBody<HealthPreview>>(`${BASE}/health/preview`, {
          rules: rules.map(toPayload),
        })
      ).data,
    ),

  groups: async () =>
    unwrap((await apiClient.get<ApiBody<CareGroup[]>>(`${BASE}/groups`)).data),

  updateGroup: async (
    id: string,
    payload: { leader_id?: string | null; deputy_id?: string | null },
  ) =>
    unwrap(
      (
        await apiClient.patch<
          ApiBody<Pick<CareGroup, "id" | "name" | "leader" | "deputy">>
        >(`${BASE}/groups/${id}`, payload)
      ).data,
    ),

  customers: async (params: ListCareCustomersParams) =>
    unwrap(
      (
        await apiClient.get<ApiBody<ListCareCustomersResult>>(
          `${BASE}/customers`,
          { params: cleanParams(params) },
        )
      ).data,
    ),

  card: async (customerId: string) =>
    unwrap(
      (
        await apiClient.get<ApiBody<CareCard>>(
          `${BASE}/customers/${customerId}`,
        )
      ).data,
    ),

  updateCustomer: async (customerId: string, payload: CareCustomerUpdate) =>
    unwrap(
      (
        await apiClient.patch<ApiBody<CareCard>>(
          `${BASE}/customers/${customerId}`,
          payload,
        )
      ).data,
    ),
};
