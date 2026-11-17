"use client";


import { useLocale } from "@/contexts/locale-context";
import { ChatQueueReportView } from "@/features/analytics/components/chat-queue/chat-queue-report";
import {
  AnalyticsPage,
  REPORT_PERMISSIONS,
} from "@/features/analytics/components/kit/analytics-page";

export default function ChatQueueReportPage() {
  const { tx: i18n } = useLocale();
  return (
    <AnalyticsPage
      title={i18n("Báo cáo chia chat")}
      description={i18n("Thời gian chờ nhận chat, chat bỏ cuộc, giao tự động, trả chat và độ công bằng giữa nhân viên.")}
      permissions={REPORT_PERMISSIONS}
    >
      {(range) => <ChatQueueReportView range={range} />}
    </AnalyticsPage>
  );
}
