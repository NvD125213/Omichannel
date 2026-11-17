"use client";



import { asText } from "@/lib/i18n/translate";
import { useLocale } from "@/contexts/locale-context";
import { Repeat2 } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { PERMISSIONS } from "@/constants/permission";
import { useAuth } from "@/contexts/auth-context";
import { GapToFaqDialog } from "@/features/ai-dashboard/components/gap-to-faq-dialog";
import { Panel } from "@/features/analytics/components/kit/panel";
import { RankedBars } from "@/features/analytics/components/kit/ranked-bars";
import { Fact } from "@/features/analytics/components/kit/segmented-bar";
import {
  formatDateTime,
  formatNumber,
  formatPercent,
} from "@/features/analytics/lib/format";
import { AI_GAP_REASONS, plainLabel } from "@/features/analytics/lib/labels";
import type { AiGaps } from "@/services/analytics/service";

/**
 * Những câu khách hỏi mà bot chưa trả lời được. Người quản lý tri thức có thể thêm FAQ ngay tại đây;
 * câu được bổ sung sẽ chuyển sang "đã xử lý" và biến mất khỏi danh sách.
 */
export function AiGapsPanel({
  gaps,
  graphId,
}: {
  gaps: AiGaps | null | undefined;
  graphId: string | undefined;
}) {
  const { tx: i18n } = useLocale();
  const { hasPermission } = useAuth();
  const canManage = hasPermission(PERMISSIONS.MANAGE_KG_RESOURCES) && Boolean(graphId);
  const [active, setActive] = useState<{ question_key: string; sample_question: string } | null>(null);

  return (
    <Panel
      title={i18n("Câu bot chưa trả lời được")}
      description={
        gaps
          ? i18n("Trong {days} ngày gần nhất. Bổ sung FAQ hoặc tài liệu để bot tự trả lời lần sau.", { days: asText(gaps.days) })
          : i18n("Bổ sung FAQ hoặc tài liệu để bot tự trả lời lần sau.")
      }
    >
      {!gaps ? (
        <p className="text-muted-foreground py-8 text-center text-sm">
          {i18n("Chưa lấy được dữ liệu từ hệ thống AI.")}
        </p>
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2">
            {gaps.top.length === 0 ? (
              <p className="text-muted-foreground py-8 text-center text-sm">
                {i18n("Không có câu nào đang chờ xử lý.")}
              </p>
            ) : (
              <ul className="divide-y">
                {gaps.top.map((gap) => (
                  <li key={gap.question_key} className="flex items-center gap-3 py-2.5 text-sm first:pt-0">
                    <Repeat2 className="text-muted-foreground size-4 shrink-0" aria-hidden />
                    <div className="min-w-0 flex-1">
                      <p className="truncate" title={gap.sample_question}>
                        {gap.sample_question}
                      </p>
                      <p className="text-muted-foreground text-xs">
                        {plainLabel(AI_GAP_REASONS, gap.reason)} {i18n("· lần cuối")} {formatDateTime(gap.last_seen)}
                      </p>
                    </div>
                    <span className="shrink-0 text-xs tabular-nums">{formatNumber(gap.count)} {i18n("lần")}</span>
                    {canManage && (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="h-7 shrink-0"
                        onClick={() => setActive(gap)}
                      >
                        {i18n("Thêm FAQ")}
                      </Button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="space-y-4 lg:border-l lg:pl-6">
            <dl className="space-y-1.5">
              <Fact label={i18n("Đang chờ xử lý")} value={formatNumber(gaps.open)} emphasis={gaps.open > 0} />
              <Fact label={i18n("Tổng lượt khách hỏi")} value={formatNumber(gaps.open_mentions)} />
              <Fact label={i18n("Đã bổ sung kiến thức")} value={formatNumber(gaps.resolved)} />
              <Fact label={i18n("Tỷ lệ đã xử lý")} value={formatPercent(gaps.closure_rate, 0)} />
            </dl>
            {gaps.by_reason.length > 0 && (
              <div className="border-t pt-3">
                <p className="text-muted-foreground mb-2 text-xs">{i18n("Lý do bot không trả lời được")}</p>
                <RankedBars
                  items={gaps.by_reason.map((row) => ({
                    key: row.reason,
                    label: plainLabel(AI_GAP_REASONS, row.reason),
                    value: row.count,
                  }))}
                />
              </div>
            )}
          </div>
        </div>
      )}
      {active && graphId && (
        <GapToFaqDialog graphId={graphId} gap={active} onClose={() => setActive(null)} />
      )}
    </Panel>
  );
}
