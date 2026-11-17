"use client";

import { useInfiniteQuery, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  BarChart3,
  Bell,
  BellOff,
  Copy,
  Forward,
  Info,
  Loader2,
  MoreHorizontal,
  MoreVertical,
  Paperclip,
  Pin,
  PinOff,
  Reply,
  Send,
  Share2,
  Trash2,
  Undo2,
  Users,
  X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { MentionTextarea, mentionPlainText, useMentionRegistry } from "@/components/mention/mention-textarea";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { useLocale } from "@/contexts/locale-context";
import { ZaloGroupPanel } from "@/features/zalo-personal/group-panel";
import { cn } from "@/lib/utils";
import { ZALO_REACTIONS } from "@/services/chatwoot/zalo-personal";
import {
  deletePrivateMessage,
  listPrivateMessages,
  markPrivateThreadRead,
  privateGroupApi,
  reactPrivateMessage,
  sendPrivateFiles,
  sendPrivateReply,
  setPrivateThreadPrefs,
  undoPrivateMessage,
  type PrivateMessageRow,
  type PrivateThread,
} from "@/services/zalo-private";
import { groupEventText, messageView, useOpened, type OpenedPayload } from "../opened";
import { KEYS, PeerAvatar } from "../shared";
import { usePrivateVault } from "../vault";
import { ContactSheet } from "./contact-sheet";
import { ForwardDialog, PollDialog, ShareDialog, type ForwardOption } from "./dialogs";

interface Pending {
  key: string;
  text: string;
  sentAt: number;
  failed?: boolean;
}

const MAX_FILE = 25 * 1024 * 1024;
// Zalo chỉ cho thu hồi tin trong một khoảng ngắn sau khi gửi
const UNDO_WINDOW_MS = 24 * 3600 * 1000;

const dayLabel = (ts: number) => {
  const d = new Date(ts);
  const today = new Date();
  const yesterday = new Date(Date.now() - 86_400_000);
  if (d.toDateString() === today.toDateString()) return "Hôm nay";
  if (d.toDateString() === yesterday.toDateString()) return "Hôm qua";
  return d.toLocaleDateString("vi-VN", { weekday: "long", day: "2-digit", month: "2-digit", year: "numeric" });
};

export function Conversation({
  thread,
  channelId,
  name,
  avatar,
  forwardOptions,
  onBack,
}: {
  thread: PrivateThread;
  channelId: string;
  name: string;
  avatar: string | null;
  forwardOptions: ForwardOption[];
  onBack: () => void;
}) {
  const { tx: i18n } = useLocale();
  const vault = usePrivateVault();
  const queryClient = useQueryClient();
  const [text, setText] = useState("");
  const [pending, setPending] = useState<Pending[]>([]);
  const [groupOpen, setGroupOpen] = useState(false);
  const [contactOpen, setContactOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [pollOpen, setPollOpen] = useState(false);
  const [forwarding, setForwarding] = useState<string | null>(null);
  const [replyTo, setReplyTo] = useState<{ row: PrivateMessageRow; payload: OpenedPayload } | null>(null);
  const [files, setFiles] = useState<File[]>([]);
  const fileInput = useRef<HTMLInputElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const composerRef = useRef<HTMLTextAreaElement>(null);
  const mentions = useMentionRegistry();
  const isGroup = thread.thread_type === "group";

  const messages = useInfiniteQuery({
    queryKey: KEYS.messages(thread.id),
    initialPageParam: undefined as number | undefined,
    queryFn: async ({ pageParam }) => {
      const res = await listPrivateMessages(thread.id, pageParam);
      if (res.status_code >= 400) throw new Error(res.message);
      return res.data;
    },
    getNextPageParam: (last) => (last.has_more && last.items.length ? last.items[0].ts : undefined),
  });
  const rows = useMemo(
    () => (messages.data?.pages ?? []).slice().reverse().flatMap((page) => page.items),
    [messages.data],
  );
  const opened = useOpened(rows, vault.secret);
  const groupApi = useMemo(() => privateGroupApi(thread.id, thread.channel_id), [thread.id, thread.channel_id]);
  const { data: members } = useQuery({
    queryKey: ["zalo-group", "private", thread.id, "mention-members"],
    enabled: isGroup,
    staleTime: 5 * 60_000,
    queryFn: async () => {
      const res = await groupApi.detail(0);
      if (res.status_code >= 400) return [];
      return res.data.members.filter((m) => !m.is_me && m.name).map((m) => ({ id: m.id, name: m.name as string, avatar: m.avatar }));
    },
  });

  useEffect(() => {
    if (!pending.length) return;
    const outTs = rows.filter((r) => r.direction === "out").map((r) => r.ts);
    setPending((prev) => {
      const next = prev.filter((p) => p.failed || !outTs.some((ts) => ts >= p.sentAt - 5000));
      return next.length === prev.length ? prev : next;
    });
  }, [rows, pending.length]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: "end" });
  }, [rows.length, pending.length, thread.id]);

  useEffect(() => {
    if (thread.unread_count > 0) {
      void markPrivateThreadRead(thread.id).then(() => queryClient.invalidateQueries({ queryKey: KEYS.threads }));
    }
  }, [thread.id, thread.unread_count, queryClient]);

  const refreshMessages = () => queryClient.invalidateQueries({ queryKey: KEYS.messages(thread.id) });

  const send = async () => {
    const body = mentions.encode(text.trim());
    if (!body && !files.length) return;
    const label = files.length ? `${body}${body ? "\n" : ""}📎 ${files.map((f) => f.name).join(", ")}` : body;
    const item: Pending = { key: `${Date.now()}`, text: mentionPlainText(label), sentAt: Date.now() };
    const quote = replyTo
      ? {
          msg_id: replyTo.row.zalo_msg_id as string,
          cli_msg_id: replyTo.payload.cli_msg_id ?? null,
          uid_from: replyTo.payload.from_uid ?? null,
          ts: replyTo.payload.ts ?? replyTo.row.ts,
          msg_type: replyTo.payload.msg_type ?? "webchat",
          content: messageView(replyTo.payload).text.slice(0, 500),
        }
      : null;
    const sending = files;
    setPending((prev) => [...prev, item]);
    setText("");
    setFiles([]);
    setReplyTo(null);
    mentions.reset();
    try {
      const res = sending.length ? await sendPrivateFiles(thread.id, sending, body) : await sendPrivateReply(thread.id, body, quote);
      if (res.status_code >= 400) throw new Error(res.message);
    } catch (error: any) {
      toast.error(error?.response?.data?.message ?? error?.message ?? i18n("Chưa gửi được"));
      setPending((prev) => prev.map((p) => (p.key === item.key ? { ...p, failed: true } : p)));
    }
  };

  const run = async (work: () => Promise<{ status_code: number; message: string }>, after?: () => void) => {
    try {
      const res = await work();
      if (res.status_code >= 400) toast.error(res.message);
      else {
        toast.success(res.message);
        after?.();
      }
    } catch (error: any) {
      toast.error(error?.response?.data?.message ?? i18n("Thao tác thất bại"));
    }
  };

  const prefs = (value: { pinned?: boolean; muted?: boolean }) =>
    run(() => setPrivateThreadPrefs(thread.id, value), () => queryClient.invalidateQueries({ queryKey: KEYS.threads }));

  let lastDay = "";

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex items-center gap-3 border-b px-3 py-2">
        <Button size="icon" variant="ghost" className="size-8 md:hidden" aria-label={i18n("Quay lại")} onClick={onBack}>
          <ArrowLeft className="size-4" />
        </Button>
        <button
          type="button"
          className="flex min-w-0 flex-1 items-center gap-3 text-left"
          onClick={() => (isGroup ? setGroupOpen(true) : setContactOpen(true))}
        >
          <PeerAvatar name={name} avatar={avatar} group={isGroup} className="size-9" />
          <span className="min-w-0">
            <span className="flex items-center gap-1.5">
              <span className="truncate text-sm font-semibold">{name}</span>
              {thread.pinned && <Pin className="text-muted-foreground size-3 shrink-0" />}
              {thread.muted && <BellOff className="text-muted-foreground size-3 shrink-0" />}
            </span>
            <span className="text-muted-foreground block truncate text-[11px]">
              {isGroup ? i18n("Nhóm · bấm để xem thành viên") : i18n("Bấm để xem hồ sơ")}
              {thread.shared_customer_id ? ` · ${i18n("đã chia sẻ với doanh nghiệp")}` : ""}
            </span>
          </span>
        </button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button size="icon" variant="ghost" className="size-8" aria-label={i18n("Tùy chọn cuộc trò chuyện")}>
              <MoreVertical className="size-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => (isGroup ? setGroupOpen(true) : setContactOpen(true))}>
              {isGroup ? <Users className="size-4" /> : <Info className="size-4" />}
              {isGroup ? i18n("Thông tin nhóm") : i18n("Hồ sơ")}
            </DropdownMenuItem>
            {isGroup && (
              <DropdownMenuItem onClick={() => setPollOpen(true)}>
                <BarChart3 className="size-4" />
                {i18n("Tạo bình chọn")}
              </DropdownMenuItem>
            )}
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => void prefs({ pinned: !thread.pinned })}>
              {thread.pinned ? <PinOff className="size-4" /> : <Pin className="size-4" />}
              {thread.pinned ? i18n("Bỏ ghim") : i18n("Ghim lên đầu")}
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => void prefs({ muted: !thread.muted })}>
              {thread.muted ? <Bell className="size-4" /> : <BellOff className="size-4" />}
              {thread.muted ? i18n("Bật chuông") : i18n("Tắt chuông (vẫn báo khi được @nhắc)")}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => setShareOpen(true)}>
              <Share2 className="size-4" />
              {i18n("Chia sẻ với doanh nghiệp")}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div className="min-h-0 flex-1 space-y-2 overflow-y-auto px-3 py-3">
        {messages.hasNextPage && (
          <div className="text-center">
            <Button size="sm" variant="ghost" disabled={messages.isFetchingNextPage} onClick={() => void messages.fetchNextPage()}>
              {messages.isFetchingNextPage && <Loader2 className="size-4 animate-spin" />}
              {i18n("Tải tin cũ hơn")}
            </Button>
          </div>
        )}
        {messages.isLoading && <Skeleton className="h-24 w-full" />}
        {!messages.isLoading && rows.length === 0 && !pending.length && (
          <div className="text-muted-foreground flex h-[calc(100%-0.5rem)] flex-col items-center justify-center gap-2 text-center text-sm">
            <PeerAvatar name={name} avatar={avatar} group={isGroup} className="size-16" />
            <p className="text-foreground font-medium">{name}</p>
            <p>{i18n("Chưa có tin nhắn nào được lưu. Gửi lời chào để bắt đầu.")}</p>
          </div>
        )}
        {rows.map((row) => {
          const payload = opened[row.id];
          const day = dayLabel(row.ts);
          const divider =
            day !== lastDay ? (
              <div className="text-muted-foreground flex items-center gap-2 py-1 text-[11px]">
                <span className="bg-border h-px flex-1" />
                {i18n(day)}
                <span className="bg-border h-px flex-1" />
              </div>
            ) : null;
          lastDay = day;
          if (row.kind === "group_event") {
            return (
              <div key={row.id}>
                {divider}
                <p className="text-muted-foreground text-center text-xs">{payload === undefined ? "…" : groupEventText(payload)}</p>
              </div>
            );
          }
          const mine = row.direction !== "in";
          const view = messageView(payload);
          const actionable = !!payload && !row.recalled;
          const canUndo = mine && !!row.zalo_msg_id && Date.now() - row.ts < UNDO_WINDOW_MS;
          return (
            <div key={row.id}>
              {divider}
              <div className={cn("group/msg flex flex-col", mine ? "items-end" : "items-start")}>
                {!mine && isGroup && payload?.from_name && (
                  <span className="text-muted-foreground mb-0.5 px-1 text-[11px]">{payload.from_name}</span>
                )}
                <div className={cn("flex max-w-[85%] items-center gap-1", mine && "flex-row-reverse")}>
                  <div
                    className={cn(
                      "min-w-0 rounded-2xl px-3 py-2 text-sm break-words whitespace-pre-wrap",
                      mine ? "bg-blue-600 text-white" : "bg-muted",
                      row.recalled && "italic opacity-70",
                    )}
                  >
                    {row.recalled ? (
                      i18n("Tin đã thu hồi")
                    ) : payload === undefined ? (
                      "…"
                    ) : payload === null ? (
                      i18n("Không giải mã được tin này")
                    ) : (
                      <>
                        {payload.quote?.msg && (
                          <span className="mb-1 block border-l-2 border-current/40 pl-2 text-xs opacity-80">
                            {payload.quote.fromD ? `${payload.quote.fromD}: ` : ""}
                            {payload.quote.msg}
                          </span>
                        )}
                        {view.imageUrl && (
                          <a href={view.linkUrl ?? view.imageUrl} target="_blank" rel="noreferrer noopener">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={view.imageUrl} alt="" className="mb-1 max-h-64 rounded-lg" />
                          </a>
                        )}
                        {view.linkUrl && !view.imageUrl ? (
                          <a href={view.linkUrl} target="_blank" rel="noreferrer noopener" className="underline">
                            {view.text}
                          </a>
                        ) : (
                          view.text
                        )}
                      </>
                    )}
                  </div>
                  {actionable && (
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="size-7 shrink-0 opacity-60 group-hover/msg:opacity-100 focus-visible:opacity-100 md:opacity-0"
                          aria-label={i18n("Thao tác với tin")}
                        >
                          <MoreHorizontal className="size-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align={mine ? "end" : "start"}>
                        {row.zalo_msg_id && (
                          <div className="flex gap-0.5 px-1 py-1" role="group" aria-label={i18n("Thả cảm xúc")}>
                            {ZALO_REACTIONS.map((r) => (
                              <button
                                key={r.icon}
                                type="button"
                                title={i18n(r.label)}
                                className="hover:bg-accent rounded-md px-1 text-lg leading-7"
                                onClick={() => void run(() => reactPrivateMessage(thread.id, row.id, r.icon, payload?.cli_msg_id))}
                              >
                                {r.emoji}
                              </button>
                            ))}
                          </div>
                        )}
                        {row.zalo_msg_id && (
                          <DropdownMenuItem
                            onClick={() => {
                              setReplyTo({ row, payload: payload as OpenedPayload });
                              composerRef.current?.focus();
                            }}
                          >
                            <Reply className="size-4" />
                            {i18n("Trả lời")}
                          </DropdownMenuItem>
                        )}
                        {view.text && (
                          <DropdownMenuItem
                            onClick={() => {
                              void navigator.clipboard.writeText(view.text);
                              toast.success(i18n("Đã sao chép"));
                            }}
                          >
                            <Copy className="size-4" />
                            {i18n("Sao chép")}
                          </DropdownMenuItem>
                        )}
                        {view.text && (
                          <DropdownMenuItem onClick={() => setForwarding(view.text)}>
                            <Forward className="size-4" />
                            {i18n("Chuyển tiếp")}
                          </DropdownMenuItem>
                        )}
                        <DropdownMenuSeparator />
                        {canUndo && (
                          <DropdownMenuItem
                            onClick={() => void run(() => undoPrivateMessage(thread.id, row.id, payload?.cli_msg_id), refreshMessages)}
                          >
                            <Undo2 className="size-4" />
                            {i18n("Thu hồi")}
                          </DropdownMenuItem>
                        )}
                        <DropdownMenuItem
                          className="text-destructive"
                          onClick={() =>
                            void run(
                              () => deletePrivateMessage(thread.id, row.id, payload?.cli_msg_id, payload?.from_uid),
                              () => {
                                refreshMessages();
                                queryClient.invalidateQueries({ queryKey: KEYS.threads });
                              },
                            )
                          }
                        >
                          <Trash2 className="text-destructive size-4" />
                          {i18n("Xóa ở phía tôi")}
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  )}
                </div>
                <span className="text-muted-foreground mt-0.5 px-1 text-[10px]">
                  {new Date(row.ts).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })}
                  {row.direction === "device" && ` · ${i18n("từ điện thoại")}`}
                </span>
              </div>
            </div>
          );
        })}
        {pending.map((item) => (
          <div key={item.key} className="flex flex-col items-end">
            <div className={cn("max-w-[80%] rounded-2xl px-3 py-2 text-sm whitespace-pre-wrap", item.failed ? "bg-red-500/15" : "bg-blue-600/60 text-white")}>
              {item.text}
            </div>
            <span className="text-muted-foreground mt-0.5 px-1 text-[10px]">{item.failed ? i18n("Chưa gửi được") : i18n("Đang gửi...")}</span>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      <div className="space-y-2 border-t p-2">
        {replyTo && (
          <div className="bg-muted/60 flex items-center gap-2 rounded-lg px-2 py-1.5 text-xs">
            <Reply className="text-muted-foreground size-3.5 shrink-0" />
            <span className="min-w-0 flex-1 truncate">
              <span className="font-medium">{replyTo.payload.is_self ? i18n("Bạn") : (replyTo.payload.from_name ?? "")}: </span>
              {messageView(replyTo.payload).text}
            </span>
            <Button size="icon" variant="ghost" className="size-6" aria-label={i18n("Bỏ trả lời")} onClick={() => setReplyTo(null)}>
              <X className="size-3.5" />
            </Button>
          </div>
        )}
        {files.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {files.map((file, i) => (
              <span key={`${file.name}-${i}`} className="bg-muted flex max-w-56 items-center gap-1 rounded-md px-2 py-1 text-xs">
                <Paperclip className="size-3 shrink-0" />
                <span className="truncate">{file.name}</span>
                <button type="button" aria-label={i18n("Bỏ tệp")} onClick={() => setFiles((prev) => prev.filter((_, j) => j !== i))}>
                  <X className="size-3" />
                </button>
              </span>
            ))}
          </div>
        )}
        <div className="flex items-end gap-2">
          <input
            ref={fileInput}
            type="file"
            multiple
            className="hidden"
            onChange={(e) => {
              const picked = Array.from(e.target.files ?? []);
              if (picked.some((f) => f.size > MAX_FILE)) toast.error(i18n("Mỗi tệp tối đa 25 MB"));
              setFiles((prev) => [...prev, ...picked.filter((f) => f.size <= MAX_FILE)].slice(0, 10));
              e.target.value = "";
            }}
          />
          <Button
            size="icon"
            variant="ghost"
            aria-label={i18n("Đính kèm ảnh hoặc tệp")}
            disabled={!!replyTo}
            title={replyTo ? i18n("Zalo không cho trả lời kèm tệp; bỏ trả lời để đính kèm") : undefined}
            onClick={() => fileInput.current?.click()}
          >
            <Paperclip className="size-4" />
          </Button>
          <MentionTextarea
            ref={composerRef}
            registry={mentions}
            scheme="zalo"
            candidates={members ?? []}
            disabledMentions={!isGroup}
            value={text}
            rows={1}
            maxLength={4000}
            placeholder={isGroup ? i18n("Nhập tin nhắn, @ để nhắc") : i18n("Nhập tin nhắn")}
            className="max-h-40 min-h-10 resize-none"
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                void send();
              }
            }}
          />
          <Button size="icon" aria-label={i18n("Gửi")} disabled={!text.trim() && !files.length} onClick={() => void send()}>
            <Send className="size-4" />
          </Button>
        </div>
      </div>

      {groupOpen && (
        <ZaloGroupPanel
          open
          onOpenChange={setGroupOpen}
          api={groupApi}
          queryKey={["zalo-group", "private", thread.id]}
          canManageMembers
          canAdmin
          onLeft={() => setGroupOpen(false)}
        />
      )}
      {contactOpen && (
        <ContactSheet
          open
          onOpenChange={setContactOpen}
          channelId={channelId}
          thread={thread}
          fallbackName={name}
          onShare={() => {
            setContactOpen(false);
            setShareOpen(true);
          }}
        />
      )}
      <ShareDialog open={shareOpen} onOpenChange={setShareOpen} thread={thread} name={name} />
      <PollDialog open={pollOpen} onOpenChange={setPollOpen} api={groupApi} />
      <ForwardDialog
        open={forwarding !== null}
        onOpenChange={(v) => !v && setForwarding(null)}
        threadId={thread.id}
        text={forwarding ?? ""}
        options={forwardOptions.filter((o) => o.key !== `${thread.thread_type}:${thread.thread_id}`)}
      />
    </div>
  );
}
