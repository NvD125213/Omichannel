"use client";


import { useLocale } from "@/contexts/locale-context";
import { ConversationGroupedCharts } from "@/features/dashboard2/components/conversation-charts/conversation-report";
import { ConversationTrafficHeatmapChart } from "@/features/dashboard2/components/dashboard-charts/conversation-traffic-heatmap-chart";
import { ResolutionTrafficHeatmapChart } from "@/features/dashboard2/components/dashboard-charts/resolution-traffic-heatmap-chart";
import { ReportPage } from "@/features/reports/report-page";

export default function ConversationReportPage() {
  const { tx: i18n } = useLocale();
  return (
    <ReportPage
      title={i18n("Báo cáo hội thoại")}
      description={i18n("Lưu lượng theo giờ, khối lượng hội thoại, tin nhắn và thời gian xử lý.")}
    >
      {({ since, until }) => (
        <div className="space-y-8">
          <div className="grid gap-5 lg:grid-cols-2 lg:items-stretch">
            <ConversationTrafficHeatmapChart
              key={`traffic-${since}-${until}`}
              since={since}
              until={until}
            />
            <ResolutionTrafficHeatmapChart
              key={`resolution-${since}-${until}`}
              since={since}
              until={until}
            />
          </div>
          <ConversationGroupedCharts />
        </div>
      )}
    </ReportPage>
  );
}
