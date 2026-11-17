"use client";

import { useLocale } from "@/contexts/locale-context";
import type { ReactNode } from "react";
import { formatNumber } from "@/features/analytics/lib/format";
import { cn } from "@/lib/utils";

export interface RankedItem {
  key: string;
  label: string;
  value: number;
  /** Thay cho giá trị đã định dạng, ví dụ "42,5%" */
  display?: string;
  /** Chú thích nhỏ cạnh giá trị, ví dụ "12% chuyển nhân viên" */
  note?: ReactNode;
  /** Màu riêng cho từng thanh (thang thứ tự); mặc định dùng một màu cho cả danh sách */
  color?: string;
  /** Chấm màu đứng trước nhãn (ví dụ màu thẻ tag) */
  swatch?: string;
}

/**
 * Các thanh ngang xếp hạng, cùng một đường gốc để so sánh chính xác.
 * Danh mục không có thứ tự dùng chung một màu; danh mục có thứ tự (tuổi ticket, số sao)
 * truyền `color` theo thang thứ tự. Giá trị nằm ở đầu thanh.
 */
export function RankedBars({
  items,
  formatValue = formatNumber,
  color = "var(--viz-1)",
  max,
  className,
}: {
  items: RankedItem[];
  formatValue?: (value: number) => string;
  color?: string;
  max?: number;
  className?: string;
}) {
  const { tx: i18n } = useLocale();
  const ceiling = max ?? Math.max(...items.map((item) => item.value), 0);

  return (
    <ul className={cn("space-y-3", className)}>
      {items.map((item) => {
        const width = ceiling > 0 ? (item.value / ceiling) * 100 : 0;
        return (
          <li key={item.key} className="space-y-1.5">
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="flex min-w-0 items-center gap-2" title={i18n(item.label)}>
                {item.swatch && (
                  <span
                    aria-hidden
                    className="size-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: item.swatch }}
                  />
                )}
                <span className="truncate">{i18n(item.label)}</span>
              </span>
              <span className="shrink-0 tabular-nums">
                <span className="font-semibold">{item.display ?? formatValue(item.value)}</span>
                {item.note && (
                  <span className="text-muted-foreground ml-1.5 text-xs">{item.note}</span>
                )}
              </span>
            </div>
            <div className="bg-muted h-2 rounded-r-[4px] rounded-l-sm">
              <div
                className="h-full min-w-px rounded-r-[4px]"
                style={{
                  width: `${Math.max(width, item.value > 0 ? 1.5 : 0)}%`,
                  backgroundColor: item.color ?? color,
                }}
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
