"use client";

import { useLocale } from "@/contexts/locale-context";
import { formatNumber, formatPercent } from "@/features/analytics/lib/format";

export interface Segment {
  key: string;
  label: string;
  value: number;
  color: string;
}

/**
 * Một tổng thể chia thành vài phần, đọc nhanh bằng thanh mảnh. Thanh không có chữ,
 * con số nằm ở danh sách bên dưới. Khe 2px giữa các phần; phần bằng 0 không vẽ.
 */
export function SegmentedBar({
  segments,
  formatValue = formatNumber,
}: {
  segments: Segment[];
  formatValue?: (value: number) => string;
}) {
  const { tx: i18n } = useLocale();
  const total = segments.reduce((sum, segment) => sum + segment.value, 0);

  return (
    <div className="space-y-3">
      <div
        className="flex h-2 gap-0.5 overflow-hidden rounded-full"
        role="img"
        aria-label={segments
          .map((segment) => `${segment.label}: ${formatValue(segment.value)}`)
          .join(", ")}
      >
        {total === 0 ? (
          <div className="bg-muted flex-1" />
        ) : (
          segments
            .filter((segment) => segment.value > 0)
            .map((segment) => (
              <div
                key={segment.key}
                style={{ flex: segment.value, backgroundColor: segment.color }}
              />
            ))
        )}
      </div>
      <ul className="space-y-1.5 text-sm">
        {segments.map((segment) => (
          <li key={segment.key} className="flex items-center justify-between gap-3">
            <span className="flex min-w-0 items-center gap-2">
              <span
                aria-hidden
                className="size-2.5 shrink-0 rounded-[3px]"
                style={{ backgroundColor: segment.color }}
              />
              <span className="truncate">{i18n(segment.label)}</span>
            </span>
            <span className="shrink-0 tabular-nums">
              <span className="font-semibold">{formatValue(segment.value)}</span>
              <span className="text-muted-foreground ml-1.5 text-xs">
                {total > 0 ? formatPercent((segment.value / total) * 100, 0) : "—"}
              </span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Một dòng "nhãn … giá trị" dùng trong các khối tóm tắt. */
export function Fact({
  label,
  value,
  emphasis,
}: {
  label: string;
  value: string;
  /** Làm đậm khi con số cần chú ý */
  emphasis?: boolean;
}) {
  const { tx: i18n } = useLocale();
  return (
    <div className="flex items-baseline justify-between gap-3 text-sm">
      <dt className="text-muted-foreground">{i18n(label)}</dt>
      <dd className={emphasis ? "font-semibold tabular-nums" : "tabular-nums"}>{value}</dd>
    </div>
  );
}
