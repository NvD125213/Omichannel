"use client";


import { useLocale } from "@/contexts/locale-context";
import { TimeseriesBarChart } from "@/features/dashboard2/components/conversation-charts/timeseries-bar-chart";

export type MessagesSentBarChartProps = {
  since: number;
  until: number;
  className?: string;
};

export function MessagesSentBarChart({
  since,
  until,
  className,
}: MessagesSentBarChartProps) {
  const { tx: i18n } = useLocale();
  return (
    <TimeseriesBarChart
      since={since}
      until={until}
      metric="outgoing_messages_count"
      title={i18n("Tin nhắn đi")}
      description={i18n("Số tin nhắn gửi đi theo thời gian")}
      seriesLabel="Tin nhắn đi"
      emptyLabel="Chưa có tin nhắn đi trong khoảng thời gian này."
      className={className}
      color="var(--chart-2)"
    />
  );
}
