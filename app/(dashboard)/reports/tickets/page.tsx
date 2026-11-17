"use client";


import { useLocale } from "@/contexts/locale-context";
import { PERMISSIONS } from "@/constants/permission";
import { AnalyticsPage } from "@/features/analytics/components/kit/analytics-page";
import { TicketsReportView } from "@/features/analytics/components/tickets/tickets-report";

export default function TicketsReportPage() {
  const { tx: i18n } = useLocale();
  return (
    <AnalyticsPage
      title={i18n("Báo cáo ticket và SLA")}
      description={i18n("Khối lượng, tốc độ phản hồi và xử lý, tuân thủ SLA, tồn đọng và nút thắt của quy trình.")}
      permissions={[PERMISSIONS.VIEW_TICKET_REPORTS]}
    >
      {(range) => <TicketsReportView range={range} />}
    </AnalyticsPage>
  );
}
