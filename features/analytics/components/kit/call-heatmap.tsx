"use client";



import { asText } from "@/lib/i18n/translate";
import { useLocale } from "@/contexts/locale-context";
import { useMemo, useState } from "react";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { formatNumber, formatPercent } from "@/features/analytics/lib/format";
import { WEEKDAY_SHORT } from "@/features/analytics/lib/labels";
import { cn } from "@/lib/utils";
import type { CallHeatCell } from "@/services/analytics/service";
import { ChartCard, type TableView } from "./chart-card";

const STEPS = 6;
const HOURS = Array.from({ length: 24 }, (_, hour) => hour);
type Measure = "total" | "missed";

const MEASURES: { key: Measure; label: string }[] = [
  { key: "total", label: "Cuộc gọi đến" },
  { key: "missed", label: "Cuộc gọi nhỡ" },
];

function hourLabel(hour: number) {
  return `${String(hour).padStart(2, "0")}:00`;
}

/**
 * Cuộc gọi theo thứ trong tuần và giờ trong ngày (giờ địa phương), để xếp ca và thấy khung giờ nhỡ nhiều.
 * Thang tuần tự một hue; ô không có cuộc gọi để trống thay vì tô bước nhạt nhất.
 */
export function CallHeatmap({ cells }: { cells: CallHeatCell[] }) {
  const { tx: i18n } = useLocale();
  const [measure, setMeasure] = useState<Measure>("total");

  const grid = useMemo(() => {
    const matrix = new Map<string, CallHeatCell>();
    for (const cell of cells) matrix.set(`${cell.dow}-${cell.hour}`, cell);
    return matrix;
  }, [cells]);

  const max = Math.max(...cells.map((cell) => cell[measure]), 0);
  const peaks = [...cells]
    .filter((cell) => cell[measure] > 0)
    .sort((a, b) => b[measure] - a[measure] || a.dow - b.dow || a.hour - b.hour)
    .slice(0, 3);

  const table: TableView = {
    columns: [
      { key: "day", label: "Thứ" },
      { key: "slot", label: "Khung giờ" },
      { key: "total", label: "Gọi đến", align: "right" },
      { key: "missed", label: "Nhỡ", align: "right" },
      { key: "rate", label: "Tỷ lệ nhỡ", align: "right" },
    ],
    rows: [...cells]
      .sort((a, b) => a.dow - b.dow || a.hour - b.hour)
      .map((cell) => ({
        day: WEEKDAY_SHORT[cell.dow - 1],
        slot: `${hourLabel(cell.hour)}–${hourLabel((cell.hour + 1) % 24)}`,
        total: cell.total,
        missed: cell.missed,
        rate: formatPercent(cell.total ? (cell.missed / cell.total) * 100 : null),
      })),
  };

  return (
    <ChartCard
      title={i18n("Giờ cao điểm")}
      description={i18n("Cuộc gọi đến theo thứ trong tuần và giờ trong ngày")}
      table={table}
      empty={cells.length === 0}
      emptyText={i18n("Chưa có cuộc gọi đến trong khoảng này")}
      actions={
        <div className="bg-muted flex rounded-lg p-0.5" role="group" aria-label={i18n("Chỉ số hiển thị")}>
          {MEASURES.map((item) => (
            <button
              key={item.key}
              type="button"
              aria-pressed={measure === item.key}
              onClick={() => setMeasure(item.key)}
              className={cn(
                "focus-visible:ring-ring rounded-md px-2.5 py-1 text-xs font-medium outline-none transition-colors focus-visible:ring-2",
                measure === item.key
                  ? "bg-background text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {i18n(item.label)}
            </button>
          ))}
        </div>
      }
    >
      <div className="space-y-3">
        <div className="overflow-x-auto pb-1">
          <div
            className="grid min-w-[600px] gap-[3px]"
            style={{ gridTemplateColumns: "28px repeat(24, minmax(0, 1fr))" }}
            role="img"
            aria-label={i18n("Bản đồ nhiệt cuộc gọi theo thứ và giờ. Xem dạng bảng để đọc từng ô.")}
          >
            {WEEKDAY_SHORT.map((day, dayIndex) => (
              <HeatRow
                key={day}
                day={day}
                dow={dayIndex + 1}
                grid={grid}
                measure={measure}
                max={max}
              />
            ))}
            <span />
            {HOURS.map((hour) => (
              <span
                key={hour}
                className="text-muted-foreground pt-1 text-center text-[10px] tabular-nums"
              >
                {hour % 3 === 0 ? String(hour).padStart(2, "0") : ""}
              </span>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="text-muted-foreground flex items-center gap-1.5">
            {i18n("Ít")}
            {Array.from({ length: STEPS }, (_, index) => (
              <span
                key={index}
                aria-hidden
                className="size-3 rounded-[3px]"
                style={{ backgroundColor: `var(--viz-seq-${index + 1})` }}
              />
            ))}
            {i18n("Nhiều")}
          </div>
          {peaks.length > 0 && (
            <p className="text-muted-foreground">
              {i18n("Cao điểm:")}{" "}
              {peaks.map((cell, index) => (
                <span key={`${cell.dow}-${cell.hour}`}>
                  {index > 0 && " · "}
                  <span className="text-foreground font-medium">
                    {WEEKDAY_SHORT[cell.dow - 1]} {hourLabel(cell.hour)}
                  </span>{" "}
                  ({formatNumber(cell[measure])})
                </span>
              ))}
            </p>
          )}
        </div>
      </div>
    </ChartCard>
  );
}

function HeatRow({
  day,
  dow,
  grid,
  measure,
  max,
}: {
  day: string;
  dow: number;
  grid: Map<string, CallHeatCell>;
  measure: Measure;
  max: number;
}) {
  const { tx: i18n } = useLocale();
  return (
    <>
      <span className="text-muted-foreground flex items-center text-[11px]">{day}</span>
      {HOURS.map((hour) => {
        const cell = grid.get(`${dow}-${hour}`);
        const value = cell?.[measure] ?? 0;
        if (!cell || value === 0) {
          return <span key={hour} className="bg-muted/60 h-6 rounded-[4px]" aria-hidden />;
        }
        const step = Math.min(STEPS, Math.max(1, Math.ceil((value / max) * STEPS)));
        const rate = cell.total ? (cell.missed / cell.total) * 100 : null;
        return (
          <Tooltip key={hour}>
            <TooltipTrigger asChild>
              <span
                className="h-6 rounded-[4px]"
                style={{ backgroundColor: `var(--viz-seq-${step})` }}
                aria-label={i18n("{day} {v1}: {total} cuộc đến, {missed} nhỡ", { day: asText(day), v1: asText(hourLabel(hour)), total: asText(cell.total), missed: asText(cell.missed) })}
              />
            </TooltipTrigger>
            <TooltipContent side="top" className="text-xs">
              <p className="font-semibold">
                {day}, {hourLabel(hour)}–{hourLabel((hour + 1) % 24)}
              </p>
              <p>
                {formatNumber(cell.total)} {i18n("cuộc đến ·")} {formatNumber(cell.missed)} {i18n("nhỡ")}
                {rate !== null && ` (${formatPercent(rate, 0)})`}
              </p>
            </TooltipContent>
          </Tooltip>
        );
      })}
    </>
  );
}
