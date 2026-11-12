"use client";

import type { TodayData, TodayTier } from "@/services/dashboard/service";
import { InfoHint } from "@/features/analytics/components/kit/info-hint";
import { cn } from "@/lib/utils";
import { TIER_ORDER, TIERS } from "./today-meta";

/** Phần đếm theo nguồn của mỗi mức, đã bỏ số 0 ("2 hội thoại · 1 cuộc gọi nhỡ") */
function breakdown(tier: TodayTier, data: TodayData): string {
  const { tasks, tickets, calls, conversations, leads } = data.counts;
  const parts: (string | null)[] = [];
  const add = (count: number | null | undefined, label: string) =>
    parts.push(count ? `${count} ${label}` : null);
  if (tier === "waiting") {
    add(conversations?.waiting, "hội thoại");
    add(calls?.outstanding, "cuộc gọi nhỡ");
  } else if (tier === "overdue") {
    add(tasks?.overdue, "công việc");
    add(tickets?.overdue, "ticket");
  } else if (tier === "soon") {
    add(tasks?.soon, "công việc");
    add(tickets?.at_risk, "ticket");
    add(leads?.fresh, "lead mới");
  } else {
    add(tasks?.today, "công việc");
    add(tickets?.other, "ticket");
    add(leads?.older, "lead");
  }
  const text = parts.filter(Boolean).join(" · ");
  if (text) return text;
  return tier === "waiting" ? "Không có khách nào đang chờ" : "Không có";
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
              <span className="text-muted-foreground flex items-start gap-1.5 pr-6 text-sm">
                <Icon
                  className="mt-0.5 size-4 shrink-0"
                  style={{ color: hasValue ? meta.text : undefined }}
                  aria-hidden
                />
                <span className="min-w-0 leading-tight">{meta.label}</span>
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
              <span className="text-muted-foreground line-clamp-2 text-xs">
                {breakdown(tier, data)}
              </span>
            </button>
            {/* Anh em của nút lọc, không lồng trong nó: nút không được chứa nút */}
            <InfoHint
              label={`Cách tính: ${meta.label}`}
              className="absolute top-3 right-3"
            >
              {meta.hint}
            </InfoHint>
          </div>
        );
      })}
    </div>
  );
}
