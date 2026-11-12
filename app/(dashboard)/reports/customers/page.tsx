"use client";

import { CustomersReportView } from "@/features/analytics/components/customers/customers-report";
import {
  AnalyticsPage,
  REPORT_PERMISSIONS,
} from "@/features/analytics/components/kit/analytics-page";

export default function CustomersReportPage() {
  return (
    <AnalyticsPage
      title="Báo cáo khách hàng"
      description="Tăng trưởng, nguồn khách, khách quay lại, chuyển đổi lead và chất lượng dữ liệu. Dành cho quản trị viên."
      permissions={REPORT_PERMISSIONS}
    >
      {(range) => <CustomersReportView range={range} />}
    </AnalyticsPage>
  );
}
