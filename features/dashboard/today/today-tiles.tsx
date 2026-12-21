"use client";

import { useLocale } from "@/contexts/locale-context";
import type { TodayData, TodayTier } from "@/services/dashboard/service";
import { InfoHint } from "@/features/analytics/components/kit/info-hint";
import { cn } from "@/lib/utils";
import { countLabel, TIER_ORDER, TIERS } from "./today-meta";

/** Phần đếm theo nguồn của mỗi mức, đã bỏ số 0 ("2 hội thoại · 1 cuộc gọi nhỡ") */
function breakdown(
  tier: TodayTier,
  data: TodayData,
  locale: "vi" | "en",
  t: (message: string, vars?: Record<string, string>) => string,
): string {
  const { tasks, tickets, calls, conversations, leads } = data.counts;
  const parts: (string | null)[] = [];
  const add = (count: number | null | undefined, vi: string, enOne: string, enMany: string) =>
    parts.push(count ? countLabel(locale, count, vi, enOne, enMany) : null);
  if (tier === "waiting") {
    add(conversations?.waiting, "{n} hội thoại", "{n} chat", "{n} chats");
    add(calls?.outstanding, "{n} cuộc gọi nhỡ", "{n} missed call", "{n} missed calls");
  } else if (tier === "overdue") {
    add(tasks?.overdue, "{n} công việc", "{n} task", "{n} tasks");
    add(tickets?.overdue, "{n} ticket", "{n} ticket", "{n} tickets");
  } else if (tier === "soon") {
    add(tasks?.soon, "{n} công việc", "{n} task", "{n} tasks");
    add(tickets?.at_risk, "{n} ticket", "{n} ticket", "{n} tickets");
    add(leads?.fresh, "{n} lead mới", "{n} new lead", "{n} new leads");
  } else {
    add(tasks?.today, "{n} công việc", "{n} task", "{n} tasks");
    add(tickets?.other, "{n} ticket", "{n} ticket", "{n} tickets");
    add(leads?.older, "{n} lead", "{n} lead", "{n} leads");
  }
  const text = parts.filter(Boolean).join(" · ");
  if (text) return text;
  return tier === "waiting" ? t("Không có khách nào đang chờ") : t("Không có");
}

/**
 * Bốn thẻ mức độ gấp. Bấm một thẻ để chỉ xem mức đó trong danh sách, bấm lần nữa để bỏ lọc.
 * Số 0 hiện mờ, không tô màu: màu chỉ xuất hiện khi thật sự có việc.
 */
export function TodayTiles({
  data,
  selected,
  onSelect,
}: {
  data: TodayData;
  selected: TodayTier | null;
  onSelect: (tier: TodayTier | null) => void;
}) {
  const { t, locale } = useLocale();
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {TIER_ORDER.map((tier) => {
        const meta = TIERS[tier];
        const value = data.tiers[tier];
        const active = selected === tier;
        const hasValue = value > 0;
        const Icon = meta.icon;
        const sampled =
          tier === "waiting" && data.counts.conversations?.sampled;
        return (
          <div key={tier} className="relative min-w-0">
            <button
              type="button"
              aria-pressed={active}
              onClick={() => onSelect(active ? null : tier)}
              className={cn(
                "bg-card focus-visible:ring-ring/60 flex h-full w-full min-w-0 flex-col gap-1.5 rounded-xl border p-4 text-left shadow-xs transition-[box-shadow,background-color] outline-none focus-visible:ring-2",
                "hover:bg-muted/40",
                active && "ring-2",
              )}
              style={{
                borderTopWidth: hasValue ? 3 : 1,
                borderTopColor: hasValue ? meta.accent : undefined,
                ...(active
                  ? { ["--tw-ring-color" as string]: meta.accent }
                  : null),
              }}
            >
              <span className="text-muted-foreground block pr-6 text-sm leading-snug">
                <Icon
                  className="me-1.5 inline size-4 align-[-0.15em]"
                  style={{ color: hasValue ? meta.text : undefined }}
                  aria-hidden
                />
                {t(meta.label)}
              </span>
              <span
                className={cn(
                  "text-3xl font-semibold tracking-tight",
                  !hasValue && "text-muted-foreground",
                )}
              >
                {value}
                {sampled && value > 0 ? "+" : ""}
              </span>
              <span className="text-muted-foreground line-clamp-2 text-xs leading-snug">
                {breakdown(tier, data, locale, t)}
              </span>
            </button>
            {/* Anh em của nút lọc, không lồng trong nó: nút không được chứa nút */}
            <InfoHint
              label={t("Cách tính: {label}", { label: t(meta.label) })}
              className="absolute top-3 right-3"
            >
              {t(meta.hint)}
            </InfoHint>
          </div>
        );
      })}
    </div>
  );
}
