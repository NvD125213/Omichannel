"use client";

import { useLocale } from "@/contexts/locale-context";
import { formatNumber, formatPercent } from "@/features/analytics/lib/format";
import { cn } from "@/lib/utils";

const ACCENT = "var(--viz-1)";
const WARNING = "var(--viz-status-warning)";
const CRITICAL = "var(--viz-status-critical)";

/**
 * Mức dùng so với hạn mức. Phần đã dùng mang màu theo mức độ (xanh, vàng, đỏ),
 * phần còn lại là bước nhạt hơn của cùng màu để thấy trạng thái trên cả thanh.
 */
export function Meter({
  label,
  used,
  limit,
  unit,
  formatValue = (value) => formatNumber(value),
  warnAt = 80,
  dangerAt = 100,
  className,
}: {
  label: string;
  used: number | null | undefined;
  /** null = không giới hạn */
  limit: number | null | undefined;
  unit?: string;
  formatValue?: (value: number) => string;
  warnAt?: number;
  dangerAt?: number;
  className?: string;
}) {
  const { tx: i18n } = useLocale();
  const hasLimit = typeof limit === "number" && limit > 0;
  const current = used ?? 0;
  const pct = hasLimit ? (current / (limit as number)) * 100 : null;
  const fill =
    pct === null || pct < warnAt ? ACCENT : pct < dangerAt ? WARNING : CRITICAL;
  const state =
    pct === null || pct < warnAt ? null : pct < dangerAt ? "Gần hết" : "Đã hết";

  return (
    <div className={cn("space-y-1.5", className)}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 text-sm">
        <span className="text-muted-foreground whitespace-nowrap">{i18n(label)}</span>
        <span className="ml-auto whitespace-nowrap tabular-nums">
          <span className="font-semibold">{used === null || used === undefined ? "—" : formatValue(current)}</span>
          {hasLimit ? (
            <span className="text-muted-foreground">
              {" "}
              / {formatValue(limit as number)}
              {unit ? ` ${unit}` : ""}
            </span>
          ) : (
            <span className="text-muted-foreground"> {unit ?? ""} {i18n("· không giới hạn")}</span>
          )}
        </span>
      </div>
      {hasLimit && (
        <>
          <div
            className="h-2 overflow-hidden rounded-full"
            style={{ backgroundColor: `color-mix(in oklab, ${fill} 18%, transparent)` }}
            role="meter"
            aria-label={i18n(label)}
            aria-valuemin={0}
            aria-valuemax={limit as number}
            aria-valuenow={Math.min(current, limit as number)}
          >
            <div
              className="h-full rounded-full"
              style={{
                width: `${Math.min(pct ?? 0, 100)}%`,
                minWidth: current > 0 ? 4 : 0,
                backgroundColor: fill,
              }}
            />
          </div>
          <p className="text-muted-foreground text-xs">
            {i18n("Đã dùng")} {formatPercent(pct, 1)}
            {state && <span className="text-foreground font-medium"> · {state}</span>}
          </p>
        </>
      )}
    </div>
  );
}
