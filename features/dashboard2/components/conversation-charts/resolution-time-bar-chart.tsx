"use client";


import { useLocale } from "@/contexts/locale-context";
import { TimeseriesBarChart } from "@/features/dashboard2/components/conversation-charts/timeseries-bar-chart";

export type ResolutionTimeBarChartProps = {
  since: number;
  until: number;
  className?: string;
};

export function ResolutionTimeBarChart({
  since,
  until,
  className,
}: ResolutionTimeBarChartProps) {
  const { tx: i18n } = useLocale();
  return (
    <TimeseriesBarChart
      since={since}
      until={until}
      metric="avg_resolution_time"
      title={i18n("Thời gian giải quyết")}
      description={i18n("ATTD trung bình theo thời gian")}
      seriesLabel="ATTD"
      valueKind="duration"
      emptyLabel="Chưa có dữ liệu thời gian giải quyết."
      className={className}
      color="var(--chart-5)"
    />
  );
}
