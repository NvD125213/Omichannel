"use client";


import { useLocale } from "@/contexts/locale-context";
import { PERMISSIONS } from "@/constants/permission";
import { AnalyticsPage } from "@/features/analytics/components/kit/analytics-page";
import { ZaloReportView } from "@/features/analytics/components/zalo/zalo-report";

export default function ZaloReportPage() {
  const { tx: i18n } = useLocale();
  return (
    <AnalyticsPage
      title={i18n("Báo cáo ZBS và ZCC")}
      description={i18n("Tin mẫu Zalo đã gửi, tỷ lệ thành công, chi phí, gửi qua chat hay SĐT; yêu cầu cấp quyền gọi và tỷ lệ khách đồng ý.")}
      permissions={[
        PERMISSIONS.VIEW_MESSAGING_REPORTS,
        PERMISSIONS.VIEW_ZALO_CAMPAIGNS,
        PERMISSIONS.SEND_ZALO_TEMPLATE,
        PERMISSIONS.SEND_ZALO_CALL_REQUEST,
      ]}
    >
      {(range) => <ZaloReportView range={range} />}
    </AnalyticsPage>
  );
}
