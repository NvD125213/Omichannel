"use client";

import { useAuth } from "@/contexts/auth-context";
import { CsatPanel } from "@/features/dashboard2/components/overview-report";
import { ReportPage } from "@/features/reports/report-page";

export default function CsatReportPage() {
  const { user } = useAuth();
  const tenantId = user?.tenant_id ?? "";

  return (
    <ReportPage
      title="Đánh giá CSAT"
      description="Mức độ hài lòng của khách sau hội thoại, theo từng kênh."
    >
      {({ since, until }) =>
        tenantId ? (
          <CsatPanel tenantId={tenantId} since={since} until={until} />
        ) : null
      }
    </ReportPage>
  );
}
