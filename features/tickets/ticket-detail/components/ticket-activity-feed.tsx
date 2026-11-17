"use client";



import { tr } from "@/lib/i18n/translate";
import { useLocale } from "@/contexts/locale-context";
import {
  AlarmClock,
  ArrowRight,
  CheckCircle2,
  GitBranch,
  Link2,
  Loader2,
  type LucideIcon,
  MessageSquare,
  MoreHorizontal,
  Pencil,
  PlusCircle,
  RefreshCw,
  RotateCcw,
  Trash2,
  UserPlus,
  UserRound,
} from "lucide-react";
import { useMemo, useRef, useState, type ReactNode } from "react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { MentionText, MentionTextarea, useMentionRegistry } from "@/components/mention/mention-textarea";
import { PERMISSIONS } from "@/constants/permission";
import { useAuth } from "@/contexts/auth-context";
import {
  formatStamp,
  timeAgo,
} from "@/features/customers/components/profile/customer-kit";
import { useGetTicketEventsInfinite } from "@/hooks/ticket/ticket-events/use-ticket-event";
import {
  useAddTicketComment,
  useDeleteTicketComment,
  useUpdateTicketComment,
} from "@/hooks/ticket/ticket-events/use-ticket-comments";
import { cn } from "@/lib/utils";
import type { TicketEvent } from "@/services/ticket/ticket-events/services";
import {
  TICKET_PRIORITY_LABELS,
  TICKET_STATUS_LABELS,
} from "../utils/ticket-labels";

const PAGE_SIZE = 30;
const MAX_COMMENT_LENGTH = 5000;
const COMMENTED = "COMMENTED";

type Filter = "all" | "comments" | "changes";

const FILTERS: { value: Filter; label: string }[] = [
  { value: "all", label: "Tất cả" },
  { value: "comments", label: "Bình luận" },
  { value: "changes", label: "Thay đổi" },
];

type Tone = "blue" | "emerald" | "violet" | "amber" | "rose" | "sky" | "slate";

const TONES: Record<Tone, string> = {
  blue: "bg-blue-500/15 text-blue-600 dark:text-blue-300",
  emerald: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-300",
  violet: "bg-violet-500/15 text-violet-600 dark:text-violet-300",
  amber: "bg-amber-500/15 text-amber-600 dark:text-amber-300",
  rose: "bg-rose-500/15 text-rose-600 dark:text-rose-300",
  sky: "bg-sky-500/15 text-sky-600 dark:text-sky-300",
  slate: "bg-muted text-muted-foreground",
};

type Payload = Record<string, unknown>;
type References = Record<string, string>;

interface Description {
  icon: LucideIcon;
  tone: Tone;
  text: ReactNode;
  details?: ReactNode;
}

function asText(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value : null;
}

function isDiff(value: unknown): value is { old: unknown; new: unknown } {
  return (
    typeof value === "object" &&
    value !== null &&
    "old" in value &&
    "new" in value
  );
}

function Strong({ children }: { children: ReactNode }) {
  return <span className="text-foreground font-medium">{children}</span>;
}

function Diff({
  label,
  from,
  to,
}: {
  label: string;
  from?: ReactNode;
  to: ReactNode;
}) {
  const { tx: i18n } = useLocale();
  return (
    <p className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs">
      <span className="text-muted-foreground">{i18n(label)}:</span>
      {from !== undefined && from !== null && from !== "" && (
        <>
          <span className="text-muted-foreground line-through">{from}</span>
          <ArrowRight className="text-muted-foreground size-3 shrink-0" />
        </>
      )}
      <span className="font-medium">{to}</span>
    </p>
  );
}

function Note({ value }: { value: unknown }) {
  const note = asText(value);
  if (!note) return null;
  return (
    <p className="text-muted-foreground border-l-2 pl-2 text-xs break-words whitespace-pre-wrap">
      {note}
    </p>
  );
}

/** Tên hiển thị của ID trong payload; không tra được thì nói rõ thay vì in UUID. */
function personName(references: References, id: unknown) {
  const key = asText(id);
  return key ? (references[key] ?? tr("một nhân viên khác")) : null;
}

function updateDetails(payload: Payload, references: References) {
  const rows: ReactNode[] = [];
  const label = (map: Record<string, string>, value: unknown) =>
    typeof value === "string" ? (map[value] ?? value) : "—";

  for (const [key, value] of Object.entries(payload)) {
    if (key === "status" && isDiff(value)) {
      rows.push(
        <Diff
          key={key}
          label={tr("Trạng thái")}
          from={label(TICKET_STATUS_LABELS, value.old)}
          to={label(TICKET_STATUS_LABELS, value.new)}
        />,
      );
    } else if (key === "priority" && isDiff(value)) {
      rows.push(
        <Diff
          key={key}
          label={tr("Ưu tiên")}
          from={label(TICKET_PRIORITY_LABELS, value.old)}
          to={label(TICKET_PRIORITY_LABELS, value.new)}
        />,
      );
    } else if (key === "title" && isDiff(value)) {
      rows.push(
        <Diff
          key={key}
          label={tr("Tiêu đề")}
          from={asText(value.old)}
          to={asText(value.new) ?? "—"}
        />,
      );
    } else if (key === "assigned_to" && isDiff(value)) {
      rows.push(
        <Diff
          key={key}
          label={tr("Người xử lý")}
          from={personName(references, value.old) ?? tr("Chưa giao")}
          to={personName(references, value.new) ?? "Chưa giao"}
        />,
      );
    } else if (key === "template_id" && isDiff(value)) {
      rows.push(
        <Diff
          key={key}
          label={tr("Mẫu ticket")}
          from={asText(value.old) ? references[value.old as string] : undefined}
          to={references[value.new as string] ?? "—"}
        />,
      );
    } else if (key === "sla_id" && isDiff(value)) {
      rows.push(
        <Diff
          key={key}
          label={tr("Chính sách SLA")}
          from={asText(value.old) ? references[value.old as string] : undefined}
          to={references[value.new as string] ?? "—"}
        />,
      );
    } else if (key === "description") {
      rows.push(
        <p key={key} className="text-muted-foreground text-xs">
          {tr("Mô tả đã được chỉnh sửa")}
        </p>,
      );
    } else if (key === "tags") {
      rows.push(
        <p key={key} className="text-muted-foreground text-xs">
          {tr("Thẻ của ticket đã thay đổi")}
        </p>,
      );
    } else if (key === "extension_data") {
      rows.push(
        <p key={key} className="text-muted-foreground text-xs">
          {tr("Thông tin bổ sung đã thay đổi")}
        </p>,
      );
    }
  }
  return rows.length > 0 ? <div className="space-y-0.5">{rows}</div> : undefined;
}

/** Diễn giải một sự kiện hệ thống thành câu đọc được. */
function describe(event: TicketEvent, references: References): Description {
  const payload = (
    event.payload && typeof event.payload === "object" ? event.payload : {}
  ) as Payload;
  const status = (value: unknown) =>
    typeof value === "string" ? (TICKET_STATUS_LABELS[value] ?? value) : "—";

  switch (event.event_type) {
    case "CREATED":
      return {
        icon: PlusCircle,
        tone: "blue",
        text: "đã tạo ticket",
        details: asText(payload.priority) ? (
          <p className="text-muted-foreground text-xs">
            {tr("Ưu tiên")}{" "}
            {tr(TICKET_PRIORITY_LABELS[payload.priority as string]) ??
              (payload.priority as string)}
          </p>
        ) : undefined,
      };
    case "UPDATED":
      return {
        icon: RefreshCw,
        tone: "emerald",
        text: "đã cập nhật ticket",
        details: updateDetails(payload, references),
      };
    case "STATUS_CHANGED":
      return {
        icon: RefreshCw,
        tone: "emerald",
        text: (
          <>
            {tr("đổi trạng thái từ")} <Strong>{status(payload.old_status)}</Strong> sang{" "}
            <Strong>{status(payload.new_status)}</Strong>
          </>
        ),
        details: <Note value={payload.note} />,
      };
    case "CLOSED":
      return {
        icon: CheckCircle2,
        tone: "violet",
        text: "đã đóng ticket",
        details: <Note value={payload.note} />,
      };
    case "REOPENED":
      return {
        icon: RotateCcw,
        tone: "amber",
        text: (
          <>
            {tr("đã mở lại ticket, trạng thái")} <Strong>{status(payload.new_status)}</Strong>
          </>
        ),
        details: <Note value={payload.note} />,
      };
    case "ASSIGNED":
      return {
        icon: UserPlus,
        tone: "blue",
        text: (
          <>
            {tr("đã giao ticket cho")}{" "}
            <Strong>
              {asText(payload.assigned_to_name) ??
                personName(references, payload.new_assigned_to) ??
                tr("một nhân viên")}
            </Strong>
          </>
        ),
        details: personName(references, payload.old_assigned_to) ? (
          <p className="text-muted-foreground text-xs">
            {tr("Trước đó:")} {personName(references, payload.old_assigned_to)}
          </p>
        ) : undefined,
      };
    case "AUTO_ASSIGNED":
      return {
        icon: UserPlus,
        tone: "sky",
        text: (
          <>
            {tr("tự động giao ticket cho")}{" "}
            <Strong>
              {personName(references, payload.new_assigned_to) ?? tr("một nhân viên")}
            </Strong>
          </>
        ),
      };
    case "CUSTOMER_LINKED":
      return {
        icon: UserRound,
        tone: "sky",
        text: (
          <>
            {tr("đã gắn khách hàng")}{" "}
            <Strong>{asText(payload.customer_name) ?? ""}</Strong>
          </>
        ),
      };
    case "CUSTOMER_UNLINKED":
      return { icon: UserRound, tone: "slate", text: "đã gỡ khách hàng khỏi ticket" };
    case "CONVERSATION_LINKED":
      return {
        icon: Link2,
        tone: "sky",
        text: (
          <>
            {tr("đã gắn hội thoại")}{" "}
            {payload.conversation_id !== undefined && (
              <Strong>#{String(payload.conversation_id)}</Strong>
            )}
          </>
        ),
      };
    case "FLOW_STARTED":
      return {
        icon: GitBranch,
        tone: "violet",
        text: (
          <>
            {tr("bắt đầu luồng")} <Strong>{asText(payload.flow_name) ?? ""}</Strong>
          </>
        ),
        details: asText(payload.step_name) ? (
          <p className="text-muted-foreground text-xs">
            {tr("Bước đầu:")} {payload.step_name as string}
          </p>
        ) : undefined,
      };
    case "FLOW_STEP_ADVANCED":
      return {
        icon: GitBranch,
        tone: "violet",
        text: (
          <>
            {tr("chuyển từ bước")} <Strong>{asText(payload.from_step) ?? "—"}</Strong>{" "}
            sang <Strong>{asText(payload.to_step) ?? "—"}</Strong>
          </>
        ),
        details: <Note value={payload.note} />,
      };
    case "FLOW_STEP_RETURNED":
      return {
        icon: RotateCcw,
        tone: "amber",
        text: (
          <>
            {tr("trả ticket từ bước")} <Strong>{asText(payload.from_step) ?? "—"}</Strong>{" "}
            {tr("về")} <Strong>{asText(payload.to_step) ?? "—"}</Strong>
          </>
        ),
        details: <Note value={payload.note} />,
      };
    case "FLOW_COMPLETED":
      return {
        icon: CheckCircle2,
        tone: "emerald",
        text: (
          <>
            {tr("hoàn tất luồng xử lý ở bước")}{" "}
            <Strong>{asText(payload.from_step) ?? tr("cuối")}</Strong>
          </>
        ),
        details: <Note value={payload.note} />,
      };
    case "SLA_WARNING":
      return {
        icon: AlarmClock,
        tone: "amber",
        text: (
          <>
            {tr("sắp trễ hạn")} {payload.kind === "response" ? tr("phản hồi") : tr("xử lý")} (SLA)
          </>
        ),
      };
    case "SLA_BREACHED":
      return {
        icon: AlarmClock,
        tone: "rose",
        text: (
          <>
            {tr("đã trễ hạn")} {payload.kind === "response" ? tr("phản hồi") : tr("xử lý")} (SLA)
          </>
        ),
      };
    default:
      return {
        icon: RefreshCw,
        tone: "slate",
        text: event.event_type.toLowerCase().replace(/_/g, " "),
      };
  }
}

function actorName(event: TicketEvent) {
  const name = event.actor_username;
  // actor_username rơi về actor_id khi không tra được người dùng; "system" là hệ thống
  if (!name || name === "system") return tr("Hệ thống");
  return name;
}

function EventTime({ iso }: { iso: string }) {
  return (
    <time
      dateTime={iso}
      title={formatStamp(iso)}
      className="text-muted-foreground shrink-0 text-xs"
    >
      {timeAgo(iso)}
    </time>
  );
}

function SystemEvent({
  event,
  references,
}: {
  event: TicketEvent;
  references: References;
}) {
  const { icon: Icon, tone, text, details } = describe(event, references);
  return (
    <li className="flex gap-3">
      <span
        className={cn(
          "flex size-8 shrink-0 items-center justify-center rounded-full",
          TONES[tone],
        )}
      >
        <Icon className="size-4" />
      </span>
      <div className="min-w-0 flex-1 space-y-1 pt-1">
        <div className="flex items-start justify-between gap-3">
          <p className="text-muted-foreground text-sm break-words">
            <span className="text-foreground font-medium">{actorName(event)}</span>{" "}
            {text}
          </p>
          <EventTime iso={event.created_at} />
        </div>
        {details}
      </div>
    </li>
  );
}

function CommentEditor({
  ticketId,
  event,
  onDone,
  textareaRef,
}: {
  ticketId: string;
  event: TicketEvent;
  onDone: () => void;
  textareaRef: React.Ref<HTMLTextAreaElement>;
}) {
  const { tx: i18n } = useLocale();
  const original = asText((event.payload as Payload | null)?.comment) ?? "";
  const mentions = useMentionRegistry();
  const [content, setContent] = useState(() => mentions.decode(original));
  const update = useUpdateTicketComment(ticketId);
  const trimmed = content.trim();

  const save = () => {
    if (!trimmed || update.isPending) return;
    const encoded = mentions.encode(trimmed);
    if (encoded === original) {
      onDone();
      return;
    }
    update.mutate(
      { eventId: event.id, content: encoded },
      {
        onSuccess: (response) => {
          if ((response as { status_code: number }).status_code < 400) onDone();
        },
      },
    );
  };

  return (
    <div className="space-y-2">
      <MentionTextarea
        registry={mentions}
        scheme="user"
        placement="bottom"
        ref={textareaRef}
        value={content}
        rows={3}
        maxLength={MAX_COMMENT_LENGTH}
        aria-label={i18n("Sửa bình luận")}
        className="min-h-0 resize-none"
        onChange={(e) => setContent(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Escape") onDone();
          if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
            e.preventDefault();
            save();
          }
        }}
      />
      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" size="sm" onClick={onDone}>
          {i18n("Hủy")}
        </Button>
        <Button
          type="button"
          size="sm"
          disabled={!trimmed || update.isPending}
          onClick={save}
        >
          {update.isPending ? i18n("Đang lưu...") : i18n("Lưu")}
        </Button>
      </div>
    </div>
  );
}

function CommentEvent({
  event,
  ticketId,
}: {
  event: TicketEvent;
  ticketId: string;
}) {
  const { tx: i18n } = useLocale();
  const { user, hasPermission } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  // Menu đang mở giữ focus trong nó và khi đóng trả focus về nút ba chấm; sau khi chọn "Sửa"
  // phải đợi menu đóng hẳn rồi mới đưa focus vào ô sửa
  const keepEditorFocus = useRef(false);
  const editorRef = useRef<HTMLTextAreaElement>(null);
  const remove = useDeleteTicketComment(ticketId);
  const payload = (event.payload ?? {}) as Payload;
  const isAuthor = !!user?.id && event.actor_id === user.id;
  const canDelete = isAuthor || hasPermission(PERMISSIONS.DELETE_TICKET_EVENT);

  return (
    <li className="flex gap-3">
      <span className={cn("flex size-8 shrink-0 items-center justify-center rounded-full", TONES.amber)}>
        <MessageSquare className="size-4" />
      </span>
      <div className="bg-muted/40 min-w-0 flex-1 space-y-1.5 rounded-lg border p-3">
        <header className="flex items-start justify-between gap-2">
          <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5">
            <span className="truncate text-sm font-medium">{actorName(event)}</span>
            <EventTime iso={event.created_at} />
            {asText(payload.edited_at) && (
              <span
                className="text-muted-foreground text-xs italic"
                title={i18n("Sửa lúc {v0}", { v0: formatStamp(payload.edited_at as string) })}
              >
                {i18n("(đã sửa)")}
              </span>
            )}
          </div>
          {(isAuthor || canDelete) && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="text-muted-foreground -mt-1 -mr-1 size-7 shrink-0"
                >
                  <MoreHorizontal className="size-4" />
                  <span className="sr-only">{i18n("Tùy chọn bình luận")}</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                className="w-40"
                onCloseAutoFocus={(event) => {
                  if (keepEditorFocus.current) {
                    event.preventDefault();
                    keepEditorFocus.current = false;
                    editorRef.current?.focus();
                  }
                }}
              >
                {isAuthor && (
                  <DropdownMenuItem
                    onSelect={() => {
                      keepEditorFocus.current = true;
                      setIsEditing(true);
                    }}
                  >
                    <Pencil className="size-4" />
                    {i18n("Sửa bình luận")}
                  </DropdownMenuItem>
                )}
                {isAuthor && canDelete && <DropdownMenuSeparator />}
                {canDelete && (
                  <DropdownMenuItem
                    variant="destructive"
                    onSelect={() => setIsDeleteOpen(true)}
                  >
                    <Trash2 className="size-4" />
                    {i18n("Xóa bình luận")}
                  </DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </header>
        {isEditing ? (
          <CommentEditor
            ticketId={ticketId}
            event={event}
            onDone={() => setIsEditing(false)}
            textareaRef={editorRef}
          />
        ) : (
          <p className="text-sm break-words whitespace-pre-wrap">
            <MentionText text={asText(payload.comment) ?? ""} />
          </p>
        )}
      </div>
      <ConfirmDialog
        open={isDeleteOpen}
        onOpenChange={setIsDeleteOpen}
        title={i18n("Xóa bình luận?")}
        description={i18n("Bình luận sẽ bị xóa khỏi lịch sử hoạt động của ticket.")}
        confirmText={i18n("Xóa bình luận")}
        cancelText={i18n("Giữ lại")}
        loading={remove.isPending}
        onConfirm={() =>
          remove.mutate(event.id, {
            onSuccess: (response) => {
              if ((response as { status_code: number }).status_code < 400) {
                setIsDeleteOpen(false);
              }
            },
          })
        }
      />
    </li>
  );
}

function CommentComposer({ ticketId }: { ticketId: string }) {
  const { tx: i18n } = useLocale();
  const [content, setContent] = useState("");
  const mentions = useMentionRegistry();
  const add = useAddTicketComment(ticketId);
  const trimmed = content.trim();

  const submit = () => {
    if (!trimmed || add.isPending) return;
    add.mutate(mentions.encode(trimmed), {
      onSuccess: (response) => {
        if ((response as { status_code: number }).status_code < 400) {
          setContent("");
          mentions.reset();
        }
      },
    });
  };

  return (
    <div className="space-y-2 rounded-lg border p-3">
      <MentionTextarea
        registry={mentions}
        scheme="user"
        placement="bottom"
        value={content}
        rows={2}
        maxLength={MAX_COMMENT_LENGTH}
        placeholder={i18n("Viết bình luận nội bộ, gõ @ để nhắc đồng nghiệp. Người được giao và người tạo ticket sẽ nhận thông báo.")}
        aria-label={i18n("Bình luận nội bộ")}
        className="min-h-0 resize-none border-0 bg-transparent px-0 shadow-none focus-visible:ring-0 dark:bg-transparent"
        onChange={(e) => setContent(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
            e.preventDefault();
            submit();
          }
        }}
      />
      <div className="flex items-center justify-between gap-2">
        <span className="text-muted-foreground text-xs">
          {i18n("Chỉ nhân viên nội bộ thấy. Ctrl + Enter để gửi.")}
        </span>
        <Button
          type="button"
          size="sm"
          disabled={!trimmed || add.isPending}
          onClick={submit}
        >
          {add.isPending ? i18n("Đang gửi...") : i18n("Gửi bình luận")}
        </Button>
      </div>
    </div>
  );
}

/** Lịch sử hoạt động của ticket: bình luận nội bộ và thay đổi của hệ thống, mới nhất trước. */
export function TicketActivityFeed({ ticketId }: { ticketId: string }) {
  const { tx: i18n } = useLocale();
  const { hasPermission } = useAuth();
  const [filter, setFilter] = useState<Filter>("all");
  const canComment = hasPermission(PERMISSIONS.CREATE_TICKET_EVENT);

  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isLoading,
    isError,
  } = useGetTicketEventsInfinite({
    ticket_id: ticketId,
    page_size: PAGE_SIZE,
    event_type: filter === "comments" ? COMMENTED : undefined,
  });

  const { events, references } = useMemo(() => {
    const pages = data?.pages ?? [];
    const merged: References = {};
    const all = pages.flatMap((page) => {
      Object.assign(merged, page?.data?.data?.references ?? {});
      return page?.data?.data?.ticket_events ?? [];
    });
    return {
      events:
        filter === "changes"
          ? all.filter((event) => event.event_type !== COMMENTED)
          : all,
      references: merged,
    };
  }, [data, filter]);

  return (
    <div className="space-y-4">
      {canComment && <CommentComposer ticketId={ticketId} />}

      <div
        role="tablist"
        aria-label={i18n("Lọc hoạt động")}
        className="bg-muted inline-flex rounded-lg p-0.5"
      >
        {FILTERS.map((item) => (
          <button
            key={item.value}
            type="button"
            role="tab"
            aria-selected={filter === item.value}
            onClick={() => setFilter(item.value)}
            className={cn(
              "rounded-md px-3 py-1 text-xs font-medium transition-colors",
              filter === item.value
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {i18n(item.label)}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
      ) : isError ? (
        <p className="text-destructive py-8 text-center text-sm">
          {i18n("Không tải được lịch sử hoạt động.")}
        </p>
      ) : events.length === 0 ? (
        <p className="text-muted-foreground py-8 text-center text-sm">
          {filter === "comments"
            ? i18n("Chưa có bình luận nào.")
            : i18n("Chưa có hoạt động nào.")}
        </p>
      ) : (
        <ol className="space-y-4">
          {events.map((event) =>
            event.event_type === COMMENTED ? (
              <CommentEvent key={event.id} event={event} ticketId={ticketId} />
            ) : (
              <SystemEvent key={event.id} event={event} references={references} />
            ),
          )}
        </ol>
      )}

      {hasNextPage && (
        <div className="flex justify-center">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isFetchingNextPage}
            onClick={() => fetchNextPage()}
          >
            {isFetchingNextPage && <Loader2 className="size-4 animate-spin" />}
            {i18n("Xem hoạt động cũ hơn")}
          </Button>
        </div>
      )}
    </div>
  );
}
