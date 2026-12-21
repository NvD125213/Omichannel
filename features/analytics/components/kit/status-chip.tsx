"use client";

import { useLocale } from "@/contexts/locale-context";
import { CircleCheck, CircleX, TriangleAlert } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ScorecardStatus } from "@/services/analytics/service";

const STATUS = {
  good: { label: "Đạt mục tiêu", Icon: CircleCheck, color: "var(--viz-status-good)" },
  warn: { label: "Gần đạt", Icon: TriangleAlert, color: "var(--viz-status-warning)" },
  bad: { label: "Chưa đạt", Icon: CircleX, color: "var(--viz-status-critical)" },
} as const;

/** Trạng thái luôn có biểu tượng và chữ, màu chỉ là lớp phụ. */
export function StatusChip({
  status,
  labels,
  className,
}: {
  status: Exclude<ScorecardStatus, null>;
  /** Đổi chữ cho hợp ngữ cảnh, ví dụ hạn mức: "Còn nhiều / Gần hết / Đã hết" */
  labels?: Partial<Record<"good" | "warn" | "bad", string>>;
  className?: string;
}) {
  const { tx: i18n } = useLocale();
  const { Icon, color } = STATUS[status];
  const label = labels?.[status] ?? STATUS[status].label;
  return (
    <span
      className={cn(
        "text-foreground inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium",
        className,
      )}
    >
      <Icon className="size-3.5" style={{ color }} aria-hidden />
      {i18n(label)}
    </span>
  );
}
