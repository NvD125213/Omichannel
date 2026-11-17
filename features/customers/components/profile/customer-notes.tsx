"use client";



import { asText } from "@/lib/i18n/translate";
import { useLocale } from "@/contexts/locale-context";
import {
  MoreHorizontal,
  Pencil,
  PhoneIncoming,
  PhoneOutgoing,
  Pin,
  PinOff,
  Search,
  StickyNote,
  Ticket,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { MentionText, MentionTextarea, useMentionRegistry } from "@/components/mention/mention-textarea";
import { PERMISSIONS } from "@/constants/permission";
import { useAuth } from "@/contexts/auth-context";
import {
  useAddCustomerNote,
  useCustomerNotes,
  useDeleteCustomerNote,
  useUpdateCustomerNote,
} from "@/hooks/customer/use-customer-crm";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { cn } from "@/lib/utils";
import type { CustomerNote } from "@/services/customer/crm-service";
import {
  dayKey,
  dayLabel,
  formatStamp,
  Pager,
  timeAgo,
} from "./customer-kit";

const MAX_NOTE_LENGTH = 5000;
const NOTES_PAGE_SIZE = 15;

/** Bản nháp giữ lại trong phiên để mất popup hoặc tải lại trang không mất ghi chú đang gõ. */
function useNoteDraft(key: string) {
  const [value, setValue] = useState("");

  useEffect(() => {
    try {
      setValue(window.sessionStorage.getItem(key) ?? "");
    } catch {
      setValue("");
    }
  }, [key]);

  const update = useCallback(
    (next: string) => {
      setValue(next);
      try {
        if (next) window.sessionStorage.setItem(key, next);
        else window.sessionStorage.removeItem(key);
      } catch {
        // trình duyệt chặn lưu trữ thì chỉ mất tính năng giữ nháp
      }
    },
    [key],
  );

  return [value, update] as const;
}

function SourceChip({
  href,
  children,
}: {
  href?: string;
  children: React.ReactNode;
}) {
  const className =
    "bg-muted text-muted-foreground inline-flex max-w-full items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium";
  return href ? (
    <Link href={href} className={cn(className, "hover:text-foreground")}>
      {children}
    </Link>
  ) : (
    <span className={className}>{children}</span>
  );
}

/** Nguồn của ghi chú: viết trong cuộc gọi hoặc khi xử lý ticket. */
export function NoteSources({ note }: { note: CustomerNote }) {
  const { tx: i18n } = useLocale();
  const { call, ticket } = note;
  if (!call && !ticket) return null;
  const CallIcon = call?.direction === "inbound" ? PhoneIncoming : PhoneOutgoing;
  return (
    <>
      {call && (
        <SourceChip href={`/call-logs?search=${encodeURIComponent(call.phone_number)}`}>
          <CallIcon className="size-3 shrink-0" />
          <span className="truncate">
            {i18n("Cuộc gọi")} {call.direction === "inbound" ? i18n("đến") : i18n("đi")} ·{" "}
            {call.phone_number}
          </span>
        </SourceChip>
      )}
      {ticket && (
        <SourceChip href={`/tickets/${ticket.id}`}>
          <Ticket className="size-3 shrink-0" />
          <span className="truncate">{ticket.code}</span>
        </SourceChip>
      )}
    </>
  );
}

/** Ô viết ghi chú. `sipCallId` hoặc `ticketId` gắn ghi chú với việc đang xử lý. */
export function NoteComposer({
  customerId,
  sipCallId,
  ticketId,
  placeholder = "Viết ghi chú nội bộ về khách hàng này, gõ @ để nhắc đồng nghiệp...",
  rows = 3,
  autoFocus,
  className,
  onSaved,
}: {
  customerId: string;
  sipCallId?: string | null;
  ticketId?: string | null;
  placeholder?: string;
  rows?: number;
  autoFocus?: boolean;
  className?: string;
  onSaved?: () => void;
}) {
  const { tx: i18n } = useLocale();
  const draftKey = `customer-note-draft:${customerId}:${sipCallId ?? ticketId ?? "profile"}`;
  const [content, setContent] = useNoteDraft(draftKey);
  const mentions = useMentionRegistry();
  const [pinned, setPinned] = useState(false);
  const addNote = useAddCustomerNote(customerId);
  const trimmed = content.trim();

  const submit = () => {
    if (!trimmed || addNote.isPending) return;
    addNote.mutate(
      {
        content: mentions.encode(trimmed),
        is_pinned: pinned || undefined,
        sip_call_id: sipCallId ?? undefined,
        ticket_id: ticketId ?? undefined,
      },
      {
        onSuccess: (response) => {
          if (response.status_code >= 400) return;
          setContent("");
          setPinned(false);
          mentions.reset();
          onSaved?.();
        },
      },
    );
  };

  return (
    <div className={cn("space-y-2", className)}>
      <MentionTextarea
        registry={mentions}
        scheme="user"
        placement="bottom"
        value={content}
        rows={rows}
        autoFocus={autoFocus}
        maxLength={MAX_NOTE_LENGTH}
        placeholder={i18n(placeholder)}
        aria-label={i18n("Nội dung ghi chú")}
        className="min-h-0 resize-none"
        onChange={(event) => setContent(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
            event.preventDefault();
            submit();
          }
        }}
      />
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <Button
            type="button"
            variant={pinned ? "secondary" : "ghost"}
            size="sm"
            aria-pressed={pinned}
            className={cn("h-7 px-2 text-xs", pinned && "text-amber-600 dark:text-amber-400")}
            onClick={() => setPinned((current) => !current)}
          >
            <Pin className="size-3.5" />
            Ghim
          </Button>
          <span className="text-muted-foreground hidden truncate text-xs sm:inline">
            {i18n("Ctrl + Enter để lưu")}
          </span>
        </div>
        <Button
          type="button"
          size="sm"
          disabled={!trimmed || addNote.isPending}
          onClick={submit}
        >
          {addNote.isPending ? i18n("Đang lưu...") : i18n("Lưu ghi chú")}
        </Button>
      </div>
    </div>
  );
}

function NoteMenu({
  note,
  customerId,
  onEdit,
  focusEditor,
}: {
  note: CustomerNote;
  customerId: string;
  onEdit: () => void;
  focusEditor: () => void;
}) {
  const { tx: i18n } = useLocale();
  const { hasPermission } = useAuth();
  const update = useUpdateCustomerNote(customerId);
  const remove = useDeleteCustomerNote(customerId);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  // Menu đang mở giữ focus trong nó và khi đóng trả focus về nút ba chấm; sau khi chọn "Sửa"
  // phải đợi menu đóng hẳn rồi mới đưa focus vào ô sửa
  const keepEditorFocus = useRef(false);
  const canPin = hasPermission(PERMISSIONS.EDIT_CUSTOMER);
  const canManage = !!note.can_edit;

  if (!canPin && !canManage) return null;

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="text-muted-foreground size-7 shrink-0"
          >
            <MoreHorizontal className="size-4" />
            <span className="sr-only">{i18n("Tùy chọn ghi chú")}</span>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="end"
          className="w-44"
          onCloseAutoFocus={(event) => {
            if (keepEditorFocus.current) {
              event.preventDefault();
              keepEditorFocus.current = false;
              focusEditor();
            }
          }}
        >
          {canPin && (
            <DropdownMenuItem
              onSelect={() =>
                update.mutate({ noteId: note.id, is_pinned: !note.is_pinned })
              }
            >
              {note.is_pinned ? (
                <PinOff className="size-4" />
              ) : (
                <Pin className="size-4" />
              )}
              {note.is_pinned ? i18n("Bỏ ghim") : i18n("Ghim lên đầu")}
            </DropdownMenuItem>
          )}
          {canManage && (
            <>
              <DropdownMenuItem
                onSelect={() => {
                  keepEditorFocus.current = true;
                  onEdit();
                }}
              >
                <Pencil className="size-4" />
                {i18n("Sửa ghi chú")}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                variant="destructive"
                onSelect={() => setIsDeleteOpen(true)}
              >
                <Trash2 className="size-4" />
                {i18n("Xóa ghi chú")}
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
      <ConfirmDialog
        open={isDeleteOpen}
        onOpenChange={setIsDeleteOpen}
        title={i18n("Xóa ghi chú?")}
        description={i18n("Ghi chú sẽ bị xóa khỏi nhật ký của khách hàng.")}
        confirmText={i18n("Xóa ghi chú")}
        cancelText={i18n("Giữ lại")}
        loading={remove.isPending}
        onConfirm={() =>
          remove.mutate(note.id, {
            onSuccess: (response) => {
              if (response.status_code < 400) setIsDeleteOpen(false);
            },
          })
        }
      />
    </>
  );
}

function NoteEditor({
  note,
  customerId,
  onDone,
  textareaRef,
}: {
  note: CustomerNote;
  customerId: string;
  onDone: () => void;
  textareaRef: React.Ref<HTMLTextAreaElement>;
}) {
  const { tx: i18n } = useLocale();
  const mentions = useMentionRegistry();
  const [content, setContent] = useState(() => mentions.decode(note.content));
  const update = useUpdateCustomerNote(customerId);
  const trimmed = content.trim();

  const save = () => {
    if (!trimmed || update.isPending) return;
    const encoded = mentions.encode(trimmed);
    if (encoded === note.content) {
      onDone();
      return;
    }
    update.mutate(
      { noteId: note.id, content: encoded },
      {
        onSuccess: (response) => {
          if (response.status_code < 400) onDone();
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
        maxLength={MAX_NOTE_LENGTH}
        aria-label={i18n("Sửa ghi chú")}
        className="min-h-0 resize-none"
        onChange={(event) => setContent(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Escape") onDone();
          if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
            event.preventDefault();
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

/** Một ghi chú trong nhật ký: tác giả, thời gian, nguồn và thao tác. */
export function NoteCard({
  note,
  customerId,
  compact,
  className,
}: {
  note: CustomerNote;
  customerId: string;
  compact?: boolean;
  className?: string;
}) {
  const { tx: i18n } = useLocale();
  const [isEditing, setIsEditing] = useState(false);
  const editorRef = useRef<HTMLTextAreaElement>(null);
  const author = note.author_name || note.username || "Hệ thống";
  const edited = !!note.updated_at;

  return (
    <article
      className={cn(
        "space-y-1.5 rounded-lg border p-3",
        note.is_pinned
          ? "border-amber-500/40 bg-amber-500/5"
          : "bg-card",
        className,
      )}
    >
      <header className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
          <span className="truncate text-sm font-medium">{author}</span>
          {note.is_pinned && (
            <Pin
              aria-label={i18n("Đã ghim")}
              className="size-3.5 shrink-0 fill-amber-500 text-amber-500"
            />
          )}
          {note.created_at && (
            <time
              dateTime={note.created_at}
              title={formatStamp(note.created_at)}
              className="text-muted-foreground text-xs"
            >
              {compact ? timeAgo(note.created_at) : formatStamp(note.created_at)}
            </time>
          )}
          {edited && (
            <span
              title={i18n("Sửa lúc {v0}", { v0: asText(formatStamp(note.updated_at)) })}
              className="text-muted-foreground text-xs italic"
            >
              {i18n("(đã sửa)")}
            </span>
          )}
        </div>
        {!compact && (
          <NoteMenu
            note={note}
            customerId={customerId}
            onEdit={() => setIsEditing(true)}
            focusEditor={() => editorRef.current?.focus()}
          />
        )}
      </header>

      {isEditing ? (
        <NoteEditor
          note={note}
          customerId={customerId}
          onDone={() => setIsEditing(false)}
          textareaRef={editorRef}
        />
      ) : (
        <p
          className={cn(
            "text-sm break-words whitespace-pre-wrap",
            compact && "line-clamp-4",
          )}
        >
          <MentionText text={note.content} />
        </p>
      )}

      {(note.call || note.ticket) && (
        <div className="flex flex-wrap gap-1.5 pt-0.5">
          <NoteSources note={note} />
        </div>
      )}
    </article>
  );
}

function groupByDay(notes: CustomerNote[]) {
  const groups: { key: string; label: string; notes: CustomerNote[] }[] = [];
  for (const note of notes) {
    const key = dayKey(note.created_at);
    const last = groups[groups.length - 1];
    if (last?.key === key) last.notes.push(note);
    else groups.push({ key, label: dayLabel(note.created_at), notes: [note] });
  }
  return groups;
}

/** Tab "Ghi chú": đọc toàn bộ nhật ký, ghim trước, tìm không phân biệt dấu. */
export function NotesJournal({
  customerId,
  canWrite,
}: {
  customerId: string;
  canWrite: boolean;
}) {
  const { tx: i18n } = useLocale();
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const keyword = useDebouncedValue(search.trim(), 300);

  useEffect(() => {
    setPage(1);
  }, [keyword]);

  const { data, isLoading } = useCustomerNotes(customerId, {
    page,
    page_size: NOTES_PAGE_SIZE,
    search: keyword || undefined,
  });
  const payload = data && data.status_code < 400 ? data.data : null;
  const notes = payload?.items ?? [];
  const pinned = notes.filter((note) => note.is_pinned);
  const regular = notes.filter((note) => !note.is_pinned);
  const total = payload?.pagination.total ?? 0;

  return (
    <div className="space-y-4">
      {canWrite && (
        <NoteComposer
          customerId={customerId}
          placeholder={i18n("Viết ghi chú mới. Mọi nhân viên có quyền xem khách hàng đều đọc được.")}
        />
      )}

      <div className="relative">
        <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
        <Input
          value={search}
          placeholder={i18n("Tìm trong ghi chú (không cần gõ dấu)")}
          aria-label={i18n("Tìm trong ghi chú")}
          className="pl-9"
          onChange={(event) => setSearch(event.target.value)}
        />
      </div>

      {isLoading ? (
        <div className="space-y-2">
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-20 w-full" />
        </div>
      ) : notes.length === 0 ? (
        <div className="text-muted-foreground flex flex-col items-center gap-2 rounded-lg border border-dashed py-10 text-center text-sm">
          <StickyNote className="size-6" />
          {keyword
            ? i18n("Không có ghi chú nào khớp từ khóa.")
            : i18n("Chưa có ghi chú nào cho khách hàng này.")}
        </div>
      ) : (
        <div className="space-y-5">
          {pinned.length > 0 && (
            <section className="space-y-2">
              <h4 className="flex items-center gap-1.5 text-xs font-medium text-amber-600 dark:text-amber-400">
                <Pin className="size-3.5" />
                {i18n("Đã ghim")}
              </h4>
              {pinned.map((note) => (
                <NoteCard key={note.id} note={note} customerId={customerId} />
              ))}
            </section>
          )}
          {groupByDay(regular).map((group) => (
            <section key={group.key} className="space-y-2">
              <h4 className="text-muted-foreground text-xs font-medium first-letter:uppercase">
                {i18n(group.label)}
              </h4>
              {group.notes.map((note) => (
                <NoteCard key={note.id} note={note} customerId={customerId} />
              ))}
            </section>
          ))}
        </div>
      )}

      <div className="flex items-center justify-between gap-2">
        <span className="text-muted-foreground text-xs">
          {total > 0 ? i18n("{total} ghi chú", { total: asText(total) }) : ""}
        </span>
        <Pager
          page={page}
          totalPages={payload?.pagination.total_pages ?? 1}
          onChange={setPage}
        />
      </div>
    </div>
  );
}

