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
  /** Tạo việc trước ngày dịp chừng này ngày, theo loại dịp */
  occasion_lead_days: Record<OccasionKind, number>;
  /** Việc định kỳ đến hạn mà sắp có dịp trong chừng này ngày thì dời tới sau dịp; 0 là không dời */
  occasion_quiet_days: number;
  channels: Record<string, string>;
}

export type CareSettingsUpdate = Partial<
  Omit<CareSettings, "channels" | "occasion_lead_days">
> & { occasion_lead_days?: Partial<Record<OccasionKind, number>> };

export type OccasionKind =
  | "birthday"
  | "founding_day"
  | "customer_since"
  | "contract_end"
  | "custom";

/** Một dịp chăm sóc của khách hoặc của một đầu mối. Khớp app/services/v1/handle_care_occasion.py */
export interface CareOccasion {
  id: string;
  customer_id: string;
  person: { id: string; name: string; kind: CustomerKind } | null;
  kind: OccasionKind;
  kind_label: string;
  label: string | null;
  /** Tên hiển thị: "Sinh nhật", "Hết hạn hợp đồng (Tổng đài)", hoặc tên dịp tự đặt */
  name: string;
  month: number;
  day: number;
  /** Rỗng khi chỉ biết ngày và tháng */
  year: number | null;
  recurs_yearly: boolean;
  /** Rỗng là theo mặc định của doanh nghiệp */
  remind_before_days: number | null;
  effective_remind_days: number;
  note: string | null;
  /** Lần kế tiếp, dạng YYYY-MM-DD; rỗng khi dịp một lần đã qua */
  next_on: string | null;
  days_left: number | null;
  /** "tròn 30 tuổi", "10 năm thành lập"; rỗng khi không biết năm gốc */
  milestone: string | null;
}

export interface UpcomingOccasion extends CareOccasion {
  next_on: string;
  days_left: number;
  unit: { id: string; name: string; kind: CustomerKind };
  owner_group: { id: string; name: string } | null;
  phone: string | null;
  last_contact_at: string | null;
  /** Việc đã tạo cho lần dịp này; rỗng khi chưa tới ngày nhắc */
  task: {
    id: string;
    status: "open" | "done" | "cancelled";
    assignee: CarePerson | null;
  } | null;
}

export interface OccasionPayload {
  kind: OccasionKind;
  label?: string | null;
  month: number;
  day: number;
  year?: number | null;
  recurs_yearly?: boolean;
  remind_before_days?: number | null;
  note?: string | null;
}

export interface ListOccasionsParams {
  days?: number;
  /** "mine" | "none" | id nhóm */
  group?: string;
  kind?: OccasionKind;
  page?: number;
  page_size?: number;
}

export interface ListOccasionsResult {
  items: UpcomingOccasion[];
  days: number;
  pagination: ListCareCustomersResult["pagination"];
}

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
  /** Dịp gần nhất trong 30 ngày tới của khách hoặc một đầu mối */
  next_occasion: {
    id: string;
    kind: OccasionKind;
    name: string;
    next_on: string;
    days_left: number;
    milestone: string | null;
    /** Có khi dịp là của một đầu mối, không phải của chính đơn vị */
    person: CarePerson | null;
  } | null;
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
  /** Dịp của đơn vị chăm sóc và các đầu mối, gần nhất trước */
  occasions: CareOccasion[];
  occasion_quiet_days: number;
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

  occasions: async (params: ListOccasionsParams) =>
    unwrap(
      (
        await apiClient.get<ApiBody<ListOccasionsResult>>(`${BASE}/occasions`, {
          params: cleanParams(params),
        })
      ).data,
    ),

  createOccasion: async (customerId: string, payload: OccasionPayload) =>
    unwrap(
      (
        await apiClient.post<ApiBody<CareOccasion>>(
          `${BASE}/customers/${customerId}/occasions`,
          payload,
        )
      ).data,
    ),

  updateOccasion: async (
    id: string,
    payload: Partial<Omit<OccasionPayload, "kind">>,
  ) =>
    unwrap(
      (
        await apiClient.patch<ApiBody<CareOccasion>>(
          `${BASE}/occasions/${id}`,
          payload,
        )
      ).data,
    ),

  deleteOccasion: async (id: string) =>
    unwrap(
      (
        await apiClient.delete<ApiBody<{ id: string }>>(
          `${BASE}/occasions/${id}`,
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
