"use client";



import { tr, asText } from "@/lib/i18n/translate";
import { useLocale } from "@/contexts/locale-context";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import type { Ticket, TicketSlaStatus } from "@/services/ticket/tickets/get-tickets";
import { parseApiDateTime } from "@/utils/convert-time";
import {
  formatStamp,
} from "@/features/customers/components/profile/customer-kit";
import { TicketSlaBadge } from "../../ticket-sla/components/ticket-sla-badge";

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** Cập nhật đồng hồ đếm ngược mà không cần tải lại dữ liệu. */
function useNow(intervalMs: number) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), intervalMs);
    return () => window.clearInterval(timer);
  }, [intervalMs]);
  return now;
}

function spanText(ms: number) {
  const total = Math.abs(ms);
  if (total < MINUTE) return tr("dưới 1 phút");
  const days = Math.floor(total / DAY);
  const hours = Math.floor((total % DAY) / HOUR);
  const minutes = Math.floor((total % HOUR) / MINUTE);
  if (days > 0) return hours > 0 ? tr("{days} ngày {hours} giờ", { days: asText(days), hours: asText(hours) }) : tr("{days} ngày", { days: asText(days) });
  if (hours > 0) return minutes > 0 ? tr("{hours} giờ {minutes} phút", { hours: asText(hours), minutes: asText(minutes) }) : tr("{hours} giờ", { hours: asText(hours) });
  return tr("{minutes} phút", { minutes: asText(minutes) });
}

const BAR_TONE: Record<TicketSlaStatus, string> = {
  on_track: "bg-emerald-500",
  at_risk: "bg-amber-500",
  breached: "bg-rose-500",
  met: "bg-emerald-500",
};

const TEXT_TONE: Record<TicketSlaStatus, string> = {
  on_track: "text-muted-foreground",
  at_risk: "text-amber-600 dark:text-amber-400",
  breached: "text-rose-600 dark:text-rose-400",
  met: "text-emerald-600 dark:text-emerald-400",
};

function Deadline({
  label,
  startedAt,
  dueAt,
  doneAt,
  status,
  now,
}: {
  label: string;
  startedAt: string;
  dueAt: string;
  doneAt: string | null;
  status: TicketSlaStatus | null;
  now: number;
}) {
  const { tx: i18n } = useLocale();
  const start = parseApiDateTime(startedAt).getTime();
  const due = parseApiDateTime(dueAt).getTime();
  const done = doneAt ? parseApiDateTime(doneAt).getTime() : null;
  const reference = done ?? now;
  const total = Math.max(due - start, 1);
  const percent = Math.min(100, Math.max(0, ((reference - start) / total) * 100));
  const tone = status ?? "on_track";

  let caption: string;
  if (done !== null) {
    caption =
      done <= due
        ? `Hoàn thành sớm ${spanText(due - done)}`
        : `Hoàn thành muộn ${spanText(done - due)}`;
  } else if (now > due) {
    caption = `Quá hạn ${spanText(now - due)}`;
  } else {
    caption = `Còn ${spanText(due - now)}`;
  }

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2 text-sm">
        <span className="font-medium">{i18n(label)}</span>
        <TicketSlaBadge status={status} compact />
      </div>
      <div
        role="progressbar"
        aria-label={i18n(label)}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(percent)}
        className="bg-muted h-1.5 overflow-hidden rounded-full"
      >
        <div
          className={cn("h-full rounded-full transition-all", BAR_TONE[tone])}
          style={{ width: `${percent}%` }}
        />
      </div>
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className={cn("font-medium", TEXT_TONE[tone])}>{i18n(caption)}</span>
        <span className="text-muted-foreground" title={i18n("Hạn chót")}>
          {formatStamp(dueAt)}
        </span>
      </div>
    </div>
  );
}

/** Đồng hồ SLA: phản hồi lần đầu và xử lý xong, kèm thời gian còn lại hoặc quá hạn. */
export function TicketSlaPanel({ ticket }: { ticket: Ticket }) {
  const { tx: i18n } = useLocale();
  const now = useNow(30_000);
  if (!ticket.sla_id || ticket.sla_status === null) return null;
  if (!ticket.first_response_due_at && !ticket.resolution_due_at) return null;

  return (
    <section className="space-y-4 rounded-lg border p-4">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold">{i18n("Thời hạn SLA")}</h3>
        {ticket.sla_name && (
          <span className="text-muted-foreground max-w-40 truncate text-xs">
            {ticket.sla_name}
          </span>
        )}
      </div>
      {ticket.first_response_due_at && (
        <Deadline
          label={i18n("Phản hồi lần đầu")}
          startedAt={ticket.created_at}
          dueAt={ticket.first_response_due_at}
          doneAt={ticket.first_responded_at}
          status={ticket.sla_response_status}
          now={now}
        />
      )}
      {ticket.resolution_due_at && (
        <Deadline
          label={i18n("Xử lý xong")}
          startedAt={ticket.created_at}
          dueAt={ticket.resolution_due_at}
          doneAt={ticket.resolved_at}
          status={ticket.sla_resolution_status}
          now={now}
        />
      )}
    </section>
  );
}
