"use client";


import { useLocale } from "@/contexts/locale-context";
import { PERMISSIONS } from "@/constants/permission";
import { useAuth } from "@/contexts/auth-context";
import { CsatPanel } from "@/features/dashboard2/components/overview-report";
import { ReportPage } from "@/features/reports/report-page";

export default function CsatReportPage() {
  const { tx: i18n } = useLocale();
  const { user } = useAuth();
  const tenantId = user?.tenant_id ?? "";

  return (
    <ReportPage
      title={i18n("Đánh giá CSAT")}
      permissions={[PERMISSIONS.VIEW_CSAT_REPORTS]}
      description={i18n("Mức độ hài lòng của khách sau hội thoại, theo từng kênh.")}
    >
      {({ since, until }) =>
        tenantId ? (
          <CsatPanel tenantId={tenantId} since={since} until={until} />
        ) : null
      }
    </ReportPage>
  );
}
