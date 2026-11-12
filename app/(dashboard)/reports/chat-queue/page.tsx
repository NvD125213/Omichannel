"use client";

import { ChatQueueReportView } from "@/features/analytics/components/chat-queue/chat-queue-report";
import {
  AnalyticsPage,
  REPORT_PERMISSIONS,
} from "@/features/analytics/components/kit/analytics-page";

export default function ChatQueueReportPage() {
  return (
    <AnalyticsPage
      title="Báo cáo chia chat"
      description="Thời gian chờ nhận chat, chat bỏ cuộc, giao tự động, trả chat và độ công bằng giữa nhân viên."
      permissions={REPORT_PERMISSIONS}
    >
      {(range) => <ChatQueueReportView range={range} />}
    </AnalyticsPage>
  );
}
