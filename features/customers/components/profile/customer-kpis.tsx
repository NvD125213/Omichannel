"use client";



import { asText } from "@/lib/i18n/translate";
import { useLocale } from "@/contexts/locale-context";
import {
  Clock,
  MessageSquare,
  Phone,
  Star,
  Ticket,
  type LucideIcon,
} from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import type { CustomerSummary } from "@/services/customer/crm-service";
import { formatTalkTimeShort } from "./customer-kit";

const TONES = {
  violet: "bg-violet-500/15 text-violet-600 dark:text-violet-300",
  emerald: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-300",
  sky: "bg-sky-500/15 text-sky-600 dark:text-sky-300",
  amber: "bg-amber-500/15 text-amber-600 dark:text-amber-300",
  slate: "bg-muted text-muted-foreground",
} as const;

function StatTile({
  icon: Icon,
  tone,
  label,
  value,
  caption,
}: {
  icon: LucideIcon;
  tone: keyof typeof TONES;
  label: string;
  value: ReactNode;
  caption: ReactNode;
}) {
  const { tx: i18n } = useLocale();
  return (
    <div className="bg-card flex min-w-0 items-start gap-3 rounded-xl border p-3.5">
      <span
        className={cn(
          "flex size-9 shrink-0 items-center justify-center rounded-lg",
          TONES[tone],
        )}
      >
        <Icon className="size-4" />
      </span>
      <div className="min-w-0">
        <p className="text-muted-foreground text-xs">{i18n(label)}</p>
        <p className="text-xl leading-tight font-semibold tabular-nums">{value}</p>
        <p className="text-muted-foreground text-xs leading-snug">{i18n(caption)}</p>
      </div>
    </div>
  );
}

/** Số liệu tổng quan; nhóm nào người xem không có quyền thì không hiện. */
export function CustomerKpis({ summary }: { summary: CustomerSummary }) {
  const { tx: i18n } = useLocale();
  const hasTickets = summary.tickets !== undefined;
  const hasCalls = summary.calls !== undefined;
  const hasConversations = summary.conversations !== undefined;
  const csat = summary.csat;
  const missed = summary.missed_calls ?? 0;

  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
      {hasTickets && (
        <StatTile
          icon={Ticket}
          tone="violet"
          label="Ticket"
          value={summary.tickets}
          caption={
            <>
              <span
                className={cn(
                  (summary.open_tickets ?? 0) > 0 &&
                    "font-medium text-amber-600 dark:text-amber-400",
                )}
              >
                {summary.open_tickets ?? 0} {i18n("đang mở")}
              </span>
              {` · ${summary.resolved_tickets ?? 0} xong`}
            </>
          }
        />
      )}
      {hasCalls && (
        <StatTile
          icon={Phone}
          tone="emerald"
          label={i18n("Cuộc gọi")}
          value={summary.calls}
          caption={
            <>
              {i18n("{v0} đến · {v1} đi", { v0: asText(summary.inbound_calls ?? 0), v1: asText(summary.outbound_calls ?? 0) })}
              {missed > 0 && (
                <span className="font-medium text-rose-600 dark:text-rose-400">
                  {i18n(" · {missed} nhỡ", { missed: asText(missed) })}
                </span>
              )}
            </>
          }
        />
      )}
      {hasCalls && (
        <StatTile
          icon={Clock}
          tone="sky"
          label={i18n("Thời gian đàm thoại")}
          value={formatTalkTimeShort(summary.talk_seconds)}
          caption={i18n("Tổng các cuộc gọi")}
        />
      )}
      {hasConversations && (
        <StatTile
          icon={MessageSquare}
          tone="slate"
          label={i18n("Hội thoại")}
          value={summary.conversations}
          caption={i18n("Đã gắn với ticket")}
        />
      )}
      {hasConversations && (
        <StatTile
          icon={Star}
          tone="amber"
          label={i18n("Hài lòng (CSAT)")}
          value={csat ? `${csat.average.toFixed(1)}/5` : "—"}
          caption={csat ? i18n("{count} đánh giá", { count: asText(csat.count) }) : i18n("Chưa có đánh giá")}
        />
      )}
    </div>
  );
}
