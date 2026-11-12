import {
  CalendarClock,
  CircleAlert,
  Clock,
  MessageSquareText,
  Phone,
  Ticket,
  UserPlus,
  ListChecks,
  type LucideIcon,
} from "lucide-react";
import type {
  TodayItem,
  TodayKind,
  TodayTier,
} from "@/services/dashboard/service";

/**
 * Bốn mức độ gấp, đúng với backend (handle_dashboard.py). Màu đi theo ý nghĩa: đỏ = đã trễ, vàng = sắp trễ,
 * cam = khách đang chờ, xanh = việc bình thường. Mỗi mức luôn kèm biểu tượng và chữ, không dựa vào màu một mình.
 */
export const TIER_ORDER: TodayTier[] = ["waiting", "overdue", "soon", "today"];

export const TIERS: Record<
  TodayTier,
  {
    label: string;
    icon: LucideIcon;
    accent: string;
    text: string;
    hint: string;
  }
> = {
  waiting: {
    label: "Khách đang chờ",
    icon: MessageSquareText,
    accent: "var(--viz-2)",
    text: "var(--viz-2)",
    hint: "Hội thoại khách nhắn sau cùng mà chưa ai trả lời, và cuộc gọi nhỡ trong 48 giờ qua chưa được gọi lại.",
  },
  overdue: {
    label: "Quá hạn",
    icon: CircleAlert,
    accent: "var(--viz-status-critical)",
    text: "var(--viz-bad-text)",
    hint: "Công việc quá hạn và ticket có hạn SLA (phản hồi hoặc xử lý) đã qua mà chưa đạt.",
  },
  soon: {
    label: "Sắp đến hạn",
    icon: Clock,
    accent: "var(--viz-status-warning)",
    text: "var(--viz-warn-text)",
    hint: "Trong 2 giờ tới: công việc đến hạn, ticket sắp trễ SLA, và lead mới trong 30 phút đầu (liên hệ càng sớm càng dễ chốt).",
  },
  today: {
    label: "Còn lại hôm nay",
    icon: CalendarClock,
    accent: "var(--viz-1)",
    text: "var(--foreground)",
    hint: "Phần còn lại của hôm nay: công việc có hạn trong ngày, ticket mới giao chưa phản hồi hoặc ưu tiên cao, lead mới chưa liên hệ.",
  },
};

export const KINDS: Record<TodayKind, { label: string; icon: LucideIcon }> = {
  task: { label: "Công việc", icon: ListChecks },
  ticket: { label: "Ticket", icon: Ticket },
  conversation: { label: "Hội thoại", icon: MessageSquareText },
  call: { label: "Cuộc gọi", icon: Phone },
  lead: { label: "Lead", icon: UserPlus },
};

export const KIND_ORDER: TodayKind[] = [
  "task",
  "ticket",
  "conversation",
  "call",
  "lead",
];

/** "Nguyễn Văn An" → "An": tên gọi của người Việt nằm cuối */
export function givenName(fullName: string | undefined | null) {
  const parts = (fullName ?? "").trim().split(/\s+/).filter(Boolean);
  return parts.length ? parts[parts.length - 1] : "";
}

/** Một câu cho biết hôm nay có gì, để đọc xong là biết nên làm gì trước */
export function summarize(tiers: Record<TodayTier, number>) {
  const total = TIER_ORDER.reduce((sum, tier) => sum + tiers[tier], 0);
  if (total === 0)
    return { total, text: "Không còn việc nào cần xử lý lúc này." };
  const parts: string[] = [];
  if (tiers.waiting) parts.push(`${tiers.waiting} khách đang chờ`);
  if (tiers.overdue) parts.push(`${tiers.overdue} quá hạn`);
  if (tiers.soon) parts.push(`${tiers.soon} sắp đến hạn`);
  if (tiers.today) parts.push(`${tiers.today} còn lại hôm nay`);
  return { total, text: `Có ${total} việc cần xử lý: ${parts.join(", ")}.` };
}

export function clock(iso: string | Date) {
  const date = typeof iso === "string" ? new Date(iso) : iso;
  return `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
}

/** "YYYY-MM-DD" → Date địa phương lúc 00:00 (không để trình duyệt hiểu là UTC) */
export function parseDay(value: string) {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
}

export const WEEKDAY_NAMES = [
  "Chủ nhật",
  "Thứ hai",
  "Thứ ba",
  "Thứ tư",
  "Thứ năm",
  "Thứ sáu",
  "Thứ bảy",
];
export const WEEKDAY_SHORT = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];

export function formatTodayLong(value: string) {
  const date = parseDay(value);
  return `${WEEKDAY_NAMES[date.getDay()]}, ${date.getDate()} tháng ${date.getMonth() + 1}, ${date.getFullYear()}`;
}

/** Hạn mới khi hoãn một việc: tính từ lúc bấm, không phải từ hạn cũ (việc quá hạn hoãn 1 giờ phải còn hạn thật) */
export function snoozeTarget(
  kind: "hour" | "three-hours" | "tomorrow" | "monday",
  now: Date,
) {
  const target = new Date(now);
  if (kind === "hour") target.setHours(target.getHours() + 1);
  else if (kind === "three-hours") target.setHours(target.getHours() + 3);
  else if (kind === "tomorrow") {
    target.setDate(target.getDate() + 1);
    target.setHours(9, 0, 0, 0);
  } else {
    const ahead = (8 - target.getDay()) % 7 || 7;
    target.setDate(target.getDate() + ahead);
    target.setHours(9, 0, 0, 0);
  }
  target.setSeconds(0, 0);
  return target;
}

export function itemsOfTier(queue: TodayItem[], tier: TodayTier) {
  return queue.filter((item) => item.tier === tier);
}
