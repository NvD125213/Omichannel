import apiClient from "@/lib/api-client";
import type { TaskType, WorkTask } from "@/services/work-task/service";

/** Khớp app/services/v1/handle_dashboard.py của backend */
export type TodayTier = "waiting" | "overdue" | "soon" | "today";
export type TodayKind = "task" | "ticket" | "call" | "conversation" | "lead";
export type TodaySource =
  | "tasks"
  | "tickets"
  | "calls"
  | "conversations"
  | "leads";
/** ok: có dữ liệu; off: người dùng không có quyền hoặc doanh nghiệp tắt hệ thống đó; error: tải lỗi */
export type SourceState = "ok" | "off" | "error";

export interface TodayItem {
  key: string;
  kind: TodayKind;
  id: string;
  title: string;
  subtitle: string | null;
  tier: TodayTier;
  /** Lý do đang gấp, ví dụ "Quá hạn 3 giờ" hoặc "Khách chờ 12 phút" */
  reason: string;
  due_at: string | null;
  anchor: string | null;
  priority: "normal" | "high";
  /** Chỉ có khi xem cả đội */
  assignee: string | null;
  url: string;
  data: {
    task?: WorkTask;
    task_type?: TaskType;
    task_type_label?: string;
    phone?: string | null;
    conversation_id?: number | null;
    customer_id?: string | null;
    unread?: number;
    code?: string;
    source?: string;
    channel?: string | null;
  };
}

export interface TodayCounts {
  tasks: {
    overdue: number;
    soon: number;
    today: number;
    upcoming: number;
    no_due: number;
    open: number;
    unassigned: number;
    done_today: number;
  } | null;
  tickets: {
    open: number;
    overdue: number;
    at_risk: number;
    other: number;
    unassigned: number;
    done_today: number;
  } | null;
  calls: { outstanding: number; truncated: boolean } | null;
  conversations: {
    waiting: number;
    open: number | null;
    unassigned: number | null;
    /** Còn trang hội thoại chưa đọc nên số "đang chờ" có thể thiếu */
    sampled: boolean;
  } | null;
  leads: { fresh: number; older: number; unassigned: number } | null;
}

export interface AgendaEntry {
  kind: "task" | "ticket";
  id: string;
  title: string;
  at: string;
  done: boolean;
  overdue: boolean;
  url: string;
}

export interface WeekDay {
  /** YYYY-MM-DD theo giờ doanh nghiệp */
  date: string;
  /** 1 = thứ Hai ... 7 = Chủ nhật */
  weekday: number;
  tasks: number;
  tickets: number;
}

export interface WorkloadRow {
  id: string;
  name: string;
  tasks: number;
  tasks_overdue: number;
  tickets: number;
  tickets_overdue: number;
}

export interface TodayData {
  generated_at: string;
  today: string;
  scope: "mine" | "team";
  can_view_team: boolean;
  user: { id: string; name: string };
  sources: Record<TodaySource, SourceState>;
  tiers: Record<TodayTier, number>;
  counts: TodayCounts;
  queue: TodayItem[];
  progress: {
    done: number;
    remaining: number;
    total: number;
    pct: number | null;
  };
  unassigned: {
    tasks: number;
    leads: number;
    tickets: number;
    chats?: number;
  } | null;
  agenda: AgendaEntry[] | null;
  week: WeekDay[] | null;
  workload: WorkloadRow[] | null;
}

interface ApiBody<T> {
  status: string;
  status_code: number;
  message: string;
  data: T;
}

export class DashboardError extends Error {
  constructor(
    message: string,
    readonly statusCode: number,
  ) {
    super(message);
  }
}

export const dashboardService = {
  /** Backend trả lỗi nghiệp vụ dạng JSON với HTTP 200, nên phải xem `status_code` trong nội dung. */
  today: async (scope: "mine" | "team"): Promise<TodayData> => {
    const body = (
      await apiClient.get<ApiBody<TodayData>>("/dashboard/today", {
        params: { scope },
      })
    ).data;
    if (body.status_code >= 400)
      throw new DashboardError(body.message, body.status_code);
    return body.data;
  },
};
