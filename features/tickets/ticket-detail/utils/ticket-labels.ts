/** Nhãn và màu dùng chung cho các khối của trang chi tiết ticket. */

export const TICKET_STATUS_OPTIONS = [
  { value: "pending", label: "Chờ xử lý" },
  { value: "open", label: "Đang mở" },
  { value: "in_progress", label: "Đang xử lý" },
  { value: "on_hold", label: "Tạm dừng" },
  { value: "resolved", label: "Đã giải quyết" },
  { value: "closed", label: "Đã đóng" },
  { value: "cancelled", label: "Đã hủy" },
] as const;

export const TICKET_STATUS_LABELS: Record<string, string> = Object.fromEntries(
  TICKET_STATUS_OPTIONS.map((option) => [option.value, option.label]),
);

export const TICKET_PRIORITY_OPTIONS = [
  { value: "low", label: "Thấp" },
  { value: "medium", label: "Trung bình" },
  { value: "high", label: "Cao" },
  { value: "urgent", label: "Khẩn cấp" },
  { value: "critical", label: "Nghiêm trọng" },
] as const;

export const TICKET_PRIORITY_LABELS: Record<string, string> =
  Object.fromEntries(
    TICKET_PRIORITY_OPTIONS.map((option) => [option.value, option.label]),
  );

/** Ticket đã xử lý xong: không cần thao tác tiếp, chỉ có thể mở lại. */
export const FINISHED_TICKET_STATUSES = new Set([
  "resolved",
  "closed",
  "cancelled",
]);
