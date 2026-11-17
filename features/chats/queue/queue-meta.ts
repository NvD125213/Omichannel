import { tr, asText } from "@/lib/i18n/translate";
import type { QueueBlock, QueueReason } from "@/services/chat-queue/service";

export const REASON_LABEL: Record<QueueReason, string> = {
  new_no_bot: "Khách mới",
  bot_handoff: "AI chuyển cho nhân viên",
  reopened: "Khách nhắn lại",
  released: "Được trả lại",
  unassigned: "Chưa có người phụ trách",
};

export const BLOCK_TEXT: Record<Exclude<QueueBlock, null>, string> = {
  not_your_turn: "Chưa tới lượt: chỉ những chat chờ lâu nhất đang được nhận.",
  capacity_reached:
    "Bạn đang giữ đủ số chat tối đa. Xử lý xong bớt rồi nhận tiếp.",
};

/** "2 phút", "1 giờ 5 phút", "dưới 1 phút" */
export function waitText(iso: string, now: number) {
  const minutes = Math.max(
    0,
    Math.floor((now - new Date(iso).getTime()) / 60_000),
  );
  if (minutes < 1) return tr("dưới 1 phút");
  if (minutes < 60) return tr("{minutes} phút", { minutes: asText(minutes) });
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours < 24)
    return rest
      ? tr("{hours} giờ {rest} phút", {
          hours: asText(hours),
          rest: asText(rest),
        })
      : tr("{hours} giờ", { hours: asText(hours) });
  return tr("{v0} ngày", { v0: asText(Math.floor(hours / 24)) });
}
