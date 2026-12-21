"use client";



import { asText } from "@/lib/i18n/translate";
import { useLocale } from "@/contexts/locale-context";
import { ArrowUpRight, ChevronDown, CircleCheck, Info, OctagonAlert, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { ALERT_LINKS } from "@/features/analytics/lib/labels";
import { cn } from "@/lib/utils";
import type { AlertSeverity, AnalyticsAlert } from "@/services/analytics/service";
import { Panel } from "./panel";

const SEVERITY = {
  critical: { label: "Nghiêm trọng", Icon: OctagonAlert, color: "var(--viz-status-critical)" },
  warning: { label: "Cảnh báo", Icon: TriangleAlert, color: "var(--viz-status-warning)" },
  info: { label: "Lưu ý", Icon: Info, color: "var(--viz-1)" },
} as const;

const ORDER: AlertSeverity[] = ["critical", "warning", "info"];
/** Hiện ngay chừng này mục, phần còn lại nằm sau nút "Xem thêm" để danh sách không dài lê thê. */
const VISIBLE = 5;

/** Việc cần xử lý, xếp theo mức độ. Mỗi mục có biểu tượng, chữ và lối đi tới nơi xử lý. */
export function AlertList({
  alerts,
  className,
}: {
  alerts: AnalyticsAlert[];
  className?: string;
}) {
  const { tx: i18n } = useLocale();
  const [expanded, setExpanded] = useState(false);
  const shown = expanded ? alerts : alerts.slice(0, VISIBLE);
  const hidden = alerts.length - shown.length;
  const counts = ORDER.map((severity) => ({
    severity,
    count: alerts.filter((alert) => alert.severity === severity).length,
  })).filter((entry) => entry.count > 0);

  return (
    <Panel
      title={i18n("Cần xử lý")}
      description={i18n("Tính theo số liệu hiện tại và kỳ đang xem, xếp theo mức độ.")}
      className={className}
      actions={
        counts.length > 0 && (
          <ul className="text-muted-foreground hidden items-center gap-3 text-xs sm:flex">
            {counts.map(({ severity, count }) => (
              <li key={severity} className="flex items-center gap-1">
                <span
                  aria-hidden
                  className="size-2 rounded-full"
                  style={{ backgroundColor: SEVERITY[severity].color }}
                />
                {i18n("{count} {label}", {
                  count: asText(count),
                  label: asText(i18n(SEVERITY[severity].label).toLowerCase()),
                })}
              </li>
            ))}
          </ul>
        )
      }
    >
      {alerts.length === 0 ? (
        <div className="flex flex-col items-center gap-2 py-8 text-center">
          <CircleCheck
            className="size-8"
            style={{ color: "var(--viz-status-good)" }}
            aria-hidden
          />
          <p className="text-sm font-medium">{i18n("Không có gì cần xử lý gấp")}</p>
          <p className="text-muted-foreground max-w-sm text-xs">
            {i18n("Mọi chỉ số đang nằm trong ngưỡng cảnh báo. Hệ thống sẽ nêu ở đây khi có ticket quá hạn, cuộc gọi nhỡ chưa gọi lại hay hạn mức sắp hết.")}
          </p>
        </div>
      ) : (
        <ul className="divide-y">
          {shown.map((alert) => {
            const { Icon, color, label } = SEVERITY[alert.severity];
            const link = ALERT_LINKS[alert.area];
            return (
              <li key={alert.key} className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
                <Icon className="mt-0.5 size-4 shrink-0" style={{ color }} aria-hidden />
                <div className="min-w-0 flex-1">
                  <p className="text-sm leading-snug font-medium">
                    <span className="sr-only">{i18n(label)}: </span>
                    {i18n(alert.title)}
                  </p>
                  <p className="text-muted-foreground mt-0.5 text-xs leading-relaxed">
                    {alert.detail}
                  </p>
                </div>
                <Link
                  href={link.href}
                  className={cn(
                    "text-muted-foreground hover:text-foreground focus-visible:ring-ring relative inline-flex shrink-0 items-center gap-0.5 rounded-sm text-xs outline-none focus-visible:ring-2",
                    // Vùng chạm cao ~40px (chữ chỉ cao 16px) mà không làm giãn dòng
                    "before:absolute before:-inset-x-2 before:-inset-y-3 before:content-['']",
                  )}
                  aria-label={`${i18n(link.label)}: ${i18n(alert.title)}`}
                >
                  {i18n("Xem")}
                  <ArrowUpRight className="size-3.5" aria-hidden />
                </Link>
              </li>
            );
          })}
        </ul>
      )}
      {alerts.length > VISIBLE && (
        <button
          type="button"
          onClick={() => setExpanded((value) => !value)}
          aria-expanded={expanded}
          className="text-muted-foreground hover:text-foreground focus-visible:ring-ring mt-3 inline-flex items-center gap-1 rounded-sm text-xs font-medium outline-none focus-visible:ring-2"
        >
          <ChevronDown
            className={cn("size-3.5 transition-transform", expanded && "rotate-180")}
            aria-hidden
          />
          {expanded ? i18n("Thu gọn") : i18n("Xem thêm {hidden} mục", { hidden: asText(hidden) })}
        </button>
      )}
    </Panel>
  );
}
