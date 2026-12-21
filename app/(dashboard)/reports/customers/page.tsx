"use client";


import { useLocale } from "@/contexts/locale-context";
import { PERMISSIONS } from "@/constants/permission";
import { CustomersReportView } from "@/features/analytics/components/customers/customers-report";
import { AnalyticsPage } from "@/features/analytics/components/kit/analytics-page";

export default function CustomersReportPage() {
  const { tx: i18n } = useLocale();
  return (
    <AnalyticsPage
      title={i18n("Báo cáo khách hàng")}
      description={i18n("Tăng trưởng, nguồn khách, khách quay lại, chuyển đổi lead và chất lượng dữ liệu. Dành cho quản trị viên.")}
      permissions={[PERMISSIONS.VIEW_CUSTOMER_REPORTS]}
    >
      {(range) => <CustomersReportView range={range} />}
    </AnalyticsPage>
  );
}
