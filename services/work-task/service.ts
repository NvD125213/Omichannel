import apiClient from "@/lib/api-client";
import { cleanParams } from "@/utils/clean-params";

/** Khóa khớp app/services/v1/crm_catalog.py của backend */
export type TaskType =
  | "callback"
  | "send_quote"
  | "appointment"
  | "consult"
  | "follow_up"
  | "other";
export type TaskStatus = "open" | "done" | "cancelled";
export type TaskPriority = "normal" | "high";
/** care_rule: khách đến hạn chăm sóc định kỳ; csat_low: khách đánh giá thấp; care_occasion: dịp chăm sóc (sinh nhật, hết hạn hợp đồng...) */
export type TaskSource =
  | "ai_agent"
  | "staff"
  | "care_rule"
  | "csat_low"
  | "care_occasion";

export interface TaskPerson {
  id: string;
  name: string;
}

export interface WorkTask {
  id: string;
  title: string;
  task_type: TaskType;
  status: TaskStatus;
  priority: TaskPriority;
  due_at: string | null;
  /** Nhắc trước hạn chừng này phút; 0 là không nhắc trước (vẫn báo khi quá hạn) */
  remind_before_minutes: number;
  overdue: boolean;
  note: string | null;
  source: TaskSource;
  source_detail: { channel?: string; inbox_name?: string | null } | null;
  conversation_id: number | null;
  assignee: TaskPerson | null;
  /** Việc của nhóm; chưa có assignee nghĩa là đang chờ một thành viên nhận */
  group: { id: string; name: string } | null;
  created_by: TaskPerson | null;
  completed_by: TaskPerson | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
  lead: {
    id: string;
    name: string | null;
    phone: string | null;
    email: string | null;
    source: string;
    channel: string | null;
    status: string;
  } | null;
  customer: { id: string; name: string; phone: string | null } | null;
}

export interface WorkTaskCounts {
  open: number;
  mine: number;
  unassigned: number;
  overdue: number;
  /** Việc của các nhóm tôi thuộc về đang chờ người nhận */
  group_queue: number;
}

export interface ListWorkTasksParams {
  status?: TaskStatus | "all";
  task_type?: TaskType;
  /** "me" | "none" | id nhân viên */
  assignee?: string;
  /** "mine" | id nhóm */
  group?: string;
  source?: TaskSource;
  overdue?: boolean;
  lead_id?: string;
  conversation_id?: number;
  search?: string;
  page?: number;
  page_size?: number;
}

export interface ListWorkTasksResult {
  items: WorkTask[];
  pagination: {
    total: number;
    page: number;
    page_size: number;
    total_pages: number;
  };
  counts: WorkTaskCounts;
}

export interface WorkTaskCreate {
  title: string;
  task_type: TaskType;
  priority?: TaskPriority;
  due_at?: string | null;
  remind_before_minutes?: number;
  note?: string | null;
  assigned_to?: string | null;
  group_id?: string | null;
  lead_id?: string | null;
  customer_id?: string | null;
  conversation_id?: number | null;
}

export type WorkTaskUpdate = Partial<
  Omit<WorkTaskCreate, "lead_id" | "customer_id" | "conversation_id">
> & {
  status?: TaskStatus;
};

export interface WorkTaskCalendarParams {
  /** ISO 8601, bao gồm */
  start: string;
  /** ISO 8601, không bao gồm; tối đa 62 ngày sau `start` */
  end: string;
  /** "me" | "none" | id nhân viên; bỏ trống = mọi người */
  assignee?: string;
  include_done?: boolean;
}

export interface WorkTaskCalendarResult {
  items: WorkTask[];
  /** Có nhiều hơn số việc tối đa nên danh sách bị cắt */
  truncated: boolean;
  /** Việc đang mở chưa đặt hạn, không thể đặt lên lịch */
  no_due_open: number;
}

interface ApiBody<T> {
  status: string;
  status_code: number;
  message: string;
  data: T;
}

export class WorkTaskError extends Error {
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
    throw new WorkTaskError(body.message, body.status_code);
  return body.data;
}

export const workTaskService = {
  list: async (params: ListWorkTasksParams) =>
    unwrap(
      (
        await apiClient.get<ApiBody<ListWorkTasksResult>>("/tasks", {
          params: cleanParams(params),
        })
      ).data,
    ),

  calendar: async (params: WorkTaskCalendarParams) =>
    unwrap(
      (
        await apiClient.get<ApiBody<WorkTaskCalendarResult>>(
          "/tasks/calendar",
          { params: cleanParams(params) },
        )
      ).data,
    ),

  create: async (payload: WorkTaskCreate) =>
    unwrap((await apiClient.post<ApiBody<WorkTask>>("/tasks", payload)).data),

  update: async (id: string, payload: WorkTaskUpdate) =>
    unwrap(
      (await apiClient.patch<ApiBody<WorkTask>>(`/tasks/${id}`, payload)).data,
    ),

  /** Nhận một việc đang chờ; người khác nhận trước thì backend trả 409 */
  claim: async (id: string) =>
    unwrap(
      (await apiClient.post<ApiBody<WorkTask>>(`/tasks/${id}/claim`)).data,
    ),

  assignees: async () =>
    unwrap(
      (await apiClient.get<ApiBody<TaskPerson[]>>("/tasks/assignees")).data,
    ),
};
