import apiClient from "@/lib/api-client";

/**
 * Báo cáo phân tích (/analytics). Mọi chỉ số đều kèm kỳ trước có cùng độ dài để so sánh.
 * Định nghĩa từng chỉ số nằm ở docs/bao_cao_dashboard.md của backend.
 */

export type AnalyticsKind =
  | "executive"
  | "tickets"
  | "calls"
  | "customers"
  | "agents"
  | "ai"
  | "chat_queue"
  | "zalo";

export interface AnalyticsRange {
  since: number;
  until: number;
}

/** Một chỉ số kèm kỳ trước. `change_pct` là null khi kỳ trước bằng 0. */
export interface Metric {
  value: number | null;
  previous: number | null;
  change: number | null;
  change_pct: number | null;
  lower_is_better: boolean;
}

export interface KeyCount {
  key: string;
  count: number;
}

export type ReportScope = "tenant" | "self";

// ─── Tổng quan điều hành ────────────────────────────────────────────────────

export type ScorecardGroup = "tickets" | "calls" | "csat" | "customers" | "ai";
export type ScorecardUnit = "%" | "min" | "sec" | "stars" | null;
export type ScorecardStatus = "good" | "warn" | "bad" | null;

export interface ScorecardCard extends Metric {
  key: string;
  group: ScorecardGroup;
  unit: ScorecardUnit;
  /** Số quan sát đứng sau một tỷ lệ hoặc điểm trung bình */
  sample: number | null;
  target: number | null;
  status: ScorecardStatus;
}

export type AlertSeverity = "critical" | "warning" | "info";
export type AlertArea = "tickets" | "calls" | "csat" | "ai";

export interface AnalyticsAlert {
  key: string;
  severity: AlertSeverity;
  area: AlertArea;
  title: string;
  detail: string;
  value: number | null;
}

export interface AnalyticsInsight {
  key: string;
  group: ScorecardGroup;
  unit: ScorecardUnit;
  value: number | null;
  previous: number | null;
  change: number;
  change_pct: number | null;
  tone: "good" | "bad";
}

export interface TicketBacklog {
  open: number;
  overdue: number;
  unassigned: number;
  breached: number;
  at_risk: number;
  aging: { label: string; count: number }[];
}

export interface CallbackSummary {
  missed: number;
  called_back: number;
  outstanding: number;
  callback_rate: number | null;
  median_callback_minutes: number | null;
  within_hour_rate: number | null;
}

export interface TicketDay {
  date: string;
  created: number;
  resolved: number;
  backlog: number;
}

export interface CallDay {
  date: string;
  inbound: number;
  answered: number;
  missed: number;
  outbound: number;
  talk_minutes: number;
}

export interface AiDay {
  date: string;
  sessions: number;
  turns: number;
  handoff: number;
  leads: number;
  tokens: number;
}

export interface ExecutiveAi {
  enabled: boolean;
  available: boolean;
  truncated: boolean;
  test_sessions: number;
  kpis: AiKpis | null;
  funnel: AiFunnelStep[] | null;
  plan: AiPlan | null;
  gaps: AiGaps | null;
  chatwoot_bot: AiChatwootBot | null;
}

export interface ExecutiveReport {
  since: string;
  until: string;
  scope: ReportScope;
  scorecard: ScorecardCard[];
  alerts: AnalyticsAlert[];
  insights: AnalyticsInsight[];
  trend: {
    tickets: TicketDay[];
    calls: CallDay[];
    ai: AiDay[] | null;
  };
  backlog: TicketBacklog;
  callbacks: CallbackSummary;
  csat: { distribution: Record<string, number>; low_scores: number };
  ai: ExecutiveAi | null;
}

// ─── Ticket ─────────────────────────────────────────────────────────────────

export interface TicketKpis {
  created: Metric;
  resolved: Metric;
  response_avg_min: Metric;
  response_p90_min: Metric;
  resolution_avg_min: Metric;
  resolution_p50_min: Metric;
  resolution_p90_min: Metric;
  sla_compliance: Metric;
  response_compliance: Metric;
  resolution_compliance: Metric;
  reopen_rate: Metric;
  reopened: Metric;
  sla_tracked: number;
  sla_breached: number;
}

export interface TicketWorkload {
  user_id: string | null;
  name: string | null;
  open: number;
  overdue: number;
}

export interface FlowStepLoad {
  flow: string;
  step: string;
  count: number;
  overdue: number;
}

export interface TicketsReport {
  since: string;
  until: string;
  scope: ReportScope;
  kpis: TicketKpis;
  backlog: TicketBacklog;
  daily: TicketDay[];
  by_status: KeyCount[];
  by_priority: KeyCount[];
  by_template: KeyCount[];
  by_tag: KeyCount[];
  by_source: KeyCount[];
  by_channel: KeyCount[];
  workload: TicketWorkload[];
  flow_wip: FlowStepLoad[];
  top_customers: {
    customer_id: string;
    name: string | null;
    tickets: number;
  }[];
}

// ─── Cuộc gọi ───────────────────────────────────────────────────────────────

export interface CallKpis {
  inbound: Metric;
  outbound: Metric;
  answered: Metric;
  missed: Metric;
  answer_rate: Metric;
  connect_rate: Metric;
  total_talk_seconds: Metric;
  avg_talk_seconds: Metric;
  ring_avg_seconds: Metric;
  ring_p90_seconds: Metric;
  outbound_connected: number;
}

export interface CallHeatCell {
  /** 1 = thứ Hai ... 7 = Chủ nhật */
  dow: number;
  hour: number;
  total: number;
  missed: number;
}

export interface CallHotline {
  hotline: string;
  total: number;
  answered: number;
  missed: number;
  answer_rate: number | null;
}

export interface CallAgent {
  user_id: string;
  name: string | null;
  answered: number;
  outbound: number;
  outbound_connected: number;
  talk_seconds: number;
  avg_talk_seconds: number | null;
}

export interface WaitingCall {
  phone_number: string;
  customer_id: string | null;
  customer_name: string | null;
  hotline: string | null;
  missed_at: string;
  waiting_hours: number;
}

export interface CallCallbacks extends CallbackSummary {
  truncated: boolean;
  waiting: WaitingCall[];
}

export interface CallsReport {
  since: string;
  until: string;
  scope: ReportScope;
  kpis: CallKpis;
  daily: CallDay[];
  heatmap: CallHeatCell[];
  by_hotline: CallHotline[];
  by_agent: CallAgent[];
  callbacks: CallCallbacks;
  unknown_callers: {
    calls: number;
    top: { phone_number: string; calls: number; answered: number }[];
  };
}

// ─── Khách hàng ─────────────────────────────────────────────────────────────

export interface CustomersReport {
  since: string;
  until: string;
  kpis: {
    total: number;
    new: Metric;
    active: Metric;
    repeat: Metric;
    leads: Metric;
    lead_conversion: Metric;
    with_open_tickets: number;
    chat_reachable: number;
    ai_converted: number;
  };
  quality: {
    with_phone_rate: number | null;
    with_email_rate: number | null;
    duplicate_groups: number;
    duplicate_customers: number;
  };
  growth: { date: string; new: number; total: number }[];
  new_by_source: KeyCount[];
  top_customers: {
    customer_id: string;
    name: string | null;
    phone: string | null;
    tickets: number;
    calls: number;
    notes: number;
    last_at: string | null;
  }[];
  by_tag: { key: string; color: string | null; count: number }[];
  /** Ảnh chụp chăm sóc hiện tại, tính ở đơn vị chăm sóc (công ty và khách lẻ) */
  care: {
    total: number;
    health: { ok: number; attention: number; risk: number; unknown: number };
    risk_rate: number | null;
    silent: { d30: number; d60: number; d90: number };
    care_overdue: number;
    without_group: number;
  };
}

// ─── Nhân viên ──────────────────────────────────────────────────────────────

export interface AgentScore {
  user_id: string;
  name: string | null;
  tickets: {
    assigned: number;
    resolved: number;
    breached: number;
    open: number;
    overdue: number;
    avg_resolution_min: number | null;
    avg_response_min: number | null;
  };
  calls: {
    answered: number;
    outbound: number;
    outbound_connected: number;
    talk_seconds: number;
    avg_talk_seconds: number | null;
  };
  chat: {
    messages_sent: number;
    resolved_conversations: number;
    csat_sent: number;
  };
  csat: { responses: number; avg_score: number | null };
  activity: { notes: number; comments: number; active_days: number };
}

export interface AgentsReport {
  since: string;
  until: string;
  scope: ReportScope;
  agents: AgentScore[];
  totals: {
    agents?: number;
    tickets_resolved?: number;
    tickets_open?: number;
    calls_answered?: number;
    talk_seconds?: number;
    messages_sent?: number;
  };
}

// ─── AI chatbot ─────────────────────────────────────────────────────────────

export interface AiKpis {
  sessions: Metric;
  turns: Metric;
  avg_turns: Metric;
  handoff_rate: Metric;
  self_served_rate: Metric;
  lead_sessions: Metric;
  lead_rate: Metric;
  answered_rate: Metric;
  tokens_total: Metric;
  tokens_per_session: Metric;
  converted_customers: Metric;
  handoff_sessions: number;
  engaged_sessions: number;
  tokens: {
    llm_input: number;
    llm_output: number;
    judgment_input: number;
    llm_total: number;
  };
}

export interface AiFunnelStep {
  key: "sessions" | "engaged" | "leads" | "customers";
  count: number;
}

export interface AiTopic {
  topic: string;
  sessions: number;
  share: number | null;
  handoff_rate: number | null;
}

export interface AiBlock {
  kpis: AiKpis;
  funnel: AiFunnelStep[];
  daily: AiDay[];
  topics: AiTopic[];
  segments: { segment: string; sessions: number }[];
  intent: { level: "high" | "medium" | "low"; sessions: number }[];
  languages: { language: string; sessions: number }[];
  review: AiReviewQueue;
}

export interface AiReviewItem {
  session_id: string | null;
  channel: string | null;
  /** Id hội thoại chat; null với phiên thử nghiệm */
  conversation_id: number | null;
  turns: number | null;
  first_seen: string | null;
  last_seen: string | null;
  segment: string | null;
  segment_confidence: number | null;
  topics: { topic: string; score: number }[];
  reasons: ("segment" | "topic")[];
}

export interface AiReviewQueue {
  count: number;
  /** Số phiên trong kỳ đã được nhân viên duyệt phân loại */
  reviewed: number;
  items: AiReviewItem[];
}

export interface AiPlan {
  plan: string | null;
  label: string | null;
  tokens_used: number | null;
  tokens_limit: number | null;
  tokens_pct: number | null;
}

export interface AiGap {
  question_key: string;
  sample_question: string;
  count: number;
  reason: string;
  last_seen: string | null;
}

export interface AiGaps {
  days: number;
  open: number;
  open_mentions: number;
  resolved: number;
  closure_rate: number | null;
  by_reason: { reason: string; count: number }[];
  top: AiGap[];
}

export interface AiQuota {
  used: number | null;
  limit: number | null;
  pct: number | null;
}

export interface AiKnowledgeBase {
  documents: { total: number; ready: number; pending: number };
  faqs: number | null;
  agents: { total: number | null; enabled: number | null };
  conflicts_unresolved: number;
  ingest_queue: number | null;
  documents_quota: AiQuota;
  storage_quota: AiQuota;
  chat_requests_per_day: number | null;
}

export interface AiChatwootBot {
  resolutions: number;
  handoffs: number;
  containment_rate: Metric;
}

export interface AiStaffAssist {
  uses: Metric;
  users: number;
  by_action: { key: string; count: number }[];
  gaps_to_faq: Metric;
}

export interface AiReport {
  since: string;
  until: string;
  enabled: boolean;
  available?: boolean;
  graph_id?: string;
  /** Có hơn giới hạn phiên đọc về nên số liệu chỉ là phần đầu */
  truncated?: boolean;
  /** Số phiên tối đa đọc về cho mỗi kỳ */
  session_cap?: number;
  test_sessions?: number;
  staff_assist?: AiStaffAssist;
  plan?: AiPlan;
  chatwoot_bot?: AiChatwootBot | null;
  gaps?: AiGaps | null;
  knowledge_base?: AiKnowledgeBase | null;
  /** Khách thật: đã loại phiên thử nghiệm (kênh admin-ui, preview) */
  customer?: AiBlock | null;
  all?: AiBlock | null;
  channels?: { channel: string; sessions: number; is_test: boolean }[];
}

// ─── Chia chat ──────────────────────────────────────────────────────────────

export interface ChatQueueReport {
  since: string;
  until: string;
  scope: "tenant";
  kpis: {
    entered: Metric;
    claimed: Metric;
    wait_p50_min: Metric;
    wait_p90_min: Metric;
    abandoned: Metric;
    abandon_rate: Metric;
    auto_rate: Metric;
    released_staff: Metric;
    released_auto: Metric;
    no_duty: Metric;
    alerts: Metric;
  };
  daily: { date: string; entered: number; claimed: number }[];
  reasons: { reason: string; count: number }[];
  wait_distribution: { label: string; count: number }[];
  waiting_now: { count: number; oldest_min: number | null };
  agents: {
    user_id: string;
    name: string | null;
    claims: number;
    auto_assigned: number;
    released: number;
    no_reply_released: number;
    wait_avg_min: number | null;
  }[];
  /** Chênh lệch số chat nhận giữa các nhân viên; null khi chưa đủ 2 người */
  fairness: { max: number; min: number; ratio: number; agents: number } | null;
}

// ─── ZBS và ZCC ─────────────────────────────────────────────────────────────

export interface ZaloReport {
  since: string;
  until: string;
  scope: ReportScope;
  zbs: Record<
    | "sent"
    | "recipients"
    | "delivered"
    | "failed"
    | "skipped"
    | "success_rate"
    | "uid_share"
    | "spend"
    | "spend_uid"
    | "cost_per_message",
    Metric
  >;
  zcc: Record<
    | "requested"
    | "accepted"
    | "rejected"
    | "expired"
    | "waiting"
    | "failed"
    | "accept_rate"
    | "called"
    | "spend",
    Metric
  >;
  daily: {
    date: string;
    sent: number;
    failed: number;
    spend: number;
    zcc_requested: number;
    zcc_accepted: number;
  }[];
  sources: {
    source: string;
    label: string;
    sent: number;
    failed: number;
    spend: number;
  }[];
  templates: {
    id: string;
    label: string;
    is_promotion: boolean;
    sent: number;
    failed: number;
    success_rate: number | null;
    uid_share: number | null;
    spend: number;
  }[];
  staff: {
    user_id: string;
    name: string | null;
    sent: number;
    single: number;
    failed: number;
    spend: number;
    zcc_requested: number;
    zcc_accepted: number;
    zcc_accept_rate: number | null;
    zcc_called: number;
  }[];
  failures: { code: string | null; message: string; count: number }[];
  campaigns: {
    id: string;
    name: string;
    status: string;
    started_at: string | null;
    recipients: number;
    sent: number;
    failed: number;
    success_rate: number | null;
    uid_share: number | null;
    spend: number;
  }[];
}

export interface AnalyticsReportMap {
  executive: ExecutiveReport;
  tickets: TicketsReport;
  calls: CallsReport;
  customers: CustomersReport;
  agents: AgentsReport;
  ai: AiReport;
  chat_queue: ChatQueueReport;
  zalo: ZaloReport;
}

interface ApiBody<T> {
  status: string;
  status_code: number;
  message: string;
  data: T;
}

export class AnalyticsError extends Error {
  constructor(
    message: string,
    readonly statusCode: number,
  ) {
    super(message);
  }
}

/** Backend trả lỗi nghiệp vụ dạng JSON với HTTP 200, nên phải xem `status_code` trong nội dung. */
export const getAnalyticsReport = async <K extends AnalyticsKind>(
  kind: K,
  params: AnalyticsRange,
): Promise<AnalyticsReportMap[K]> => {
  const res = await apiClient.get<ApiBody<AnalyticsReportMap[K]>>(
    `/analytics/${kind}`,
    { params },
  );
  if (res.data.status_code >= 400) {
    throw new AnalyticsError(res.data.message, res.data.status_code);
  }
  return res.data.data;
};

export const exportAnalyticsReport = async (
  kind: AnalyticsKind,
  params: AnalyticsRange,
) => {
  const res = await apiClient.get<Blob>(`/analytics/${kind}/export`, {
    params,
    responseType: "blob",
  });
  if (res.data.type.includes("application/json")) {
    const body = JSON.parse(await res.data.text()) as ApiBody<unknown>;
    throw new AnalyticsError(body.message, body.status_code);
  }
  return res.data;
};

export interface AiSessionReviewPayload {
  segment: string | null;
  topics: string[];
  ai_segment?: string | null;
  ai_topics?: string[];
}

/** Lưu phân khúc/chủ đề nhân viên chọn cho phiên chat; báo cáo AI dùng kết quả này thay cho AI. */
export const saveAiSessionReview = async (
  sessionId: string,
  payload: AiSessionReviewPayload,
) => {
  const res = await apiClient.put<ApiBody<unknown>>(
    `/ai-review/sessions/${encodeURIComponent(sessionId)}`,
    payload,
  );
  if (res.data.status_code >= 400) {
    throw new AnalyticsError(res.data.message, res.data.status_code);
  }
  return res.data.data;
};

export const undoAiSessionReview = async (sessionId: string) => {
  const res = await apiClient.delete<ApiBody<unknown>>(
    `/ai-review/sessions/${encodeURIComponent(sessionId)}`,
  );
  if (res.data.status_code >= 400) {
    throw new AnalyticsError(res.data.message, res.data.status_code);
  }
};
