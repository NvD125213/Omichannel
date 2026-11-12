"use client";

import { CallsReportView } from "@/features/analytics/components/calls/calls-report";
import {
  AnalyticsPage,
  REPORT_PERMISSIONS,
} from "@/features/analytics/components/kit/analytics-page";

export default function CallsReportPage() {
  return (
    <AnalyticsPage
      title="Báo cáo cuộc gọi"
      description="Lưu lượng, tỷ lệ nghe máy, cuộc gọi nhỡ chưa gọi lại, giờ cao điểm và hiệu suất theo đầu số, nhân viên."
      permissions={REPORT_PERMISSIONS}
    >
      {(range) => <CallsReportView range={range} />}
    </AnalyticsPage>
  );
}
