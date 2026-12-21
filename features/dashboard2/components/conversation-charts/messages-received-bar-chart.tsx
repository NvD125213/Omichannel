"use client";


import { useLocale } from "@/contexts/locale-context";
import { TimeseriesBarChart } from "@/features/dashboard2/components/conversation-charts/timeseries-bar-chart";

export type MessagesReceivedBarChartProps = {
  since: number;
  until: number;
  className?: string;
};

export function MessagesReceivedBarChart({
  since,
  until,
  className,
}: MessagesReceivedBarChartProps) {
  const { tx: i18n } = useLocale();
  return (
    <TimeseriesBarChart
      since={since}
      until={until}
      metric="incoming_messages_count"
      title={i18n("Tin nhắn đến")}
      description={i18n("Số tin nhắn nhận vào theo thời gian")}
      seriesLabel="Tin nhắn đến"
      emptyLabel="Chưa có tin nhắn đến trong khoảng thời gian này."
      className={className}
      color="var(--chart-3)"
    />
  );
}
