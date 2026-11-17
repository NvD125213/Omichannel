"use client";



import { asText } from "@/lib/i18n/translate";
import { useLocale } from "@/contexts/locale-context";
import {
  Clock,
  Mail,
  Phone,
  PhoneMissed,
  Star,
  Ticket,
  UserRoundPlus,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import {
  CopyValue,
  CustomerAvatar,
  CustomerTagList,
  formatDate,
  timeAgo,
} from "@/features/customers/components/profile/customer-kit";
import { formatObjectFieldValue } from "@/features/customers/components/object-field-input";
import { NoteCard } from "@/features/customers/components/profile/customer-notes";
import { CompactActivityList } from "@/features/customers/components/profile/customer-timeline";
import {
  TicketPriorityBadge,
  TicketStatusBadge,
} from "@/features/tickets/ticket-list/components/customer-ticket-list";
import { TicketSlaBadge } from "@/features/tickets/ticket-sla/components/ticket-sla-badge";
import { cn } from "@/lib/utils";
import type {
  CustomerBrief,
  CustomerSnapshot,
  OpenTicket,
  TimelineItem,
} from "@/services/customer/crm-service";
import { parseApiDateTime } from "@/utils/convert-time";

const MAX_TICKETS_SHOWN = 3;

/** Đồng hồ thời gian đàm thoại; nhận mốc epoch (softphone) hoặc chuỗi ISO (tổng đài). */
export function CallTimer({ since }: { since: number | string | null }) {
  const start =
    since === null
      ? null
      : typeof since === "number"
        ? since
        : parseApiDateTime(since).getTime();
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (start === null || Number.isNaN(start)) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [start]);

  if (start === null || Number.isNaN(start)) return null;
  const total = Math.max(0, Math.floor((now - start) / 1000));
  const hours = Math.floor(total / 3600);
  const minutes = String(Math.floor((total % 3600) / 60)).padStart(2, "0");
  const seconds = String(total % 60).padStart(2, "0");
  return (
    <span className="tabular-nums">
      {hours > 0 ? `${hours}:` : ""}
      {minutes}:{seconds}
    </span>
  );
}

const CHIP_TONES = {
  neutral: "bg-muted text-muted-foreground",
  amber: "bg-amber-500/15 text-amber-700 dark:text-amber-300",
  rose: "bg-rose-500/15 text-rose-700 dark:text-rose-300",
} as const;

function Chip({
  tone = "neutral",
  children,
}: {
  tone?: keyof typeof CHIP_TONES;
  children: ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium",
        CHIP_TONES[tone],
      )}
    >
      {children}
    </span>
  );
}

export function SectionTitle({
  children,
  action,
}: {
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="mb-2 flex items-center justify-between gap-2">
      <h4 className="text-muted-foreground text-xs font-medium">{children}</h4>
      {action}
    </div>
  );
}

/** Khách đã có trong hệ thống: danh tính, liên hệ, số liệu nhanh và vài trường nổi bật. */
export function KnownCustomer({
  customer,
  snapshot,
}: {
  customer: CustomerBrief;
  snapshot: CustomerSnapshot | null;
}) {
  const { tx: i18n } = useLocale();
  const summary = snapshot?.summary;
  const missed = summary?.missed_calls ?? 0;
  const open = summary?.open_tickets ?? 0;
  const csat = summary?.csat;

  return (
    <div className="space-y-3">
      <div className="flex items-start gap-3">
        <CustomerAvatar name={customer.name} className="size-11 text-base" />
        <div className="min-w-0 flex-1">
          <Link
            href={`/customers/${customer.id}`}
            className="block truncate text-base leading-tight font-semibold hover:underline"
            title={i18n("Mở hồ sơ khách hàng")}
          >
            {customer.name}
          </Link>
          {snapshot && (
            <p className="text-muted-foreground mt-0.5 text-xs">
              {i18n("Khách hàng từ")} {formatDate(snapshot.created_at)}
            </p>
          )}
          <CustomerTagList tags={snapshot?.tags ?? []} limit={4} className="mt-1.5" />
        </div>
      </div>

      {(customer.phone || customer.email) && (
        <div className="text-muted-foreground space-y-1 text-sm">
          {customer.phone && (
            <CopyValue
              value={customer.phone}
              label={i18n("số điện thoại")}
              icon={<Phone className="size-3.5 shrink-0" />}
            />
          )}
          {customer.email && (
            <div>
              <CopyValue
                value={customer.email}
                label="email"
                icon={<Mail className="size-3.5 shrink-0" />}
              />
            </div>
          )}
        </div>
      )}

      {summary && (
        <div className="flex flex-wrap gap-1.5">
          {summary.tickets !== undefined && (
            <Chip tone={open > 0 ? "amber" : "neutral"}>
              <Ticket className="size-3.5" />
              {i18n("{n} ticket", { n: asText(summary.tickets) })}{open > 0 ? i18n(" · {open} đang mở", { open: asText(open) }) : ""}
            </Chip>
          )}
          {summary.calls !== undefined && (
            <Chip>
              <Phone className="size-3.5" />
              {summary.calls} {i18n("cuộc gọi")}
            </Chip>
          )}
          {missed > 0 && (
            <Chip tone="rose">
              <PhoneMissed className="size-3.5" />
              {missed} {i18n("nhỡ")}
            </Chip>
          )}
          {csat && (
            <Chip tone="amber">
              <Star className="size-3.5 fill-current" />
              {csat.average.toFixed(1)}
            </Chip>
          )}
          {summary.last_interaction_at && (
            <Chip>
              <Clock className="size-3.5" />
              {i18n("Liên hệ")} {timeAgo(summary.last_interaction_at)}
            </Chip>
          )}
        </div>
      )}

      {(snapshot?.highlights.length ?? 0) > 0 && (
        <dl className="grid grid-cols-2 gap-x-4 gap-y-2 rounded-lg border p-2.5">
          {snapshot?.highlights.slice(0, 4).map(({ field, value }) => (
            <div key={field.key} className="min-w-0">
              <dt className="text-muted-foreground truncate text-[11px]">
                {i18n(field.label)}
              </dt>
              <dd className="truncate text-sm" title={formatObjectFieldValue(field, value)}>
                {formatObjectFieldValue(field, value)}
              </dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}

/** Số chưa có trong danh sách khách hàng. */
export function UnknownCaller({
  phone,
  ambiguousCount,
}: {
  phone: string;
  ambiguousCount: number;
}) {
  const { tx: i18n } = useLocale();
  return (
    <div className="flex items-start gap-3">
      <span className="bg-muted text-muted-foreground flex size-11 shrink-0 items-center justify-center rounded-full">
        <UserRoundPlus className="size-5" />
      </span>
      <div className="min-w-0">
        <p className="text-base leading-tight font-semibold tabular-nums">{phone}</p>
        <p className="text-muted-foreground mt-0.5 text-sm">
          {ambiguousCount > 0
            ? i18n("Có {ambiguousCount} khách hàng trùng số này, hãy chọn đúng khách.", { ambiguousCount: asText(ambiguousCount) })
            : i18n("Số này chưa có trong danh sách khách hàng.")}
        </p>
      </div>
    </div>
  );
}

/** Ticket đang mở của khách, kèm hạn SLA và người phụ trách. */
export function OpenTicketsSection({
  tickets,
  customerId,
  linkedTicketId,
}: {
  tickets: OpenTicket[];
  customerId: string | null;
  linkedTicketId: string | null;
}) {
  const { tx: i18n } = useLocale();
  if (tickets.length === 0) return null;
  const shown = tickets.slice(0, MAX_TICKETS_SHOWN);
  const hidden = tickets.length - shown.length;

  return (
    <section>
      <SectionTitle>{i18n("Ticket đang mở (")}{tickets.length})</SectionTitle>
      <ul className="space-y-1.5">
        {shown.map((ticket) => (
          <li key={ticket.id}>
            <Link
              href={`/tickets/${ticket.id}`}
              className={cn(
                "hover:bg-muted block space-y-1 rounded-lg border p-2.5 transition-colors",
                ticket.id === linkedTicketId && "border-primary/40 bg-primary/5",
              )}
            >
              <p className="flex items-baseline gap-1.5 text-sm font-medium">
                <span className="text-muted-foreground shrink-0 text-xs font-normal">
                  {ticket.code}
                </span>
                <span className="truncate">{ticket.title}</span>
              </p>
              <div className="flex flex-wrap items-center gap-1.5">
                <TicketStatusBadge status={ticket.status} />
                <TicketPriorityBadge priority={ticket.priority} />
                <TicketSlaBadge
                  status={ticket.sla_status}
                  dueAt={ticket.resolution_due_at}
                  compact
                />
                {ticket.id === linkedTicketId && (
                  <span className="text-primary text-[10px] font-medium">
                    {i18n("Gắn với cuộc gọi này")}
                  </span>
                )}
              </div>
              <p className="text-muted-foreground text-xs">
                {[
                  ticket.assigned_to_name
                    ? i18n("Phụ trách: {name}", { name: asText(ticket.assigned_to_name) })
                    : i18n("Chưa giao"),
                  i18n("tạo {when}", { when: asText(timeAgo(ticket.created_at)) }),
                ].join(" · ")}
              </p>
            </Link>
          </li>
        ))}
      </ul>
      {hidden > 0 && customerId && (
        <Link
          href={`/customers/${customerId}?tab=tickets`}
          className="text-primary mt-1.5 inline-block text-xs hover:underline"
        >
          {i18n("Xem thêm")} {i18n("{n} ticket", { n: asText(hidden) })}
        </Link>
      )}
    </section>
  );
}

export function RecentNotesSection({
  snapshot,
  customerId,
}: {
  snapshot: CustomerSnapshot | null;
  customerId: string;
}) {
  const { tx: i18n } = useLocale();
  const notes = snapshot?.recent_notes ?? [];
  if (notes.length === 0) return null;
  return (
    <section>
      <SectionTitle
        action={
          <Link
            href={`/customers/${customerId}?tab=notes`}
            className="text-primary text-xs hover:underline"
          >
            {i18n("Xem tất cả")}{snapshot?.summary.notes ? ` (${snapshot.summary.notes})` : ""}
          </Link>
        }
      >
        {i18n("Ghi chú gần đây")}
      </SectionTitle>
      <div className="space-y-1.5">
        {notes.map((note) => (
          <NoteCard key={note.id} note={note} customerId={customerId} compact />
        ))}
      </div>
    </section>
  );
}

export function RecentActivitySection({
  items,
  customerId,
  title,
}: {
  items: TimelineItem[];
  customerId: string | null;
  title: string;
}) {
  if (items.length === 0) return null;
  return (
    <section>
      <SectionTitle>{title}</SectionTitle>
      <CompactActivityList items={items} customerId={customerId ?? ""} />
    </section>
  );
}
