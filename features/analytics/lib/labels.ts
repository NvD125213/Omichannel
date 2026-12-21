import type { AlertArea, ScorecardGroup } from "@/services/analytics/service";

export const GROUP_TITLES: Record<ScorecardGroup, string> = {
  tickets: "Ticket & SLA",
  calls: "Cuộc gọi",
  csat: "Mức hài lòng (CSAT)",
  customers: "Khách hàng",
  ai: "AI chatbot",
};

export const SCORECARD_LABELS: Record<string, string> = {
  tickets_created: "Ticket mới",
  tickets_resolved: "Ticket đã xử lý",
  sla_compliance: "Tuân thủ SLA",
  resolution_avg_min: "Thời gian xử lý TB",
  calls_inbound: "Cuộc gọi đến",
  answer_rate: "Tỷ lệ nghe máy",
  calls_missed: "Cuộc gọi nhỡ",
  avg_talk_seconds: "Đàm thoại TB mỗi cuộc",
  avg_score: "Điểm CSAT trung bình",
  csat_rate: "Khách hài lòng",
  csat_responses: "Lượt đánh giá",
  customers_new: "Khách hàng mới",
  customers_active: "Khách có tương tác",
  ai_sessions: "Phiên chat AI",
  ai_self_served_rate: "Bot tự xử lý",
  ai_lead_sessions: "Phiên thu được lead",
  ai_tokens_pct: "Token AI trong tháng",
};

/** Mô tả ngắn hiện khi rê chuột vào tên chỉ số: định nghĩa để mọi người đọc cùng một nghĩa. */
export const SCORECARD_HINTS: Record<string, string> = {
  tickets_created: "Ticket có ngày tạo trong kỳ, kể cả ticket đã hủy.",
  tickets_resolved:
    "Ticket có ngày giải quyết trong kỳ, không tính ticket đã hủy.",
  sla_compliance:
    "Trong số ticket tạo trong kỳ có gắn SLA, tỷ lệ ticket không trễ hạn phản hồi hay xử lý.",
  resolution_avg_min:
    "Từ lúc tạo đến lúc giải quyết, trung bình các ticket đã giải quyết trong kỳ.",
  calls_inbound: "Cuộc gọi đến trong kỳ.",
  answer_rate: "Cuộc gọi đến đã được nghe máy trên tổng cuộc gọi đến.",
  calls_missed: "Cuộc gọi đến nhỡ, không máy, máy bận hoặc lỗi.",
  avg_talk_seconds:
    "Thời lượng đàm thoại trung bình của các cuộc gọi đã được nghe.",
  avg_score: "Điểm 1–5 sao của các đánh giá nộp trong kỳ.",
  csat_rate: "Đánh giá 4–5 sao trên tổng số đánh giá nộp trong kỳ.",
  csat_responses: "Số đánh giá khách đã nộp trong kỳ.",
  customers_new: "Hồ sơ khách tạo trong kỳ.",
  customers_active: "Khách có ticket, cuộc gọi hoặc ghi chú trong kỳ.",
  ai_sessions:
    "Phiên chat của khách thật với bot, đã loại phiên thử nghiệm trong trang quản trị.",
  ai_self_served_rate: "Phiên không phải chuyển cho nhân viên.",
  ai_lead_sessions: "Phiên bot thu được thông tin liên hệ của khách.",
  ai_tokens_pct: "Token đã dùng trên hạn mức của gói trong tháng hiện tại.",
};

/** Trang xem chi tiết cho từng nhóm cảnh báo. */
export const ALERT_LINKS: Record<AlertArea, { href: string; label: string }> = {
  tickets: { href: "/tickets", label: "Mở danh sách ticket" },
  calls: { href: "/call-logs", label: "Mở lịch sử cuộc gọi" },
  csat: { href: "/reports/csat", label: "Xem đánh giá" },
  ai: { href: "/ai/dashboard", label: "Xem báo cáo AI" },
};

export const TICKET_STATUS: Record<string, string> = {
  pending: "Chờ xử lý",
  open: "Đang mở",
  in_progress: "Đang xử lý",
  on_hold: "Tạm dừng",
  resolved: "Đã giải quyết",
  closed: "Đã đóng",
  cancelled: "Đã hủy",
};

export const TICKET_PRIORITY: Record<string, string> = {
  low: "Thấp",
  medium: "Trung bình",
  high: "Cao",
  urgent: "Khẩn cấp",
  critical: "Nghiêm trọng",
};

export const TICKET_SOURCE: Record<string, string> = {
  chat: "Từ trò chuyện",
  call: "Từ cuộc gọi",
  manual: "Tạo thủ công",
};

const CHANNELS: Record<string, string> = {
  zalo: "Zalo",
  web: "Web chat",
  website: "Web chat",
  web_widget: "Web chat",
  facebook: "Facebook",
  messenger: "Messenger",
  email: "Email",
  telegram: "Telegram",
  whatsapp: "WhatsApp",
  api: "API",
  sms: "SMS",
  unknown: "Không rõ",
  chatwoot: "Hội thoại nhắn tin",
  "admin-ui": "Trang quản trị (thử)",
  preview: "Xem thử agent (thử)",
};

export function channelLabel(key: string): string {
  const normalized = key.toLowerCase().replace(/^channel::/, "");
  return CHANNELS[normalized] ?? key;
}

export const CUSTOMER_SOURCE: Record<string, string> = {
  manual: "Nhập thủ công",
  conversation: "Từ cuộc trò chuyện",
  call: "Từ cuộc gọi",
  lead: "Từ lead",
  import: "Nhập từ file",
};

export const AI_GAP_REASONS: Record<string, string> = {
  out_of_scope: "Ngoài phạm vi",
  price_missing: "Thiếu bảng giá",
  no_context: "Thiếu tài liệu",
  bot_admitted_unknown: "Bot không biết",
  unknown: "Chưa rõ lý do",
};

export const AI_INTENT: Record<string, string> = {
  high: "Quan tâm cao",
  medium: "Quan tâm vừa",
  low: "Quan tâm thấp",
};

export const AI_ASSIST_ACTIONS: Record<string, string> = {
  ai_suggest_reply: "Gợi ý trả lời",
  ai_summary: "Tóm tắt hội thoại",
  ai_ticket_draft: "Soạn ticket",
};

export const LANGUAGES: Record<string, string> = {
  vi: "Tiếng Việt",
  en: "Tiếng Anh",
  unknown: "Chưa xác định",
};

export const WEEKDAY_SHORT = [
  "T2",
  "T3",
  "T4",
  "T5",
  "T6",
  "T7",
  "CN",
] as const;

export function plainLabel(map: Record<string, string>, key: string): string {
  return map[key] ?? key;
}
