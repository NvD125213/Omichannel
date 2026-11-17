"use client";


import { asText } from "@/lib/i18n/translate";
import { useLocale } from "@/contexts/locale-context";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import type { DeltaInfo } from "@/features/analytics/lib/format";
import type { ScorecardStatus } from "@/services/analytics/service";
import { Delta } from "./delta";
import { InfoHint } from "./info-hint";
import { Sparkline } from "./sparkline";
import { StatusChip } from "./status-chip";

export interface StatTileProps {
  label: string;
  /** Giải thích cách tính, hiện khi rê chuột (hoặc chạm) vào biểu tượng thông tin */
  hint?: string;
  value: ReactNode;
  /** Chữ đi kèm giá trị, ví dụ "cuộc gọi" */
  suffix?: string;
  delta?: DeltaInfo | null;
  /** Mặc định "so với kỳ trước"; truyền null để ẩn */
  deltaLabel?: string | null;
  /** Ảnh chụp tại thời điểm xem thì không có kỳ trước để so sánh */
  hideDelta?: boolean;
  status?: ScorecardStatus;
  statusLabels?: Partial<Record<"good" | "warn" | "bad", string>>;
  /** Ví dụ "Mục tiêu từ 90%" */
  target?: string;
  spark?: number[];
  sparkColor?: string;
  sparkReduce?: "sum" | "mean";
  footnote?: ReactNode;
  /** Làm nổi thẻ cần chú ý (quá hạn, nhỡ chưa gọi lại...) bằng viền màu cam */
  attention?: boolean;
  className?: string;
}

/**
 * Thẻ một chỉ số: nhãn, giá trị, mức thay đổi, đường xu hướng.
 * Giá trị dùng chữ số tỉ lệ (không tabular-nums) vì là số lớn đứng một mình.
 */
export function StatTile({
  label,
  hint,
  value,
  suffix,
  delta,
  deltaLabel = "so với kỳ trước",
  hideDelta,
  status,
  statusLabels,
  target,
  spark,
  sparkColor,
  sparkReduce,
  footnote,
  attention,
  className,
}: StatTileProps) {
  const { tx: i18n } = useLocale();
  return (
    <div
      className={cn(
        "bg-card flex min-w-0 flex-col gap-2 rounded-xl border p-4 shadow-xs",
        attention && "border-[color:var(--viz-2)]",
        className,
      )}
    >
      <div className="text-muted-foreground flex items-start gap-1 text-sm leading-snug">
        <span className="line-clamp-2 min-w-0" title={i18n(label)}>
          {i18n(label)}
        </span>
        {i18n(hint) && (
          <InfoHint label={i18n("Cách tính: {label}", { label: asText(label) })} className="mt-0.5">
            {i18n(hint)}
          </InfoHint>
        )}
      </div>

      <div className="text-foreground flex flex-wrap items-baseline gap-x-1.5 text-2xl font-semibold tracking-tight sm:text-3xl">
        <span className="min-w-0">{value}</span>
        {suffix && (
          <span className="text-muted-foreground text-sm font-medium">{i18n(suffix)}</span>
        )}
      </div>

      {!hideDelta && (
        <Delta delta={delta ?? null} suffix={deltaLabel ? i18n(deltaLabel) : undefined} />
      )}
      {(status || target) && (
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          {status && <StatusChip status={status} labels={statusLabels} />}
          {target && <p className="text-muted-foreground text-xs">{i18n(target)}</p>}
        </div>
      )}
      {footnote && (
        <div className="text-muted-foreground text-xs">
          {typeof footnote === "string" ? i18n(footnote) : footnote}
        </div>
      )}

      {spark && spark.length > 1 && (
        <div className="mt-auto pt-1">
          <Sparkline
            values={spark}
            color={sparkColor}
            reduce={sparkReduce}
            label={i18n("Xu hướng {label}", { label: asText(label) })}
          />
        </div>
      )}
    </div>
  );
}
