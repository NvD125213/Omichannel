"use client";

import { ExecutiveOverview } from "@/features/analytics/components/executive/executive-overview";
import {
  AnalyticsPage,
  REPORT_PERMISSIONS,
} from "@/features/analytics/components/kit/analytics-page";

export default function ExecutiveReportPage() {
  return (
    <AnalyticsPage
      title="Tổng quan điều hành"
      description="Việc cần xử lý, chỉ số chính của ticket, cuộc gọi, khách hàng và AI chatbot, so với kỳ trước."
      permissions={REPORT_PERMISSIONS}
    >
      {(range) => <ExecutiveOverview range={range} />}
    </AnalyticsPage>
  );
}
