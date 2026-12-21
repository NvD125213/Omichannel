"use client";


import { useLocale } from "@/contexts/locale-context";
import { PERMISSIONS } from "@/constants/permission";
import { CallsReportView } from "@/features/analytics/components/calls/calls-report";
import { AnalyticsPage } from "@/features/analytics/components/kit/analytics-page";

export default function CallsReportPage() {
  const { tx: i18n } = useLocale();
  return (
    <AnalyticsPage
      title={i18n("Báo cáo cuộc gọi")}
      description={i18n("Lưu lượng, tỷ lệ nghe máy, cuộc gọi nhỡ chưa gọi lại, giờ cao điểm và hiệu suất theo đầu số, nhân viên.")}
      permissions={[PERMISSIONS.VIEW_CALL_REPORTS]}
    >
      {(range) => <CallsReportView range={range} />}
    </AnalyticsPage>
  );
}
