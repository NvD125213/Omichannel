"use client";

import { OperationsReportSection } from "@/features/dashboard2/components/operations-report";
import { ReportPage } from "@/features/reports/report-page";

export default function OperationsReportPage() {
  return (
    <ReportPage
      title="Báo cáo vận hành"
      description="Ticket, SLA, cuộc gọi và số liệu theo nhân viên. Xuất Excel theo khoảng ngày đã chọn."
    >
      {({ since, until }) => (
        <OperationsReportSection since={since} until={until} />
      )}
    </ReportPage>
  );
}
