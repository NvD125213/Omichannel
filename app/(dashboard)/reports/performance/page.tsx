"use client";


import { useLocale } from "@/contexts/locale-context";
import { GroupedSummaryTabs } from "@/features/dashboard2/components/grouped-summary-charts/grouped-summary-tabs";
import { ReportPage } from "@/features/reports/report-page";

export default function PerformanceReportPage() {
  const { tx: i18n } = useLocale();
  return (
    <ReportPage
      title={i18n("Hiệu suất nhân viên")}
      description={i18n("Thời gian xử lý và khối lượng hội thoại theo nhân viên, inbox, đội nhóm và nhãn.")}
    >
      <GroupedSummaryTabs />
    </ReportPage>
  );
}
