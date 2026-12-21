import apiClient from "@/lib/api-client";

export type UxEventName =
  | "ai_suggest_reply"
  | "ai_summary"
  | "ai_ticket_draft"
  | "ticket_from_chat"
  | "ticket_view_used"
  | "kanban_quick_action"
  | "gap_to_faq";

/** Đếm lượt dùng tính năng. Lỗi đo đạc không được ảnh hưởng thao tác của người dùng. */
export function track(name: UxEventName) {
  void apiClient.post("/ux/events", { name }).catch(() => undefined);
}
