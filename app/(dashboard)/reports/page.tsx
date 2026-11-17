"use client";


import { useLocale } from "@/contexts/locale-context";
import { PERMISSIONS } from "@/constants/permission";
import { ExecutiveOverview } from "@/features/analytics/components/executive/executive-overview";
import { AnalyticsPage } from "@/features/analytics/components/kit/analytics-page";

export default function ExecutiveReportPage() {
  const { tx: i18n } = useLocale();
  return (
    <AnalyticsPage
      title={i18n("Tổng quan điều hành")}
      description={i18n("Việc cần xử lý, chỉ số chính của ticket, cuộc gọi, khách hàng và AI chatbot, so với kỳ trước.")}
      permissions={[PERMISSIONS.VIEW_EXECUTIVE_REPORTS]}
    >
      {(range) => <ExecutiveOverview range={range} />}
    </AnalyticsPage>
  );
}
