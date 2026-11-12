"use client";

import {
  AnalyticsPage,
  REPORT_PERMISSIONS,
} from "@/features/analytics/components/kit/analytics-page";
import { TicketsReportView } from "@/features/analytics/components/tickets/tickets-report";

export default function TicketsReportPage() {
  return (
    <AnalyticsPage
      title="Báo cáo ticket và SLA"
      description="Khối lượng, tốc độ phản hồi và xử lý, tuân thủ SLA, tồn đọng và nút thắt của quy trình."
      permissions={REPORT_PERMISSIONS}
    >
      {(range) => <TicketsReportView range={range} />}
    </AnalyticsPage>
  );
}
