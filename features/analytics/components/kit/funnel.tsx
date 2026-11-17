"use client";

import { useLocale } from "@/contexts/locale-context";
import { formatNumber, formatPercent } from "@/features/analytics/lib/format";

export interface FunnelStep {
  key: string;
  label: string;
  count: number;
  /** Mô tả cách tính của bước */
  hint?: string;
}

const ORDINAL = [
  "var(--viz-ord-1)",
  "var(--viz-ord-2)",
  "var(--viz-ord-3)",
  "var(--viz-ord-4)",
  "var(--viz-ord-5)",
];

/**
 * Phễu theo thứ tự các bước: một hue, đậm dần theo bước. Phần trăm cạnh số đếm là tỷ lệ so với bước
 * trước, chỉ ghi khi số liệu nhất quán (bước sau không lớn hơn bước trước), lệch thì bỏ qua thay vì ghi số vô nghĩa.
 */
export function Funnel({ steps }: { steps: FunnelStep[] }) {
  const { tx: i18n } = useLocale();
  const top = Math.max(steps[0]?.count ?? 0, 1);

  return (
    <ol className="space-y-3">
      {steps.map((step, index) => {
        const previous = index > 0 ? steps[index - 1].count : null;
        const conversion =
          previous !== null && previous > 0 && step.count <= previous
            ? (step.count / previous) * 100
            : null;
        const width = (step.count / top) * 100;
        return (
          <li key={step.key} className="space-y-1.5">
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="min-w-0 truncate" title={i18n(step.hint) ?? i18n(step.label)}>
                {i18n(step.label)}
              </span>
              <span className="shrink-0 tabular-nums">
                <span className="font-semibold">{formatNumber(step.count)}</span>
                {conversion !== null && (
                  <span
                    className="text-muted-foreground ml-1.5 text-xs"
                    title={i18n("Tỷ lệ so với bước trước")}
                  >
                    {formatPercent(conversion, 0)}
                  </span>
                )}
              </span>
            </div>
            <div className="bg-muted h-3 rounded-r-[4px] rounded-l-sm">
              <div
                className="h-full min-w-px rounded-r-[4px]"
                style={{
                  width: `${Math.max(width, step.count > 0 ? 1.5 : 0)}%`,
                  backgroundColor: ORDINAL[Math.min(index, ORDINAL.length - 1)],
                }}
              />
            </div>
          </li>
        );
      })}
    </ol>
  );
}
