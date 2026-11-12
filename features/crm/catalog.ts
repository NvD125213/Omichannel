/**
 * Nhãn của nguồn lead, kênh, trạng thái và loại công việc. Khóa khớp app/services/v1/crm_catalog.py của backend
 * (backend cũng trả danh mục này ở GET /tasks/catalog cho app khác).
 */
import type {
  TaskPriority,
  TaskStatus,
  TaskType,
} from "@/services/work-task/service";

export const LEAD_SOURCES: Record<string, string> = {
  ai_agent: "AI agent",
  web_form: "Khách điền form",
  staff: "Nhân viên nhập",
  import: "Nhập từ file",
  api: "API",
  telesale: "Telesale",
};

export const LEAD_CHANNELS: Record<string, string> = {
  website: "Website",
  zalo: "Zalo OA",
  facebook: "Facebook",
  instagram: "Instagram",
  telegram: "Telegram",
  line: "LINE",
  whatsapp: "WhatsApp",
  email: "Email",
  sms: "SMS",
  phone: "Điện thoại",
  api: "Kênh API",
  other: "Khác",
};

export const LEAD_STATUSES: Record<string, string> = {
  new: "Mới",
  contacted: "Đã liên hệ",
  qualified: "Có nhu cầu thật",
  converted: "Đã thành khách",
  lost: "Không tiếp tục",
};

export const TASK_TYPES: Record<TaskType, string> = {
  callback: "Gọi lại",
  send_quote: "Gửi báo giá",
  appointment: "Hẹn lịch",
  consult: "Gọi tư vấn",
  follow_up: "Chăm sóc lại",
  other: "Khác",
};

export const TASK_STATUSES: Record<TaskStatus, string> = {
  open: "Cần làm",
  done: "Đã xong",
  cancelled: "Đã hủy",
};

export const TASK_PRIORITIES: Record<TaskPriority, string> = {
  normal: "Bình thường",
  high: "Gấp",
};

export function labelOf(
  map: Record<string, string>,
  key: string | null | undefined,
  fallback = "—",
) {
  if (!key) return fallback;
  return map[key] ?? key;
}
