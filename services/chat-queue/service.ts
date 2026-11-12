import apiClient from "@/lib/api-client";

/** Khớp app/services/v1/handle_chat_queue.py của backend */
export type ChatMode = "manual" | "take" | "queue" | "shift";
export type ChatStrategy = "round_robin" | "least_busy";
export type QueueReason =
  | "new_no_bot"
  | "bot_handoff"
  | "reopened"
  | "released"
  | "unassigned";
export type QueueBlock = "not_your_turn" | "capacity_reached" | null;

export interface QueueItem {
  conversation_id: number;
  inbox_id: number | null;
  /** waiting: ai cũng nhận được; claiming: có người đang nhận */
  state: "waiting" | "claiming";
  reason: QueueReason;
  enqueued_at: string;
  /** Thứ tự trong hàng của inbox (1 là chờ lâu nhất), chỉ có khi đang chờ */
  position: number | null;
  claimed_by: { id: string; name: string | null } | null;
  mine: boolean;
  /** Mở được cuộc chat (quản trị viên hoặc chính người đang nhận); người khác phải nhận trước */
  can_open: boolean;
  blocked: QueueBlock;
}

export interface QueueWaiting {
  default_mode: ChatMode;
  inbox_modes: Record<string, ChatMode>;
  items: QueueItem[];
  /** Số chat đang mở của người xem (chỉ khi có giới hạn) */
  open: number | null;
}

export interface ChatPolicyConfig {
  /** Số chat đang mở tối đa mỗi người, 0 là không giới hạn */
  max_open_per_agent?: number;
  /** Tự trả chat nếu khách chờ quá chừng này phút mà chưa được trả lời, 0 là tắt */
  release_after_minutes?: number;
  /** Chat chờ quá chừng này giây thì báo quản trị viên, 0 là tắt */
  alert_after_s?: number;
  /** Chỉ chế độ nhận chat: chỉ k chat chờ lâu nhất được nhận */
  fifo_window?: number;
  /** Hàng đợi và ca trực */
  strategy?: ChatStrategy;
  /** Ca trực: sau chừng này giây chờ mà không có người chính rảnh thì người dự phòng được nhận */
  backup_after_s?: number;
}

export interface ChatPolicy {
  mode: ChatMode;
  config: ChatPolicyConfig;
  source: "inbox" | "tenant" | "default";
}

export interface ChatPolicies {
  default: ChatPolicy;
  inboxes: (ChatPolicy & { inbox_id: number })[];
  /** Số chat đã chờ sẵn được đưa vào hàng khi vừa bật chế độ */
  queued?: number;
  warnings?: string[];
}

// ─── Trạng thái nhận chat của nhân viên ───────────────────────────────────────────

export type PresenceStatus = "available" | "busy" | "away";

export interface ChatPresence {
  /** Lựa chọn của người dùng */
  status: PresenceStatus;
  idle: boolean;
  /** Trạng thái đang có hiệu lực: mất tín hiệu là offline, không thao tác là vắng */
  effective: PresenceStatus | "offline";
  /** Doanh nghiệp có inbox dùng hàng đợi hoặc ca trực không */
  required: boolean;
}

// ─── Ca trực ────────────────────────────────────────────────────────────────────

export type ShiftRole = "primary" | "backup";

export interface ShiftMember {
  user_id: string;
  name: string | null;
  role: ShiftRole;
}

export interface ChatShift {
  id: string;
  name: string;
  color: string | null;
  /** HH:MM theo múi giờ doanh nghiệp */
  start_time: string;
  end_time: string;
  /** Kết thúc sau nửa đêm (giờ kết thúc nhỏ hơn giờ bắt đầu) */
  overnight: boolean;
  /** 0 = thứ Hai ... 6 = Chủ nhật; ngày của ca xuyên đêm là ngày bắt đầu */
  weekdays: number[];
  is_active: boolean;
  members: ShiftMember[];
}

export interface ShiftOverride {
  id: string;
  user_id: string;
  name: string | null;
  shift_id: string | null;
  /** YYYY-MM-DD */
  day: string;
  kind: "leave" | "extra";
  note: string | null;
}

export interface Roster {
  shifts: ChatShift[];
  overrides: ShiftOverride[];
  on_duty: {
    /** Các ca đang chạy; rỗng nghĩa là lúc này không có ca nào */
    shifts: string[];
    primary: { user_id: string; name: string | null }[];
    backup: { user_id: string; name: string | null }[];
  };
}

export interface ShiftPayload {
  name: string;
  color: string | null;
  start_time: string;
  end_time: string;
  weekdays: number[];
  is_active: boolean;
  members: { user_id: string; role: ShiftRole }[];
}

interface ApiBody<T> {
  status: string;
  status_code: number;
  message: string;
  data: T;
}

/** Mã lỗi nghiệp vụ của backend (`data.code`), ví dụ already_claimed, capacity_reached, not_your_turn. */
export class ChatQueueError extends Error {
  constructor(
    message: string,
    readonly statusCode: number,
    readonly code: string | null,
    readonly by: string | null,
  ) {
    super(message);
  }
}

/** Backend trả lỗi nghiệp vụ dạng JSON với HTTP 200, nên phải xem `status_code` trong nội dung. */
function unwrap<T>(body: ApiBody<T>): T {
  if (body.status_code >= 400) {
    const data = (body.data ?? {}) as {
      code?: string | null;
      by?: string | null;
    };
    throw new ChatQueueError(
      body.message,
      body.status_code,
      data.code ?? null,
      data.by ?? null,
    );
  }
  return body.data;
}

export const chatQueueService = {
  waiting: async () =>
    unwrap(
      (await apiClient.get<ApiBody<QueueWaiting>>("/chat-queue/waiting")).data,
    ),

  claim: async (conversationId: number) =>
    unwrap(
      (
        await apiClient.post<
          ApiBody<{ conversation_id: number; already_yours?: boolean }>
        >(`/chat-queue/${conversationId}/claim`)
      ).data,
    ),

  release: async (conversationId: number) =>
    unwrap(
      (
        await apiClient.post<
          ApiBody<{ conversation_id: number; queued: boolean }>
        >(`/chat-queue/${conversationId}/release`)
      ).data,
    ),

  policies: async () =>
    unwrap(
      (
        await apiClient.get<ApiBody<ChatPolicies>>(
          "/chat-distribution/policies",
        )
      ).data,
    ),

  presence: async () =>
    unwrap(
      (await apiClient.get<ApiBody<ChatPresence>>("/chat-presence/me")).data,
    ),

  setPresence: async (status: PresenceStatus) =>
    unwrap(
      (
        await apiClient.put<ApiBody<ChatPresence>>("/chat-presence/me", {
          status,
        })
      ).data,
    ),

  heartbeat: async (idle: boolean) =>
    unwrap(
      (
        await apiClient.post<ApiBody<ChatPresence>>(
          "/chat-presence/heartbeat",
          { idle },
        )
      ).data,
    ),

  roster: async (from: string, to: string) =>
    unwrap(
      (
        await apiClient.get<ApiBody<Roster>>("/chat-shifts/roster", {
          params: { from, to },
        })
      ).data,
    ),

  createShift: async (payload: ShiftPayload) =>
    unwrap(
      (await apiClient.post<ApiBody<unknown>>("/chat-shifts", payload)).data,
    ),

  updateShift: async (id: string, payload: ShiftPayload) =>
    unwrap(
      (await apiClient.put<ApiBody<unknown>>(`/chat-shifts/${id}`, payload))
        .data,
    ),

  deleteShift: async (id: string) =>
    unwrap((await apiClient.delete<ApiBody<null>>(`/chat-shifts/${id}`)).data),

  addOverride: async (payload: {
    user_id: string;
    day: string;
    kind: "leave" | "extra";
    shift_id: string | null;
    note: string | null;
  }) =>
    unwrap(
      (await apiClient.post<ApiBody<null>>("/chat-shifts/overrides", payload))
        .data,
    ),

  deleteOverride: async (id: string) =>
    unwrap(
      (await apiClient.delete<ApiBody<null>>(`/chat-shifts/overrides/${id}`))
        .data,
    ),

  savePolicy: async (payload: {
    inbox_id: number | null;
    mode: ChatMode;
    config: ChatPolicyConfig;
  }) =>
    unwrap(
      (
        await apiClient.put<ApiBody<ChatPolicies>>(
          "/chat-distribution/policies",
          payload,
        )
      ).data,
    ),
};
