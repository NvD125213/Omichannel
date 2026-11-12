import type { ReactNode } from "react";
import { describeDelta } from "@/features/analytics/lib/format";
import type { Metric, ScorecardUnit } from "@/services/analytics/service";
import { StatTile, type StatTileProps } from "./stat-tile";
import { valueNode } from "./value";

/** Thẻ chỉ số dựng từ một `Metric` của API: tự định dạng giá trị và mức thay đổi theo đơn vị. */
export function MetricTile({
  metric,
  unit = null,
  format,
  ...rest
}: {
  metric: Metric;
  unit?: ScorecardUnit;
  /** Thay cho định dạng theo đơn vị, ví dụ để đổi phút sang "1 giờ 5 phút" */
  format?: (value: number | null) => ReactNode;
} & Omit<StatTileProps, "value" | "delta">) {
  return (
    <StatTile
      {...rest}
      value={format ? format(metric.value) : valueNode(metric.value, unit)}
      delta={describeDelta(metric, unit)}
    />
  );
}

/** Lưới thẻ: 2 cột trên điện thoại, 4 cột trên màn rộng. */
export function TileGrid({
  children,
  columns = 4,
}: {
  children: React.ReactNode;
  columns?: 3 | 4;
}) {
  return (
    <div
      className={
        columns === 3
          ? "grid grid-cols-2 gap-3 lg:grid-cols-3"
          : "grid grid-cols-2 gap-3 lg:grid-cols-4"
      }
    >
      {children}
    </div>
  );
}
