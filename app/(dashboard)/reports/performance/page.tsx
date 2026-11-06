"use client";

import { GroupedSummaryTabs } from "@/features/dashboard2/components/grouped-summary-charts/grouped-summary-tabs";
import { ReportPage } from "@/features/reports/report-page";

export default function PerformanceReportPage() {
  return (
    <ReportPage
      title="Hiệu suất nhân viên"
      description="Thời gian xử lý và khối lượng hội thoại theo nhân viên, inbox, đội nhóm và nhãn."
    >
      <GroupedSummaryTabs />
    </ReportPage>
  );
}
