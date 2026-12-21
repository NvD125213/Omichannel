"use client";

import { useLocale } from "@/contexts/locale-context";
import { ArrowDown, ArrowUp, Minus } from "lucide-react";
import { cn } from "@/lib/utils";
import type { DeltaInfo, Tone } from "@/features/analytics/lib/format";

const TONE_COLOR: Record<Tone, string | undefined> = {
  good: "var(--viz-good-text)",
  bad: "var(--viz-bad-text)",
  neutral: undefined,
};

/**
 * Mức thay đổi so với kỳ trước. Màu theo hướng nhân với việc tăng là tốt hay xấu,
 * và luôn kèm mũi tên cùng dấu +/− nên không chỉ dựa vào màu.
 */
export function Delta({
  delta,
  suffix,
  className,
}: {
  delta: DeltaInfo | null;
  /** Ví dụ "so với kỳ trước" */
  suffix?: string;
  className?: string;
}) {
  const { tx: i18n } = useLocale();
  if (!delta) {
    return (
      <span className={cn("text-muted-foreground text-xs", className)}>
        {i18n("Chưa có kỳ trước để so sánh")}
      </span>
    );
  }
  const Icon =
    delta.direction === "up" ? ArrowUp : delta.direction === "down" ? ArrowDown : Minus;

  return (
    <span className={cn("inline-flex items-center gap-1 text-xs", className)}>
      <span
        className={cn(
          "inline-flex items-center gap-0.5 font-medium",
          delta.tone === "neutral" && "text-muted-foreground",
        )}
        style={{ color: TONE_COLOR[delta.tone] }}
      >
        <Icon className="size-3.5" strokeWidth={2.25} aria-hidden />
        {i18n(delta.text)}
      </span>
      {suffix && <span className="text-muted-foreground hidden sm:inline">{suffix}</span>}
    </span>
  );
}
