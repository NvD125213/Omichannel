"use client";

import { useState } from "react";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { AiReportView } from "@/features/analytics/components/ai/ai-report";
import { AnalyticsPage } from "@/features/analytics/components/kit/analytics-page";

export default function AIDashboardPage() {
  const [includeTests, setIncludeTests] = useState(false);

  return (
    <AnalyticsPage
      title="Báo cáo AI chatbot"
      description="Hiệu quả của bot với khách thật, phễu chuyển đổi, câu bot chưa trả lời được, hạn mức và kho tri thức."
      scrollable
      toolbar={
        <div className="flex items-center gap-2">
          <Switch
            id="ai-include-tests"
            checked={includeTests}
            onCheckedChange={setIncludeTests}
          />
          <Label htmlFor="ai-include-tests" className="text-muted-foreground text-xs font-normal">
            Gồm phiên thử nghiệm
          </Label>
        </div>
      }
    >
      {(range) => <AiReportView range={range} includeTests={includeTests} />}
    </AnalyticsPage>
  );
}
