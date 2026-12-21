"use client";


import { useLocale } from "@/contexts/locale-context";
import {
  Area,
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  XAxis,
  YAxis,
} from "recharts";
import {
  ChartContainer,
  ChartTooltip,
  type ChartConfig,
} from "@/components/ui/chart";
import {
  formatCompact,
  formatDay,
  formatDayLong,
  formatNumber,
} from "@/features/analytics/lib/format";
import { ChartCard, type LegendItem, type TableView } from "./chart-card";

/** Quá ngần này điểm thì cột mảnh quá, đường rõ hơn. */
export const SINGLE_BAR_LIMIT = 31;
/** Cột xếp chồng chịu được nhiều điểm hơn trước khi chuyển sang vùng tô xếp chồng. */
export const STACKED_BAR_LIMIT = 90;

export const singleMode = (points: number): "bar" | "line" =>
  points > SINGLE_BAR_LIMIT ? "line" : "bar";
export const stackedMode = (points: number): "bar" | "area" =>
  points > STACKED_BAR_LIMIT ? "area" : "bar";

export interface TrendSeries {
  key: string;
  label: string;
  /** Biến màu, ví dụ "var(--viz-1)" */
  color: string;
  type?: "bar" | "line" | "area";
  /** Các chuỗi cùng stackId xếp chồng lên nhau */
  stackId?: string;
}

interface TooltipItem {
  dataKey?: string | number;
  value?: number | string;
  color?: string;
}

function TrendTooltip({
  active,
  payload,
  label,
  series,
  formatValue,
}: {
  active?: boolean;
  payload?: ReadonlyArray<TooltipItem>;
  label?: string | number;
  series: TrendSeries[];
  formatValue: (value: number) => string;
}) {
  const { tx: i18n } = useLocale();
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-popover text-popover-foreground min-w-40 rounded-lg border px-3 py-2 text-xs shadow-md">
      <div className="text-muted-foreground mb-1.5">{formatDayLong(String(label))}</div>
      {payload.map((item) => {
        const meta = series.find((entry) => entry.key === item.dataKey);
        if (!meta) return null;
        return (
          <div key={meta.key} className="flex items-center gap-2 py-0.5">
            <span
              aria-hidden
              className="h-0.5 w-3 shrink-0 rounded-full"
              style={{ backgroundColor: meta.color }}
            />
            <span className="text-foreground font-semibold tabular-nums">
              {formatValue(Number(item.value ?? 0))}
            </span>
            <span className="text-muted-foreground">{i18n(meta.label)}</span>
          </div>
        );
      })}
    </div>
  );
}

/**
 * Biểu đồ theo ngày dùng chung: cột (có thể xếp chồng), đường, vùng tô.
 * Nét 2px, cột tối đa 24px bo 4px ở đầu, lưới mảnh, khe 2px giữa các đoạn xếp chồng.
 */
export function TrendChart({
  title,
  description,
  data,
  series,
  xKey = "date",
  height = 240,
  formatValue = formatNumber,
  tableFormat,
  emptyText,
  className,
}: {
  title: string;
  description?: string;
  data: readonly object[];
  series: TrendSeries[];
  xKey?: string;
  height?: number;
  formatValue?: (value: number) => string;
  /** Định dạng giá trị trong bảng; mặc định dùng formatValue */
  tableFormat?: (value: unknown) => string;
  emptyText?: string;
  className?: string;
}) {
  const { tx: i18n } = useLocale();
  const rows = data as Record<string, unknown>[];
  const config: ChartConfig = Object.fromEntries(
    series.map((entry) => [entry.key, { label: entry.label, color: entry.color }]),
  );
  const legend: LegendItem[] = series.map((entry) => ({
    label: entry.label,
    color: entry.color,
    kind: entry.type === "line" ? "line" : "rect",
  }));
  const table: TableView = {
    columns: [
      { key: xKey, label: "Ngày", format: (value) => formatDayLong(String(value)) },
      ...series.map((entry) => ({
        key: entry.key,
        label: entry.label,
        align: "right" as const,
        format: (value: unknown) =>
          tableFormat ? tableFormat(value) : formatValue(Number(value ?? 0)),
      })),
    ],
    rows,
  };
  const hasBars = series.some((entry) => (entry.type ?? "bar") === "bar");
  const lastOfStack = (entry: TrendSeries) => {
    if (!entry.stackId) return true;
    const sameStack = series.filter((item) => item.stackId === entry.stackId);
    return sameStack[sameStack.length - 1]?.key === entry.key;
  };
  const isEmpty =
    rows.length === 0 ||
    series.every((entry) => rows.every((row) => !Number(row[entry.key] ?? 0)));

  return (
    <ChartCard
      title={title}
      description={description}
      legend={legend}
      table={table}
      empty={isEmpty}
      emptyText={i18n(emptyText)}
      className={className}
    >
      <ChartContainer
        config={config}
        className="aspect-auto w-full"
        style={{ height }}
        aria-label={title}
      >
        <ComposedChart data={rows} margin={{ top: 8, right: 8, bottom: 0, left: 0 }} barGap={2}>
          <CartesianGrid vertical={false} stroke="var(--border)" />
          <XAxis
            dataKey={xKey}
            tickFormatter={formatDay}
            tickLine={false}
            axisLine={{ stroke: "var(--border)" }}
            tickMargin={8}
            minTickGap={28}
          />
          <YAxis
            width={44}
            allowDecimals={false}
            tickLine={false}
            axisLine={false}
            tickFormatter={(value: number) => formatCompact(value)}
          />
          <ChartTooltip
            cursor={
              hasBars
                ? { fill: "var(--muted)", opacity: 0.5 }
                : { stroke: "var(--border)", strokeWidth: 1 }
            }
            content={<TrendTooltip series={series} formatValue={formatValue} />}
          />
          {series
            .filter((entry) => entry.type === "area")
            .map((entry) => (
              <Area
                key={entry.key}
                dataKey={entry.key}
                type="linear"
                stroke={`var(--color-${entry.key})`}
                strokeWidth={2}
                fill={`var(--color-${entry.key})`}
                fillOpacity={entry.stackId ? 0.35 : 0.1}
                stackId={entry.stackId}
                activeDot={{ r: 4, stroke: "var(--card)", strokeWidth: 2 }}
                isAnimationActive={false}
              />
            ))}
          {series
            .filter((entry) => (entry.type ?? "bar") === "bar")
            .map((entry) => (
              <Bar
                key={entry.key}
                dataKey={entry.key}
                stackId={entry.stackId}
                fill={`var(--color-${entry.key})`}
                stroke={entry.stackId ? "var(--card)" : undefined}
                strokeWidth={entry.stackId ? 2 : 0}
                radius={lastOfStack(entry) ? [4, 4, 0, 0] : 0}
                maxBarSize={24}
                isAnimationActive={false}
              />
            ))}
          {series
            .filter((entry) => entry.type === "line")
            .map((entry) => (
              <Line
                key={entry.key}
                dataKey={entry.key}
                type="linear"
                stroke={`var(--color-${entry.key})`}
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 4, stroke: "var(--card)", strokeWidth: 2 }}
                isAnimationActive={false}
              />
            ))}
        </ComposedChart>
      </ChartContainer>
    </ChartCard>
  );
}
