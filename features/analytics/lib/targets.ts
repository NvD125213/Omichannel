import { tr, asText } from "@/lib/i18n/translate";
import type { ScorecardStatus } from "@/services/analytics/service";

/**
 * Mục tiêu mặc định và khoảng "gần đạt" (tính bằng điểm). Giữ khớp với TARGETS ở
 * app/services/v1/analytics/executive.py của backend để trang tổng quan và trang chi tiết tô cùng màu.
 */
export const TARGETS = {
  sla_compliance: { goal: 90, band: 10, unit: "%" as const },
  answer_rate: { goal: 90, band: 10, unit: "%" as const },
  csat_rate: { goal: 85, band: 10, unit: "%" as const },
  avg_score: { goal: 4.2, band: 0.5, unit: "stars" as const },
};

export type TargetKey = keyof typeof TARGETS;

export function statusOf(
  key: TargetKey,
  value: number | null | undefined,
): ScorecardStatus {
  if (value === null || value === undefined) return null;
  const { goal, band } = TARGETS[key];
  if (value >= goal) return "good";
  return value >= goal - band ? "warn" : "bad";
}

export function targetText(key: TargetKey): string {
  const { goal, unit } = TARGETS[key];
  return unit === "%"
    ? tr("Mục tiêu từ {goal}%", { goal: asText(goal) })
    : tr("Mục tiêu từ {goal}/5", { goal: asText(goal) });
}
