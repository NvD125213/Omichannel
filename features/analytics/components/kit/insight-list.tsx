import { TrendingDown, TrendingUp } from "lucide-react";
import {
  formatByUnit,
  formatNumber,
} from "@/features/analytics/lib/format";
import { SCORECARD_LABELS } from "@/features/analytics/lib/labels";
import type { AnalyticsInsight } from "@/services/analytics/service";
import { Panel } from "./panel";

function sentence(insight: AnalyticsInsight) {
  const label = SCORECARD_LABELS[insight.key] ?? insight.key;
  const rose = insight.change > 0;
  const size =
    insight.unit === "%"
      ? `${formatNumber(Math.abs(insight.change), 1)} điểm`
      : insight.unit === "stars"
        ? `${formatNumber(Math.abs(insight.change), 2)} sao`
        : insight.change_pct !== null
          ? `${formatNumber(Math.abs(insight.change_pct), 1)}%`
          : formatNumber(Math.abs(insight.change));
  return {
    headline: `${label} ${rose ? "tăng" : "giảm"} ${size}`,
    detail: `${formatByUnit(insight.previous, insight.unit)} → ${formatByUnit(insight.value, insight.unit)}`,
  };
}

/** Những chỉ số đổi nhiều nhất so với kỳ trước, kèm đánh giá tốt hay xấu. */
export function InsightList({ insights }: { insights: AnalyticsInsight[] }) {
  return (
    <Panel
      title="Điểm đáng chú ý"
      description="Thay đổi lớn nhất so với kỳ trước. Bỏ qua các chỉ số có quá ít mẫu."
    >
      {insights.length === 0 ? (
        <p className="text-muted-foreground py-6 text-center text-sm">
          Chưa có thay đổi nào đủ lớn để nêu.
        </p>
      ) : (
        <ul className="divide-y">
          {insights.map((insight) => {
            const { headline, detail } = sentence(insight);
            const Icon = insight.change > 0 ? TrendingUp : TrendingDown;
            const good = insight.tone === "good";
            return (
              <li key={insight.key} className="flex items-start gap-3 py-2.5 first:pt-0 last:pb-0">
                <Icon
                  className="mt-0.5 size-4 shrink-0"
                  style={{ color: good ? "var(--viz-good-text)" : "var(--viz-bad-text)" }}
                  aria-hidden
                />
                <div className="min-w-0">
                  <p className="text-sm leading-snug font-medium">{headline}</p>
                  <p className="text-muted-foreground text-xs">
                    {detail} ·{" "}
                    <span
                      className="font-medium"
                      style={{ color: good ? "var(--viz-good-text)" : "var(--viz-bad-text)" }}
                    >
                      {good ? "Tín hiệu tốt" : "Cần theo dõi"}
                    </span>
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Panel>
  );
}
