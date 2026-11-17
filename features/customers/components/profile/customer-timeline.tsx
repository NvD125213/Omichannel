"use client";



import { asText } from "@/lib/i18n/translate";
import { useLocale } from "@/contexts/locale-context";
import {
  HeartHandshake,
  MessageSquare,
  Phone,
  PhoneIncoming,
  PhoneMissed,
  PhoneOutgoing,
  StickyNote,
  Ticket,
  TriangleAlert,
} from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import {
  TicketPriorityBadge,
  TicketStatusBadge,
} from "@/features/tickets/ticket-list/components/customer-ticket-list";
import { TicketSlaBadge } from "@/features/tickets/ticket-sla/components/ticket-sla-badge";
import { cn } from "@/lib/utils";
import type { TimelineItem } from "@/services/customer/crm-service";
import {
  CALL_STATUS_LABELS,
  channelLabel,
  dayKey,
  dayLabel,
  FAILED_CALL_STATUSES,
  formatCallDuration,
  formatClock,
  formatStamp,
  timeAgo,
} from "./customer-kit";
import { NoteCard } from "./customer-notes";

const CONVERSATION_STATUS: Record<string, string> = {
  open: "Đang mở",
  pending: "Chờ xử lý",
  resolved: "Đã xử lý",
  snoozed: "Tạm ẩn",
};

type Tone =
  | "ticket"
  | "call"
  | "callFailed"
  | "conversation"
  | "note"
  | "care";

const TONES: Record<Tone, string> = {
  ticket: "bg-violet-500/15 text-violet-600 dark:text-violet-300",
  call: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-300",
  callFailed: "bg-rose-500/15 text-rose-600 dark:text-rose-300",
  conversation: "bg-sky-500/15 text-sky-600 dark:text-sky-300",
  note: "bg-amber-500/15 text-amber-600 dark:text-amber-300",
  care: "bg-teal-500/15 text-teal-600 dark:text-teal-300",
};

function iconFor(item: TimelineItem): { Icon: typeof Phone; tone: Tone } {
  switch (item.kind) {
    case "ticket":
      return { Icon: Ticket, tone: "ticket" };
    case "conversation":
      return { Icon: MessageSquare, tone: "conversation" };
    case "note":
      return { Icon: StickyNote, tone: "note" };
    case "care":
      return { Icon: HeartHandshake, tone: "care" };
    case "call": {
      const failed = FAILED_CALL_STATUSES.has(item.data.status ?? "");
      const inbound = item.data.direction === "inbound";
      if (failed && inbound) return { Icon: PhoneMissed, tone: "callFailed" };
      return {
        Icon: inbound ? PhoneIncoming : PhoneOutgoing,
        tone: failed ? "callFailed" : "call",
      };
    }
  }
}

function Meta({ children }: { children: React.ReactNode }) {
  return <p className="text-muted-foreground text-xs">{children}</p>;
}

function dot(parts: (string | null | undefined | false)[]) {
  return parts.filter(Boolean).join(" · ");
}

function TicketBody({ item }: { item: Extract<TimelineItem, { kind: "ticket" }> }) {
  const { tx: i18n } = useLocale();
  const { data } = item;
  return (
    <div className="min-w-0 space-y-1">
      <Link
        href={`/tickets/${data.id}`}
        className="line-clamp-2 text-sm font-medium break-words hover:underline"
      >
        <span className="text-muted-foreground mr-1.5 text-xs font-normal">
          {data.code}
        </span>
        {data.title}
      </Link>
      <div className="flex flex-wrap items-center gap-1.5">
        <TicketStatusBadge status={data.status} />
        <TicketPriorityBadge priority={data.priority} />
        <TicketSlaBadge
          status={data.sla_status}
          dueAt={data.resolution_due_at}
          compact
        />
      </div>
      <Meta>{dot([data.assigned_to_name && i18n("Phụ trách: {name}", { name: asText(data.assigned_to_name) })])}</Meta>
    </div>
  );
}

function CallBody({
  item,
  compact,
}: {
  item: Extract<TimelineItem, { kind: "call" }>;
  compact?: boolean;
}) {
  const { tx: i18n } = useLocale();
  const { data } = item;
  const inbound = data.direction === "inbound";
  const status = data.status ?? "";
  const failed = FAILED_CALL_STATUSES.has(status);
  const seconds = data.billsec || data.duration;
  return (
    <div className="min-w-0 space-y-1">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <span className="text-sm font-medium">
          {inbound ? i18n("Cuộc gọi đến") : i18n("Cuộc gọi đi")}
          <span className="text-muted-foreground font-normal tabular-nums">
            {" "}
            · {data.phone_number}
          </span>
        </span>
        <Badge
          variant="outline"
          className={cn(
            "h-5 px-1.5 text-[10px]",
            failed &&
              "border-rose-500/40 bg-rose-500/10 text-rose-600 dark:text-rose-300",
          )}
        >
          {i18n(CALL_STATUS_LABELS[status]) ?? status ?? "—"}
        </Badge>
      </div>
      <Meta>
        {dot([
          seconds ? i18n("Đàm thoại {duration}", { duration: asText(formatCallDuration(seconds)) }) : null,
          data.agent_name && i18n("Nhân viên: {name}", { name: asText(data.agent_name) }),
          !compact && data.hotline && i18n("Hotline {hotline}", { hotline: asText(data.hotline) }),
        ]) || i18n("Chưa đàm thoại")}
      </Meta>
      {data.ticket_id && data.ticket_code && (
        <Link
          href={`/tickets/${data.ticket_id}`}
          className="text-primary inline-flex items-center gap-1 text-xs hover:underline"
        >
          <Ticket className="size-3" />
          {data.ticket_code}
        </Link>
      )}
      {!compact && data.recording_url && (
        <audio
          controls
          preload="none"
          src={data.recording_url}
          className="mt-1 h-8 w-full max-w-sm"
        >
          {i18n("Trình duyệt không hỗ trợ phát audio.")}
        </audio>
      )}
    </div>
  );
}

function CareBody({ item }: { item: Extract<TimelineItem, { kind: "care" }> }) {
  const { tx: i18n } = useLocale();
  const { data } = item;
  return (
    <div className="min-w-0 space-y-0.5">
      <p className="text-sm break-words">{data.text}</p>
      <Meta>{data.by_name ? i18n("Bởi {by_name}", { by_name: asText(data.by_name) }) : i18n("Hệ thống tự ghi")}</Meta>
    </div>
  );
}

function ConversationBody({
  item,
}: {
  item: Extract<TimelineItem, { kind: "conversation" }>;
}) {
  const { tx: i18n } = useLocale();
  const { data } = item;
  return (
    <div className="min-w-0 space-y-1">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <Link
          href={`/chats?conversation_id=${data.conversation_id}`}
          className="text-sm font-medium hover:underline"
        >
          {i18n("Hội thoại #")}{data.conversation_id}
        </Link>
        <Badge variant="secondary" className="h-5 px-1.5 text-[10px]">
          {channelLabel(data.channel)}
        </Badge>
        {data.status && (
          <Badge variant="outline" className="h-5 px-1.5 text-[10px]">
            {CONVERSATION_STATUS[data.status] ?? data.status}
          </Badge>
        )}
      </div>
      <Meta>
        {dot([data.contact_name, data.ticket_code]) || i18n("Chưa gắn ticket")}
      </Meta>
    </div>
  );
}

/** Một dòng hoạt động của khách hàng, dùng ở hồ sơ 360 và popup cuộc gọi. */
export function ActivityItem({
  item,
  customerId,
  compact,
  memberNames,
}: {
  item: TimelineItem;
  customerId: string;
  compact?: boolean;
  /** Hồ sơ công ty: tên đầu mối theo id, để mỗi dòng cho biết của ai */
  memberNames?: Record<string, string>;
}) {
  const { tx: i18n } = useLocale();
  const ownerId = "customer_id" in item.data ? item.data.customer_id : null;
  const owner = memberNames && ownerId ? memberNames[ownerId] : null;
  const { Icon, tone } = iconFor(item);
  const when = compact ? timeAgo(item.occurred_at) : formatClock(item.occurred_at);

  return (
    <li className="flex gap-3">
      <span
        className={cn(
          "flex shrink-0 items-center justify-center rounded-full",
          compact ? "mt-0.5 size-7" : "size-8",
          TONES[tone],
        )}
      >
        <Icon className={compact ? "size-3.5" : "size-4"} />
      </span>
      <div className="min-w-0 flex-1">
        {owner && (
          <p className="text-muted-foreground mb-0.5 text-[11px]">
            {i18n("Đầu mối:")} <span className="font-medium">{owner}</span>
          </p>
        )}
        {item.kind === "note" ? (
          <NoteCard note={item.data} customerId={customerId} compact={compact} />
        ) : (
          <div className="flex items-start justify-between gap-3">
            {item.kind === "ticket" && <TicketBody item={item} />}
            {item.kind === "call" && <CallBody item={item} compact={compact} />}
            {item.kind === "conversation" && <ConversationBody item={item} />}
            {item.kind === "care" && <CareBody item={item} />}
            {when && (
              <time
                dateTime={item.occurred_at ?? undefined}
                title={formatStamp(item.occurred_at)}
                className="text-muted-foreground shrink-0 pt-0.5 text-xs tabular-nums"
              >
                {when}
              </time>
            )}
          </div>
        )}
      </div>
    </li>
  );
}

/** Danh sách gọn không chia ngày, cho popup. */
export function CompactActivityList({
  items,
  customerId,
}: {
  items: TimelineItem[];
  customerId: string;
}) {
  return (
    <ol className="space-y-3">
      {items.map((item) => (
        <ActivityItem
          key={`${item.kind}-${item.id}`}
          item={item}
          customerId={customerId}
          compact
        />
      ))}
    </ol>
  );
}

function groupByDay(items: TimelineItem[]) {
  const groups: { key: string; label: string; items: TimelineItem[] }[] = [];
  for (const item of items) {
    const key = dayKey(item.occurred_at);
    const last = groups[groups.length - 1];
    if (last?.key === key) last.items.push(item);
    else groups.push({ key, label: dayLabel(item.occurred_at), items: [item] });
  }
  return groups;
}

/** Dòng thời gian đầy đủ, chia theo ngày. */
export function ActivityTimeline({
  items,
  customerId,
  partial,
  emptyText = "Chưa có hoạt động nào.",
  memberNames,
}: {
  items: TimelineItem[];
  customerId: string;
  partial?: boolean;
  emptyText?: string;
  memberNames?: Record<string, string>;
}) {
  const { tx: i18n } = useLocale();
  return (
    <div className="space-y-5">
      {partial && (
        <p className="text-muted-foreground flex items-center gap-2 text-sm">
          <TriangleAlert className="size-4 shrink-0" />
          {i18n("Chưa tải đủ hội thoại từ kênh chat, danh sách có thể thiếu.")}
        </p>
      )}
      {items.length === 0 ? (
        <p className="text-muted-foreground py-10 text-center text-sm">
          {i18n(emptyText)}
        </p>
      ) : (
        groupByDay(items).map((group) => (
          <section key={group.key} className="space-y-3">
            <h4 className="text-muted-foreground text-xs font-medium first-letter:uppercase">
              {i18n(group.label)}
            </h4>
            <ol className="space-y-4">
              {group.items.map((item) => (
                <ActivityItem
                  key={`${item.kind}-${item.id}`}
                  item={item}
                  customerId={customerId}
                  memberNames={memberNames}
                />
              ))}
            </ol>
          </section>
        ))
      )}
    </div>
  );
}
