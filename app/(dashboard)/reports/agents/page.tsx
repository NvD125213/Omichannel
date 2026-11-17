"use client";


import { useLocale } from "@/contexts/locale-context";
import { PERMISSIONS } from "@/constants/permission";
import { AgentsReportView } from "@/features/analytics/components/agents/agents-report";
import { AnalyticsPage } from "@/features/analytics/components/kit/analytics-page";

export default function AgentsReportPage() {
  const { tx: i18n } = useLocale();
  return (
    <AnalyticsPage
      title={i18n("Bảng điểm nhân viên")}
      description={i18n("Ticket, cuộc gọi, trò chuyện, CSAT và mức hoạt động của từng người trong một bảng.")}
      permissions={[PERMISSIONS.VIEW_AGENT_REPORTS]}
    >
      {(range) => <AgentsReportView range={range} />}
    </AnalyticsPage>
  );
}
