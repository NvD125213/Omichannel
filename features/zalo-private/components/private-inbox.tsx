"use client";

import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  Info,
  KeyRound,
  Loader2,
  Lock,
  MessageSquarePlus,
  MoreHorizontal,
  Paperclip,
  Plus,
  QrCode,
  Reply,
  Share2,
  RefreshCw,
  Send,
  Trash2,
  TriangleAlert,
  UserRound,
  Users,
  X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { MentionTextarea, mentionPlainText, useMentionRegistry } from "@/components/mention/mention-textarea";
import { TicketCustomerSelect } from "@/features/tickets/ticket-list/components/ticket-customer-select";
import { asText } from "@/lib/i18n/translate";
import { useSearchParams } from "next/navigation";
import { CreateZaloGroupDialog } from "@/features/zalo-personal/groups-dialog";
import { ZALO_REACTIONS } from "@/services/chatwoot/zalo-personal";
import { useLocale } from "@/contexts/locale-context";
import { useSocket } from "@/contexts/socket-context";
import { ZaloGroupPanel } from "@/features/zalo-personal/group-panel";
import { ZaloPersonalLoginDialog } from "@/features/settings/channel/components/zalo-personal-login-dialog";
import { cn } from "@/lib/utils";
import type { ZaloPersonalChannel, ZaloPersonalLogin } from "@/services/chatwoot/zalo-personal";
import {
  createPrivateAccount,
  deletePrivateAccount,
  listPrivateAccounts,
  listPrivateMessages,
  listPrivateThreads,
  markPrivateThreadRead,
  privateGroupApi,
  privateLoginApi,
  reconnectPrivateAccount,
  reactPrivateMessage,
  sendPrivateFiles,
  sendPrivateReply,
  sendPrivateToPhone,
  sharePrivateThread,
  createPrivateGroup,
  type PrivateMessageRow,
  type PrivateThread,
} from "@/services/zalo-private";
import { groupEventText, messageView, useOpened, type OpenedPayload } from "../opened";
import { usePrivateVault } from "../vault";

const KEYS = {
  accounts: ["zalo-private", "accounts"] as const,
  threads: ["zalo-private", "threads"] as const,
  messages: (threadId: string) => ["zalo-private", "messages", threadId] as const,
};

const STATUS: Record<string, { label: string; tone: string }> = {
  connected: { label: "Đang kết nối", tone: "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300" },
  reconnecting: { label: "Đang nối lại", tone: "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300" },
  displaced: { label: "Bị ngắt tạm thời", tone: "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300" },
  need_login: { label: "Cần quét lại QR", tone: "border-red-500/40 bg-red-500/10 text-red-700 dark:text-red-300" },
  new: { label: "Chưa đăng nhập", tone: "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300" },
};

const initials = (name: string | null | undefined) =>
  (name ?? "?")
    .split(/\s+/)
    .filter(Boolean)
    .slice(-2)
    .map((part) => part[0])
    .join("")
    .toUpperCase() || "?";

function timeLabel(ts: number | null | undefined): string {
  if (!ts) return "";
  const date = new Date(ts);
  const now = new Date();
  if (date.toDateString() === now.toDateString()) {
    return date.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });
  }
  return date.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit" });
}

/** Tên cuộc trò chuyện suy từ tin mới nhất đã giải mã (máy chủ không giữ tên). */
function threadName(thread: PrivateThread, last: OpenedPayload | null | undefined): string {
  if (last?.thread_name) return last.thread_name;
  if (thread.thread_type === "user" && last && !last.is_self && last.from_name) return last.from_name;
  if (thread.thread_type === "group" && last?.data?.groupName) return String(last.data.groupName);
  return thread.thread_type === "group" ? "Nhóm Zalo" : "Người dùng Zalo";
}

/** Nội dung khách gõ không đi qua i18n (tránh bị hiểu nhầm thành khóa dịch hoặc tham số). */
function preview(
  row: PrivateMessageRow | null,
  opened: OpenedPayload | null | undefined,
  i18n: (text: string) => React.ReactNode,
): React.ReactNode {
  if (!row) return "";
  if (row.recalled) return i18n("Tin đã thu hồi");
  if (opened === undefined) return "…";
  if (opened === null) return i18n("Không giải mã được");
  if (row.kind === "group_event") return groupEventText(opened);
  const view = messageView(opened);
  const text = view.text || (view.imageUrl ? "[Hình ảnh]" : "");
  return (
    <>
      {row.direction !== "in" && <>{i18n("Bạn:")} </>}
      {text}
    </>
  );
}

// ---------------------------------------------------------------- Tài khoản

function AccountBar({
  account,
  accounts,
  onSelect,
  onAdd,
  onQr,
}: {
  account: ZaloPersonalChannel;
  accounts: ZaloPersonalChannel[];
  onSelect: (id: string) => void;
  onAdd: () => void;
  onQr: () => void;
}) {
  const { tx: i18n } = useLocale();
  const queryClient = useQueryClient();
  const vault = usePrivateVault();
  const [removing, setRemoving] = useState(false);
  const [removeOk, setRemoveOk] = useState(false);
  const [changing, setChanging] = useState(false);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const status = STATUS[account.status] ?? STATUS.new;
  const needsQr = account.status === "need_login" || account.status === "new" || !account.has_session;

  const reconnect = useMutation({
    mutationFn: () => reconnectPrivateAccount(account.id),
    onSuccess: (res) => {
      if (res.status_code >= 400) toast.error(res.message);
      queryClient.invalidateQueries({ queryKey: KEYS.accounts });
    },
  });
  const remove = useMutation({
    mutationFn: () => deletePrivateAccount(account.id),
    onSuccess: (res) => {
      if (res.status_code >= 400) toast.error(res.message);
      else toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ["zalo-private"] });
    },
  });

  return (
    <div className="bg-card flex flex-wrap items-center gap-3 rounded-xl border p-3">
      <Avatar className="size-10">
        {account.zalo_avatar && <AvatarImage src={account.zalo_avatar} alt="" />}
        <AvatarFallback>
          <UserRound className="size-5" />
        </AvatarFallback>
      </Avatar>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{account.zalo_name ?? account.name ?? i18n("Zalo của tôi")}</p>
        <p className="text-muted-foreground flex items-center gap-1 text-xs whitespace-nowrap">
          <Lock className="size-3" />
          {i18n("Chỉ bạn xem được")}
          {/* Màn hẹp: trạng thái nằm dưới tên để tên không bị cắt */}
          <Badge variant="outline" className={cn("ml-1 sm:hidden", status.tone)}>
            {i18n(status.label)}
          </Badge>
        </p>
      </div>
      <Badge variant="outline" className={cn("hidden sm:inline-flex", status.tone)}>
        {i18n(status.label)}
      </Badge>
      {needsQr ? (
        <Button size="sm" onClick={onQr}>
          <QrCode className="size-3.5" />
          {i18n("Quét mã QR")}
        </Button>
      ) : (
        account.status !== "connected" && (
          <Button size="sm" variant="outline" disabled={reconnect.isPending} onClick={() => reconnect.mutate()}>
            <RefreshCw className="size-3.5" />
            {i18n("Nối lại ngay")}
          </Button>
        )
      )}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button size="icon" variant="ghost" className="size-8" aria-label={i18n("Tùy chọn")}>
            <MoreHorizontal className="size-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {accounts.length > 1 &&
            accounts.map((item) => (
              <DropdownMenuItem key={item.id} onClick={() => onSelect(item.id)}>
                <UserRound className="size-4" />
                <span className={cn("truncate", item.id === account.id && "font-semibold")}>
                  {item.zalo_name ?? item.name ?? i18n("Zalo của tôi")}
                </span>
              </DropdownMenuItem>
            ))}
          <DropdownMenuItem onClick={onAdd}>
            <Plus className="size-4" />
            {i18n("Thêm tài khoản Zalo")}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={vault.lock}>
            <Lock className="size-4" />
            {i18n("Khóa hộp thư")}
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => setChanging(true)}>
            <KeyRound className="size-4" />
            {i18n("Đổi mật khẩu hộp thư")}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            className="text-destructive"
            onClick={() => {
              setRemoveOk(false);
              setRemoving(true);
            }}
          >
            <Trash2 className="size-4 text-destructive" />
            {i18n("Gỡ tài khoản Zalo")}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      {account.status === "displaced" && (
        <p className="text-muted-foreground w-full text-xs">
          {i18n("Tài khoản vừa mở Zalo Web ở nơi khác. Hệ thống tự nối lại sau vài phút; đóng Zalo Web để kênh ổn định.")}
        </p>
      )}

      <ConfirmDialog
        open={removing}
        onOpenChange={setRemoving}
        title={i18n("Gỡ tài khoản Zalo")}
        description={
          <div className="space-y-3">
            <p>{i18n("Hệ thống đăng xuất Zalo và xóa hẳn mọi tin đã lưu ở đây. Tin gốc vẫn còn trong ứng dụng Zalo của bạn.")}</p>
            <label className="flex cursor-pointer items-start gap-2 text-sm">
              <Checkbox checked={removeOk} onCheckedChange={(v) => setRemoveOk(v === true)} />
              <span>{i18n("Tôi hiểu tin đã lưu sẽ bị xóa.")}</span>
            </label>
          </div>
        }
        confirmText={i18n("Gỡ")}
        cancelText={i18n("Hủy")}
        confirmVariant="destructive"
        loading={remove.isPending}
        onConfirm={async () => {
          if (!removeOk) {
            toast.error(i18n("Hãy đánh dấu xác nhận trước"));
            return;
          }
          await remove.mutateAsync();
          setRemoving(false);
        }}
      />

      <Dialog open={changing} onOpenChange={setChanging}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>{i18n("Đổi mật khẩu hộp thư")}</DialogTitle>
            <DialogDescription>{i18n("Mã khôi phục cũ vẫn dùng được.")}</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="vault-new">{i18n("Mật khẩu mới")}</Label>
              <Input id="vault-new" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="vault-new2">{i18n("Nhập lại")}</Label>
              <Input id="vault-new2" type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
            </div>
          </div>
          <DialogFooter>
            <Button
              disabled={password.length < 8 || password !== confirm}
              onClick={async () => {
                try {
                  await vault.changePassword(password);
                  toast.success(i18n("Đã đổi mật khẩu hộp thư"));
                  setChanging(false);
                  setPassword("");
                  setConfirm("");
                } catch (error: any) {
                  toast.error(error?.message ?? i18n("Không đổi được mật khẩu"));
                }
              }}
            >
              {i18n("Lưu")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function ConnectCard({
  onCreated,
  onCancel,
}: {
  onCreated: (account: ZaloPersonalChannel, login: ZaloPersonalLogin) => void;
  onCancel?: () => void;
}) {
  const { tx: i18n } = useLocale();
  const queryClient = useQueryClient();
  const [accepted, setAccepted] = useState(false);
  const create = useMutation({
    mutationFn: () => createPrivateAccount("Zalo của tôi"),
    onSuccess: (res) => {
      if (res.status_code >= 400) {
        toast.error(res.message);
        return;
      }
      queryClient.invalidateQueries({ queryKey: KEYS.accounts });
      onCreated(res.data, res.data.login);
    },
    onError: (error: any) => toast.error(error?.response?.data?.message ?? i18n("Không tạo được kết nối")),
  });
  return (
    <div className="bg-card mx-auto w-full max-w-md space-y-4 rounded-2xl border p-6">
      <h2 className="text-lg font-semibold">{i18n("Nối Zalo của bạn")}</h2>
      <p className="text-muted-foreground text-sm">
        {i18n("Quét mã QR bằng Zalo trên điện thoại. Tin nhắn riêng và tin nhóm của bạn sẽ hiện ở đây, chỉ bạn xem được. Tài khoản đầu tiên miễn phí; tài khoản thêm tính vào gói của doanh nghiệp.")}
      </p>
      <div className="flex gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-xs leading-relaxed">
        <TriangleAlert className="mt-0.5 size-4 shrink-0 text-amber-600" />
        <div className="space-y-1">
          <p>{i18n("Đây là kênh không chính thức của Zalo. Tài khoản có thể bị Zalo hạn chế hoặc khóa.")}</p>
          <p>{i18n("Khi đã nối, không mở Zalo Web bằng tài khoản này ở trình duyệt khác. Ứng dụng Zalo trên điện thoại vẫn dùng bình thường.")}</p>
        </div>
      </div>
      <label className="flex cursor-pointer items-start gap-2 text-sm">
        <Checkbox checked={accepted} onCheckedChange={(v) => setAccepted(v === true)} />
        <span>{i18n("Tôi hiểu rủi ro và đây là tài khoản Zalo của tôi.")}</span>
      </label>
      <Button className="w-full" disabled={!accepted || create.isPending} onClick={() => create.mutate()}>
        {create.isPending ? <Loader2 className="size-4 animate-spin" /> : <QrCode className="size-4" />}
        {i18n("Lấy mã QR")}
      </Button>
      {onCancel && (
        <Button variant="ghost" className="w-full" onClick={onCancel}>
          {i18n("Hủy")}
        </Button>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- Danh sách và khung tin

function ThreadList({
  threads,
  selected,
  onSelect,
  opened,
}: {
  threads: PrivateThread[];
  selected: string | null;
  onSelect: (id: string) => void;
  opened: Record<string, OpenedPayload | null>;
}) {
  const { tx: i18n } = useLocale();
  const [term, setTerm] = useState("");
  const filtered = useMemo(() => {
    const q = term.trim().toLowerCase();
    if (!q) return threads;
    // Tìm ngay trong trình duyệt trên tên đã giải mã; máy chủ không tìm được vì không có nội dung đọc được
    return threads.filter((t) => threadName(t, t.last_message ? opened[t.last_message.id] : null).toLowerCase().includes(q));
  }, [threads, term, opened]);
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="p-2">
        <Input value={term} placeholder={i18n("Tìm cuộc trò chuyện")} onChange={(e) => setTerm(e.target.value)} />
      </div>
      {filtered.length === 0 ? (
        <p className="text-muted-foreground p-4 text-sm">
          {threads.length === 0 ? i18n("Chưa có tin nào. Tin mới tới tài khoản Zalo sẽ hiện ở đây.") : i18n("Không có kết quả")}
        </p>
      ) : (
        <ul className="min-h-0 flex-1 overflow-y-auto">
          {filtered.map((thread) => {
            const last = thread.last_message ? opened[thread.last_message.id] : null;
            const name = threadName(thread, last);
            return (
              <li key={thread.id}>
                <button
                  type="button"
                  onClick={() => onSelect(thread.id)}
                  className={cn(
                    "flex w-full items-center gap-3 px-3 py-2.5 text-left hover:bg-muted/60",
                    selected === thread.id && "bg-muted",
                  )}
                >
                  <Avatar className="size-10">
                    {last?.thread_avatar && <AvatarImage src={last.thread_avatar} alt="" />}
                    <AvatarFallback className="text-xs">
                      {thread.thread_type === "group" ? <Users className="size-4" /> : initials(name)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <p className={cn("truncate text-sm", thread.unread_count > 0 ? "font-semibold" : "font-medium")}>{name}</p>
                      <span className="text-muted-foreground shrink-0 text-[11px]">{timeLabel(thread.last_message_at)}</span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-muted-foreground truncate text-xs">{preview(thread.last_message, last, (t) => i18n(t))}</p>
                      {thread.unread_count > 0 && (
                        <span className="rounded-full bg-blue-600 px-1.5 text-[10px] font-medium text-white">
                          {thread.unread_count > 99 ? "99+" : thread.unread_count}
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

interface Pending {
  key: string;
  text: string;
  sentAt: number;
  failed?: boolean;
}

function ShareDialog({
  open,
  onOpenChange,
  thread,
  name,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  thread: PrivateThread;
  name: string;
}) {
  const { tx: i18n } = useLocale();
  const queryClient = useQueryClient();
  const [customerId, setCustomerId] = useState<string | undefined>();
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (open) setNote(i18n("Trao đổi qua Zalo với {name}.", { name: asText(name) }) as string);
  }, [open, name, i18n]);
  return (
    <Dialog open={open} onOpenChange={(v) => !busy && onOpenChange(v)}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{i18n("Chia sẻ với doanh nghiệp")}</DialogTitle>
          <DialogDescription>
            {i18n("Ghi một ghi chú vào hồ sơ khách hàng để đồng nghiệp biết bạn đang trao đổi với khách qua Zalo. Tin nhắn không được chép sang; chỉ nội dung bạn viết dưới đây.")}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label>{i18n("Khách hàng")}</Label>
            <TicketCustomerSelect value={customerId} onChange={setCustomerId} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="zp-share-note">{i18n("Ghi chú")}</Label>
            <Textarea id="zp-share-note" rows={4} maxLength={2000} value={note} onChange={(e) => setNote(e.target.value)} />
          </div>
        </div>
        <DialogFooter>
          <Button
            disabled={!customerId || !note.trim() || busy}
            onClick={async () => {
              if (!customerId) return;
              setBusy(true);
              try {
                const res = await sharePrivateThread(thread.id, customerId, note.trim());
                if (res.status_code >= 400) {
                  toast.error(res.message);
                  return;
                }
                toast.success(i18n("Đã ghi vào hồ sơ {name}", { name: asText(res.data.customer_name) }));
                queryClient.invalidateQueries({ queryKey: KEYS.threads });
                onOpenChange(false);
              } catch (error: any) {
                toast.error(error?.response?.data?.message ?? i18n("Chưa chia sẻ được"));
              } finally {
                setBusy(false);
              }
            }}
          >
            {busy && <Loader2 className="size-4 animate-spin" />}
            {i18n("Ghi vào hồ sơ khách hàng")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Conversation({
  thread,
  name,
  avatar,
  onBack,
}: {
  thread: PrivateThread;
  name: string;
  avatar: string | null;
  onBack: () => void;
}) {
  const { tx: i18n } = useLocale();
  const vault = usePrivateVault();
  const queryClient = useQueryClient();
  const [text, setText] = useState("");
  const [pending, setPending] = useState<Pending[]>([]);
  const [groupOpen, setGroupOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [replyTo, setReplyTo] = useState<{ row: PrivateMessageRow; payload: OpenedPayload } | null>(null);
  const [files, setFiles] = useState<File[]>([]);
  const fileInput = useRef<HTMLInputElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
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
  // Thành viên nhóm để gợi ý khi gõ @ (đi qua máy chủ, không lưu)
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

  // Tin vọng về từ Zalo thay cho bản đang gửi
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
      const res = sending.length
        ? await sendPrivateFiles(thread.id, sending, body)
        : await sendPrivateReply(thread.id, body, quote);
      if (res.status_code >= 400) throw new Error(res.message);
    } catch (error: any) {
      toast.error(error?.response?.data?.message ?? error?.message ?? i18n("Chưa gửi được"));
      setPending((prev) => prev.map((p) => (p.key === item.key ? { ...p, failed: true } : p)));
    }
  };

  const react = async (row: PrivateMessageRow, payload: OpenedPayload, icon: string, emoji: string) => {
    try {
      const res = await reactPrivateMessage(thread.id, row.id, icon, payload.cli_msg_id);
      if (res.status_code >= 400) toast.error(res.message);
      else toast.success(i18n("Đã thả {emoji}", { emoji }));
    } catch (error: any) {
      toast.error(error?.response?.data?.message ?? i18n("Chưa thả được cảm xúc"));
    }
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex items-center gap-3 border-b px-3 py-2">
        <Button size="icon" variant="ghost" className="size-8 md:hidden" aria-label={i18n("Quay lại")} onClick={onBack}>
          <ArrowLeft className="size-4" />
        </Button>
        <Avatar className="size-9">
          {avatar && <AvatarImage src={avatar} alt="" />}
          <AvatarFallback className="text-xs">{isGroup ? <Users className="size-4" /> : initials(name)}</AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{name}</p>
          {thread.shared_customer_id && (
            <p className="text-muted-foreground text-[11px]">{i18n("Đã chia sẻ với doanh nghiệp")}</p>
          )}
        </div>
        <Button size="sm" variant="ghost" aria-label={i18n("Chia sẻ với doanh nghiệp")} onClick={() => setShareOpen(true)}>
          <Share2 className="size-4" />
          <span className="hidden lg:inline">{i18n("Chia sẻ")}</span>
        </Button>
        {isGroup && (
          <Button size="sm" variant="outline" aria-label={i18n("Thông tin nhóm")} onClick={() => setGroupOpen(true)}>
            <Info className="size-4" />
            <span className="hidden sm:inline">{i18n("Thông tin nhóm")}</span>
          </Button>
        )}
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
        {rows.map((row) => {
          const payload = opened[row.id];
          if (row.kind === "group_event") {
            return (
              <p key={row.id} className="text-muted-foreground text-center text-xs">
                {payload === undefined ? "…" : groupEventText(payload)}
              </p>
            );
          }
          const mine = row.direction !== "in";
          const view = messageView(payload);
          const actionable = !!payload && !row.recalled && !!row.zalo_msg_id;
          return (
            <div key={row.id} className={cn("group/msg flex flex-col", mine ? "items-end" : "items-start")}>
              {!mine && isGroup && payload?.from_name && (
                <span className="text-muted-foreground mb-0.5 px-1 text-[11px]">{payload.from_name}</span>
              )}
              <div className={cn("flex max-w-[85%] items-center gap-1", mine && "flex-row-reverse")}>
                <div
                  className={cn(
                    "min-w-0 rounded-2xl px-3 py-2 text-sm whitespace-pre-wrap break-words",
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
                          {/* Ảnh từ máy chủ Zalo, không tối ưu qua next/image */}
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
                      <DropdownMenuItem onClick={() => setReplyTo({ row, payload: payload as OpenedPayload })}>
                        <Reply className="size-4" />
                        {i18n("Trả lời")}
                      </DropdownMenuItem>
                      <div className="flex gap-0.5 px-1 py-1" role="group" aria-label={i18n("Thả cảm xúc")}>
                        {ZALO_REACTIONS.map((r) => (
                          <button
                            key={r.icon}
                            type="button"
                            title={i18n(r.label)}
                            className="hover:bg-accent rounded-md px-1 text-lg leading-7"
                            onClick={() => void react(row, payload as OpenedPayload, r.icon, r.emoji)}
                          >
                            {r.emoji}
                          </button>
                        ))}
                      </div>
                    </DropdownMenuContent>
                  </DropdownMenu>
                )}
              </div>
              <span className="text-muted-foreground mt-0.5 px-1 text-[10px]">
                {new Date(row.ts).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })}
                {row.direction === "device" && ` · ${i18n("từ điện thoại")}`}
              </span>
            </div>
          );
        })}
        {pending.map((item) => (
          <div key={item.key} className="flex flex-col items-end">
            <div className={cn("max-w-[80%] rounded-2xl px-3 py-2 text-sm whitespace-pre-wrap", item.failed ? "bg-red-500/15" : "bg-blue-600/60 text-white")}>
              {item.text}
            </div>
            <span className="text-muted-foreground mt-0.5 px-1 text-[10px]">
              {item.failed ? i18n("Chưa gửi được") : i18n("Đang gửi...")}
            </span>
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
                <button
                  type="button"
                  aria-label={i18n("Bỏ tệp")}
                  onClick={() => setFiles((prev) => prev.filter((_, j) => j !== i))}
                >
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
              const tooBig = picked.find((f) => f.size > 25 * 1024 * 1024);
              if (tooBig) toast.error(i18n("Mỗi tệp tối đa 25 MB"));
              setFiles((prev) => [...prev, ...picked.filter((f) => f.size <= 25 * 1024 * 1024)].slice(0, 10));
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
            registry={mentions}
            scheme="zalo"
            candidates={members ?? []}
            disabledMentions={!isGroup}
            value={text}
            rows={1}
            maxLength={4000}
            placeholder={isGroup ? i18n("Nhập tin nhắn (gõ @ để nhắc thành viên)") : i18n("Nhập tin nhắn")}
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
      <ShareDialog open={shareOpen} onOpenChange={setShareOpen} thread={thread} name={name} />
    </div>
  );
}

function NewMessageDialog({ open, onOpenChange, channelId }: { open: boolean; onOpenChange: (v: boolean) => void; channelId: string }) {
  const { tx: i18n } = useLocale();
  const [phone, setPhone] = useState("");
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <Dialog open={open} onOpenChange={(v) => !busy && onOpenChange(v)}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{i18n("Nhắn tin mới")}</DialogTitle>
          <DialogDescription>{i18n("Nhắn cho một số điện thoại đăng ký Zalo.")}</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="zp-new-phone">{i18n("Số điện thoại")}</Label>
            <Input id="zp-new-phone" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="zp-new-text">{i18n("Tin nhắn")}</Label>
            <Textarea id="zp-new-text" rows={3} maxLength={4000} value={text} onChange={(e) => setText(e.target.value)} />
          </div>
        </div>
        <DialogFooter>
          <Button
            disabled={!phone.trim() || !text.trim() || busy}
            onClick={async () => {
              setBusy(true);
              try {
                const res = await sendPrivateToPhone(channelId, phone.trim(), text.trim());
                if (res.status_code >= 400) {
                  toast.error(res.message);
                  return;
                }
                toast.success(i18n("Đã gửi"));
                setPhone("");
                setText("");
                onOpenChange(false);
              } catch (error: any) {
                toast.error(error?.response?.data?.message ?? i18n("Chưa gửi được"));
              } finally {
                setBusy(false);
              }
            }}
          >
            {busy && <Loader2 className="size-4 animate-spin" />}
            {i18n("Gửi")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ---------------------------------------------------------------- Trang

export function PrivateInbox() {
  const { tx: i18n } = useLocale();
  const vault = usePrivateVault();
  const queryClient = useQueryClient();
  const { socket } = useSocket();
  const [login, setLogin] = useState<{ id: string; initial?: ZaloPersonalLogin | null } | null>(null);
  const searchParams = useSearchParams();
  const [selected, setSelected] = useState<string | null>(() => searchParams.get("thread"));
  const [composing, setComposing] = useState(false);
  const [creatingGroup, setCreatingGroup] = useState(false);
  const [adding, setAdding] = useState(false);
  const [accountId, setAccountId] = useState<string | null>(null);

  const accounts = useQuery({
    queryKey: KEYS.accounts,
    queryFn: async () => {
      const res = await listPrivateAccounts();
      if (res.status_code >= 400) throw new Error(res.message);
      return res.data;
    },
    refetchInterval: 30_000,
  });
  const accountList = accounts.data ?? [];
  const account = accountList.find((a) => a.id === accountId) ?? accountList[0] ?? null;

  const threads = useQuery({
    queryKey: KEYS.threads,
    enabled: !!account,
    queryFn: async () => {
      const res = await listPrivateThreads();
      if (res.status_code >= 400) throw new Error(res.message);
      return res.data;
    },
  });
  const allThreads = threads.data ?? [];
  const threadList = useMemo(() => allThreads.filter((t) => !account || t.channel_id === account.id), [allThreads, account]);
  const lastRows = useMemo(() => threadList.map((t) => t.last_message), [threadList]);

  // Mở từ thông báo: cuộc trò chuyện có thể thuộc tài khoản khác tài khoản đang chọn
  useEffect(() => {
    const target = allThreads.find((t) => t.id === selected);
    if (target && target.channel_id !== account?.id && accountList.some((a) => a.id === target.channel_id)) {
      setAccountId(target.channel_id);
    }
  }, [allThreads, selected, account?.id, accountList]);
  const openedLast = useOpened(lastRows, vault.secret);

  useEffect(() => {
    if (!socket) return;
    // Sự kiện không kèm nội dung: tải lại bản mã rồi giải ở đây
    const onEvent = (payload: { thread_id?: string }) => {
      queryClient.invalidateQueries({ queryKey: KEYS.threads });
      if (payload?.thread_id) queryClient.invalidateQueries({ queryKey: KEYS.messages(payload.thread_id) });
      else queryClient.invalidateQueries({ queryKey: ["zalo-private", "messages"] });
    };
    socket.on("zalo_private_event", onEvent);
    return () => {
      socket.off("zalo_private_event", onEvent);
    };
  }, [socket, queryClient]);

  if (accounts.isLoading) return <Skeleton className="h-40 w-full" />;
  if (accounts.isError) return <p className="py-16 text-center text-sm">{(accounts.error as Error).message}</p>;

  const loginDialog = (
    <ZaloPersonalLoginDialog
      tenantId=""
      loginApi={privateLoginApi}
      listKey={KEYS.accounts}
      channelId={login?.id ?? null}
      channelName={i18n("Zalo của tôi")}
      initial={login?.initial}
      onClose={() => setLogin(null)}
    />
  );

  if (!account || adding) {
    return (
      <>
        <ConnectCard
          onCreated={(acc, initial) => {
            setAdding(false);
            setAccountId(acc.id);
            setLogin({ id: acc.id, initial });
          }}
          onCancel={account ? () => setAdding(false) : undefined}
        />
        {loginDialog}
      </>
    );
  }

  const current = allThreads.find((t) => t.id === selected) ?? null;
  const currentLast = current?.last_message ? openedLast[current.last_message.id] : null;

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <AccountBar
        account={account}
        accounts={accountList}
        onSelect={(id) => {
          setAccountId(id);
          setSelected(null);
        }}
        onAdd={() => setAdding(true)}
        onQr={() => setLogin({ id: account.id })}
      />
      {/* Cao theo màn hình, không theo số tin: danh sách và tin nhắn cuộn bên trong */}
      <div className="bg-card flex h-[calc(100dvh-19rem)] min-h-[420px] overflow-hidden rounded-xl border md:h-[calc(100dvh-16.5rem)]">
        <div className={cn("flex w-full flex-col border-r md:w-80", current && "hidden md:flex")}>
          <div className="flex items-center justify-between border-b px-3 py-2">
            <p className="text-sm font-semibold">{i18n("Cuộc trò chuyện")}</p>
            <div className="flex gap-1">
              <Button size="sm" variant="ghost" aria-label={i18n("Tạo nhóm")} onClick={() => setCreatingGroup(true)}>
                <Users className="size-4" />
                <span className="hidden xl:inline">{i18n("Tạo nhóm")}</span>
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setComposing(true)}>
                <MessageSquarePlus className="size-4" />
                {i18n("Nhắn mới")}
              </Button>
            </div>
          </div>
          {threads.isLoading ? (
            <div className="space-y-2 p-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : (
            <ThreadList threads={threadList} selected={selected} onSelect={setSelected} opened={openedLast} />
          )}
        </div>
        <div className={cn("min-w-0 flex-1 flex-col", current ? "flex" : "hidden md:flex")}>
          {current ? (
            <Conversation
              key={current.id}
              thread={current}
              name={threadName(current, currentLast)}
              avatar={currentLast?.thread_avatar ?? null}
              onBack={() => setSelected(null)}
            />
          ) : (
            <div className="text-muted-foreground flex flex-1 items-center justify-center p-6 text-sm">
              {i18n("Chọn một cuộc trò chuyện")}
            </div>
          )}
        </div>
      </div>
      <NewMessageDialog open={composing} onOpenChange={setComposing} channelId={account.id} />
      <CreateZaloGroupDialog
        open={creatingGroup}
        onOpenChange={setCreatingGroup}
        findUser={(phone) => privateGroupApi("", account.id).findUser(phone)}
        create={(name, ids) => createPrivateGroup(account.id, name, ids)}
      />
      {loginDialog}
    </div>
  );
}
