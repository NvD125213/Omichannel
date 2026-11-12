"use client";

import { AgentsReportView } from "@/features/analytics/components/agents/agents-report";
import {
  AnalyticsPage,
  REPORT_PERMISSIONS,
} from "@/features/analytics/components/kit/analytics-page";

export default function AgentsReportPage() {
  return (
    <AnalyticsPage
      title="Bảng điểm nhân viên"
      description="Ticket, cuộc gọi, trò chuyện, CSAT và mức hoạt động của từng người trong một bảng."
      permissions={REPORT_PERMISSIONS}
    >
      {(range) => <AgentsReportView range={range} />}
    </AnalyticsPage>
  );
}
