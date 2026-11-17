"use client";

import { Check, CircleAlert, Circle } from "lucide-react";
import Link from "next/link";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { useLocale } from "@/contexts/locale-context";
import { InfoHint } from "@/features/analytics/components/kit/info-hint";
import { Panel } from "@/features/analytics/components/kit/panel";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import type {
  AgendaEntry,
  TodayData,
  WeekDay,
  WorkloadRow,
} from "@/services/dashboard/service";
import { clock, countLabel, parseDay, weekdayLong, weekdayShort } from "./today-meta";

/** Giờ hiện tại, chỉ có sau khi mount để tránh lệch hydration giữa máy chủ và trình duyệt */
function useMinuteClock() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const timer = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(timer);
  }, []);
  return now;
}

// ─── Tiến độ ───────────────────────────────────────────────────────────────────

export function ProgressPanel({
  progress,
}: {
  progress: TodayData["progress"];
}) {
  const { done, remaining, total, pct } = progress;
  const { t } = useLocale();
  return (
    <Panel
      title={
        <span className="flex min-w-0 items-center gap-1">
          <span className="min-w-0 break-words">{t("Tiến độ hôm nay")}</span>
          <InfoHint label={t("Cách tính: tiến độ hôm nay")}>
            {t(
              "Số công việc và ticket đã xong hôm nay trên tổng việc phải xong trong ngày (đã xong cộng với việc quá hạn, sắp đến hạn và còn lại hôm nay). Hội thoại và cuộc gọi chờ không có mốc “xong” rõ ràng nên không tính vào.",
            )}
          </InfoHint>
        </span>
      }
    >
      {pct === null ? (
        <p className="text-muted-foreground text-sm text-pretty">
          {t("Chưa có công việc hoặc ticket nào cần xong hôm nay.")}
        </p>
      ) : (
        <div className="space-y-2">
          <div className="flex items-baseline justify-between gap-2">
            <p className="text-2xl font-semibold tracking-tight">
              {done}
              <span className="text-muted-foreground text-base font-medium">
                {t("/ {total} việc", { total: String(total) })}
              </span>
            </p>
            <p className="text-muted-foreground text-sm tabular-nums">{pct}%</p>
          </div>
          <div
            className="h-2 overflow-hidden rounded-full"
            style={{
              backgroundColor:
                "color-mix(in oklab, var(--viz-3) 18%, transparent)",
            }}
            role="progressbar"
            aria-label={t("Tiến độ hôm nay (thanh)")}
            aria-valuemin={0}
            aria-valuemax={total}
            aria-valuenow={done}
          >
            <div
              className="h-full rounded-full"
              style={{
                width: `${pct}%`,
                minWidth: done > 0 ? 4 : 0,
                backgroundColor: "var(--viz-3)",
              }}
            />
          </div>
          <p className="text-muted-foreground text-xs">
            {remaining === 0
              ? t("Đã xong hết việc trong ngày.")
              : t("Còn {n} việc cần xong.", { n: String(remaining) })}
          </p>
        </div>
      )}
    </Panel>
  );
}

// ─── Lịch hôm nay ──────────────────────────────────────────────────────────────

function AgendaRow({ entry }: { entry: AgendaEntry }) {
  const { tx: i18n } = useLocale();
  const { t } = useLocale();
  return (
    <li className="flex items-start gap-2.5">
      <span className="text-muted-foreground w-11 shrink-0 pt-0.5 text-xs tabular-nums">
        {clock(entry.at)}
      </span>
      <span className="mt-0.5 shrink-0" aria-hidden>
        {entry.done ? (
          <Check className="size-4" style={{ color: "var(--viz-3)" }} />
        ) : entry.overdue ? (
          <CircleAlert
            className="size-4"
            style={{ color: "var(--viz-bad-text)" }}
          />
        ) : (
          <Circle className="text-muted-foreground size-4" />
        )}
      </span>
      <Link
        href={entry.url}
        className={cn(
          "min-w-0 flex-1 text-sm leading-snug hover:underline",
          entry.done && "text-muted-foreground line-through",
        )}
      >
        <span className="line-clamp-2">{entry.title}</span>
        <span className="sr-only">
          {entry.done ? t(" (đã xong)") : entry.overdue ? t(" (quá hạn)") : ""}
        </span>
      </Link>
    </li>
  );
}

export function AgendaPanel({ agenda }: { agenda: AgendaEntry[] }) {
  const { t } = useLocale();
  const now = useMinuteClock();
  // Chèn mốc "Bây giờ" vào đúng chỗ trong dòng thời gian
  const nowIndex = now
    ? agenda.findIndex((entry) => new Date(entry.at).getTime() > now.getTime())
    : -1;
  const marker = now ? (nowIndex === -1 ? agenda.length : nowIndex) : -1;
  const ready = now !== null;
  const list = useRef<HTMLUListElement>(null);
  // Mở danh sách dài ở đúng chỗ "Bây giờ" thay vì đầu ngày
  useEffect(() => {
    const container = list.current;
    const mark = container?.querySelector<HTMLElement>("[data-now-marker]");
    if (container && mark) {
      container.scrollTop = Math.max(
        0,
        mark.offsetTop - container.clientHeight / 2,
      );
    }
  }, [ready]);
  const rows: ReactNode[] = [];
  agenda.forEach((entry, index) => {
    if (index === marker) rows.push(<NowMarker key="now" now={now} />);
    rows.push(<AgendaRow key={`${entry.kind}:${entry.id}`} entry={entry} />);
  });
  if (marker === agenda.length && agenda.length > 0)
    rows.push(<NowMarker key="now" now={now} />);
  return (
    <Panel
      title={t("Lịch hôm nay")}
      actions={
        <Link
          href="/tasks?layout=calendar&cal=day"
          className="text-primary shrink-0 text-xs font-medium hover:underline"
        >
          {t("Xem lịch")}
        </Link>
      }
    >
      {agenda.length === 0 ? (
        <p className="text-muted-foreground text-sm text-pretty">
          {t("Hôm nay chưa có việc hay hạn ticket nào đặt giờ.")}
        </p>
      ) : (
        <ul
          ref={list}
          className="relative max-h-80 space-y-3 overflow-y-auto pr-1"
        >
          {rows}
        </ul>
      )}
    </Panel>
  );
}

function NowMarker({ now }: { now: Date | null }) {
  const { t } = useLocale();
  if (!now) return null;
  return (
    <li
      data-now-marker
      className="flex items-center gap-2 text-xs font-medium"
      style={{ color: "var(--viz-bad-text)" }}
      aria-label={t("Bây giờ {time}", { time: clock(now) })}
    >
      <span className="w-11 shrink-0 tabular-nums">{clock(now)}</span>
      <span
        aria-hidden
        className="h-px flex-1"
        style={{ backgroundColor: "var(--viz-status-critical)" }}
      />
      <span>{t("Bây giờ")}</span>
    </li>
  );
}

// ─── 7 ngày tới ────────────────────────────────────────────────────────────────

function WeekBar({
  day,
  max,
  isToday,
}: {
  day: WeekDay;
  max: number;
  isToday: boolean;
}) {
  const { tx: i18n } = useLocale();
  const total = day.tasks + day.tickets;
  const { t, locale } = useLocale();
  const date = parseDay(day.date);
  const label = `${weekdayLong(date, locale)} ${date.getDate()}/${date.getMonth() + 1}`;
  const detail =
    total === 0
      ? t("không có việc nào đến hạn")
      : [
          day.tasks
            ? countLabel(locale, day.tasks, "{n} công việc", "{n} task", "{n} tasks")
            : null,
          day.tickets
            ? countLabel(locale, day.tickets, "{n} hạn ticket", "{n} ticket deadline", "{n} ticket deadlines")
            : null,
        ]
          .filter(Boolean)
          .join(", ");
  const height = max > 0 ? Math.max((total / max) * 100, total > 0 ? 8 : 0) : 0;
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Link
          href={`/tasks?layout=calendar&cal=day&date=${day.date}`}
          aria-label={`${label}: ${detail}`}
          className="focus-visible:ring-ring/60 group flex min-w-0 flex-1 flex-col items-center gap-1 rounded-md outline-none focus-visible:ring-2"
        >
          <span
            className={cn(
              "text-xs tabular-nums",
              total === 0 ? "text-muted-foreground" : "font-medium",
            )}
          >
            {total}
          </span>
          <span className="bg-muted/50 flex h-16 w-full max-w-9 items-end rounded-md">
            <span
              className="w-full rounded-t-md transition-opacity group-hover:opacity-80"
              style={{
                height: `${height}%`,
                backgroundColor: "var(--viz-1)",
                opacity: isToday ? 1 : 0.55,
              }}
            />
          </span>
          <span
            className={cn(
              "max-w-full text-center text-[10px] leading-tight",
              isToday ? "font-semibold" : "text-muted-foreground",
            )}
          >
            {isToday ? t("Nay") : weekdayShort(date, locale)}
          </span>
        </Link>
      </TooltipTrigger>
      <TooltipContent side="top">
        <span className="font-medium">{i18n(label)}</span>: {detail}
      </TooltipContent>
    </Tooltip>
  );
}

export function WeekPanel({ week }: { week: WeekDay[] }) {
  const { t } = useLocale();
  const max = Math.max(0, ...week.map((day) => day.tasks + day.tickets));
  return (
    <Panel
      title={
        <span className="flex min-w-0 items-center gap-1">
          <span className="min-w-0 break-words">{t("7 ngày tới")}</span>
          <InfoHint label={t("Cách tính: 7 ngày tới")}>
            {t(
              "Số công việc đang mở và ticket có hạn xử lý rơi vào từng ngày, để thấy ngày nào dồn việc và dời bớt. Việc quá hạn không nằm ở đây vì đã có ở mục Quá hạn.",
            )}
          </InfoHint>
        </span>
      }
    >
      {max === 0 ? (
        <p className="text-muted-foreground text-sm text-pretty">
          {t("Chưa có việc nào đến hạn trong 7 ngày tới.")}
        </p>
      ) : (
        <div className="flex items-end gap-1.5">
          {week.map((day, index) => (
            <WeekBar key={day.date} day={day} max={max} isToday={index === 0} />
          ))}
        </div>
      )}
    </Panel>
  );
}

// ─── Chưa có người nhận ────────────────────────────────────────────────────────

export function UnassignedPanel({
  unassigned,
}: {
  unassigned: NonNullable<TodayData["unassigned"]>;
}) {
  const { t } = useLocale();
  const rows = [
    {
      count: unassigned.tasks,
      label: "Công việc",
      href: "/tasks?view=unassigned",
    },
    { count: unassigned.leads, label: "Lead mới", href: "/lead?status=new" },
    { count: unassigned.tickets, label: "Ticket", href: "/tickets" },
    { count: unassigned.chats ?? 0, label: "Chat chờ nhận", href: "/chats" },
  ].filter((row) => row.count > 0);
  if (rows.length === 0) return null;
  return (
    <Panel
      title={t("Chưa có người nhận")}
      description={t("Việc chưa giao cho ai. Nhận việc để khách không phải chờ.")}
    >
      <ul className="space-y-1">
        {rows.map((row) => (
          <li key={row.label}>
            <Link
              href={row.href}
              className="hover:bg-muted flex items-center justify-between rounded-md px-2 py-1.5 text-sm"
            >
              <span className="min-w-0 break-words">{t(row.label)}</span>
              <span className="font-semibold tabular-nums">{row.count}</span>
            </Link>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

// ─── Khối lượng theo nhân viên (cả đội) ────────────────────────────────────────

export function WorkloadPanel({ rows }: { rows: WorkloadRow[] }) {
  const { t, locale } = useLocale();
  const totalOf = (row: WorkloadRow) => row.tasks + row.tickets;
  const overdueOf = (row: WorkloadRow) =>
    row.tasks_overdue + row.tickets_overdue;
  const max = Math.max(1, ...rows.map(totalOf));
  return (
    <Panel
      title={t("Khối lượng theo nhân viên")}
      description={t("Công việc và ticket đang mở của từng người, xếp theo số quá hạn.")}
      actions={
        <ul
          className="text-muted-foreground flex flex-wrap items-center gap-3 text-xs"
          aria-label={t("Chú thích")}
        >
          <li className="flex items-center gap-1.5">
            <span
              aria-hidden
              className="size-2 rounded-full"
              style={{ backgroundColor: "var(--viz-1)" }}
            />{" "}
            {t("Trong hạn")}
          </li>
          <li className="flex items-center gap-1.5">
            <span
              aria-hidden
              className="size-2 rounded-full"
              style={{ backgroundColor: "var(--viz-status-critical)" }}
            />{" "}
            {t("Quá hạn")}
          </li>
        </ul>
      }
    >
      {rows.length === 0 ? (
        <p className="text-muted-foreground text-sm text-pretty">
          {t("Chưa ai đang giữ việc nào.")}
        </p>
      ) : (
        <ul className="space-y-3">
          {rows.map((row) => {
            const total = totalOf(row);
            const overdue = overdueOf(row);
            return (
              <li key={row.id} className="space-y-1">
                <div className="flex items-baseline justify-between gap-2 text-sm">
                  <span className="min-w-0 truncate font-medium">
                    {row.name}
                  </span>
                  <span className="text-muted-foreground shrink-0 text-xs tabular-nums">
                    {countLabel(locale, total, "{n} việc", "{n} item", "{n} items")}
                    {overdue > 0 && (
                      <span
                        className="font-medium"
                        style={{ color: "var(--viz-bad-text)" }}
                      >
                        {" "}
                        · {t("{n} quá hạn", { n: String(overdue) })}
                      </span>
                    )}
                  </span>
                </div>
                <div
                  className="flex h-2 gap-0.5"
                  style={{ width: `${Math.max((total / max) * 100, 6)}%` }}
                  role="img"
                  aria-label={t("{name}: {total} việc đang mở, {overdue} quá hạn", {
                    name: row.name,
                    total: String(total),
                    overdue: String(overdue),
                  })}
                >
                  {total - overdue > 0 && (
                    <span
                      className="h-full rounded-full"
                      style={{
                        flexGrow: total - overdue,
                        backgroundColor: "var(--viz-1)",
                      }}
                    />
                  )}
                  {overdue > 0 && (
                    <span
                      className="h-full rounded-full"
                      style={{
                        flexGrow: overdue,
                        backgroundColor: "var(--viz-status-critical)",
                      }}
                    />
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Panel>
  );
}
