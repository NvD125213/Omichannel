"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Check,
  KeyRound,
  Loader2,
  Lock,
  MessageCircle,
  MessageSquarePlus,
  Plus,
  QrCode,
  RefreshCw,
  Search,
  Trash2,
  TriangleAlert,
  UserPlus,
  UserRound,
  Users,
  X,
  Contact,
  BellOff,
  Pin,
} from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useLocale } from "@/contexts/locale-context";
import { useSocket } from "@/contexts/socket-context";
import { ZaloPersonalLoginDialog } from "@/features/settings/channel/components/zalo-personal-login-dialog";
import { CreateZaloGroupDialog } from "@/features/zalo-personal/groups-dialog";
import { asText } from "@/lib/i18n/translate";
import { cn } from "@/lib/utils";
import type { ZaloPersonalChannel, ZaloPersonalLogin } from "@/services/chatwoot/zalo-personal";
import {
  createPrivateAccount,
  createPrivateGroup,
  getFriendRequests,
  getPrivateDirectory,
  listPrivateAccounts,
  listPrivateThreads,
  openPrivateThread,
  privateFriendAction,
  privateGroupApi,
  privateLoginApi,
  reconnectPrivateAccount,
  type FriendAction,
  type FriendRequestItem,
  type PrivateThread,
} from "@/services/zalo-private";
import { useOpened, type OpenedPayload } from "../opened";
import {
  KEYS,
  PeerAvatar,
  STATUS,
  matches,
  preview,
  threadAvatar,
  threadName,
  timeLabel,
  type Directory,
} from "../shared";
import { usePrivateVault } from "../vault";
import { Conversation } from "./conversation";
import { AddFriendDialog, ChangePasswordDialog, NewMessageDialog, RemoveAccountDialog, type ForwardOption } from "./dialogs";

type Section = "chats" | "friends" | "groups" | "requests";

const SECTIONS: { value: Section; label: string; icon: typeof MessageCircle }[] = [
  { value: "chats", label: "Trò chuyện", icon: MessageCircle },
  { value: "friends", label: "Danh bạ", icon: Contact },
  { value: "groups", label: "Nhóm", icon: Users },
  { value: "requests", label: "Lời mời", icon: UserPlus },
];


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

// ---------------------------------------------------------------- Thanh tài khoản và điều hướng

function AccountMenu({
  account,
  accounts,
  onSelect,
  onAdd,
  onQr,
  onReconnect,
  onChangePassword,
  onRemove,
  compact,
}: {
  account: ZaloPersonalChannel;
  accounts: ZaloPersonalChannel[];
  onSelect: (id: string) => void;
  onAdd: () => void;
  onQr: () => void;
  onReconnect: () => void;
  onChangePassword: () => void;
  onRemove: () => void;
  compact?: boolean;
}) {
  const { tx: i18n } = useLocale();
  const vault = usePrivateVault();
  const status = STATUS[account.status] ?? STATUS.new;
  const ok = account.status === "connected";
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className={cn("relative rounded-full focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none", compact ? "" : "mx-auto")}
          aria-label={i18n("Tài khoản Zalo")}
        >
          <PeerAvatar name={account.zalo_name ?? account.name} avatar={account.zalo_avatar} className="size-10" />
          <span
            className={cn(
              "border-background absolute right-0 bottom-0 size-3 rounded-full border-2",
              ok ? "bg-emerald-500" : account.status === "need_login" ? "bg-red-500" : "bg-amber-500",
            )}
          />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" side={compact ? "bottom" : "right"} className="w-64">
        <DropdownMenuLabel className="space-y-1">
          <span className="block truncate">{account.zalo_name ?? account.name ?? i18n("Zalo của tôi")}</span>
          <Badge variant="outline" className={status.tone}>
            {i18n(status.label)}
          </Badge>
        </DropdownMenuLabel>
        {(account.status === "need_login" || account.status === "new" || !account.has_session) && (
          <DropdownMenuItem onClick={onQr}>
            <QrCode className="size-4" />
            {i18n("Quét mã QR")}
          </DropdownMenuItem>
        )}
        {account.has_session && !ok && (
          <DropdownMenuItem onClick={onReconnect}>
            <RefreshCw className="size-4" />
            {i18n("Nối lại ngay")}
          </DropdownMenuItem>
        )}
        {accounts.length > 1 && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuLabel className="text-muted-foreground text-xs font-normal">{i18n("Chuyển tài khoản")}</DropdownMenuLabel>
            {accounts.map((item) => (
              <DropdownMenuItem key={item.id} onClick={() => onSelect(item.id)}>
                <PeerAvatar name={item.zalo_name ?? item.name} avatar={item.zalo_avatar} className="size-6" />
                <span className="min-w-0 flex-1 truncate">{item.zalo_name ?? item.name ?? i18n("Zalo của tôi")}</span>
                {item.id === account.id && <Check className="size-4" />}
              </DropdownMenuItem>
            ))}
          </>
        )}
        <DropdownMenuItem onClick={onAdd}>
          <Plus className="size-4" />
          {i18n("Thêm tài khoản Zalo")}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={vault.lock}>
          <Lock className="size-4" />
          {i18n("Khóa hộp thư")}
        </DropdownMenuItem>
        <DropdownMenuItem onClick={onChangePassword}>
          <KeyRound className="size-4" />
          {i18n("Đổi mật khẩu hộp thư")}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem className="text-destructive" onClick={onRemove}>
          <Trash2 className="text-destructive size-4" />
          {i18n("Gỡ tài khoản này")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function NavButton({
  active,
  label,
  icon: Icon,
  badge,
  onClick,
  compact,
}: {
  active: boolean;
  label: string;
  icon: typeof MessageCircle;
  badge?: number;
  onClick: () => void;
  compact?: boolean;
}) {
  const { tx: i18n } = useLocale();
  return (
    <button
      type="button"
      aria-label={String(i18n(label))}
      aria-current={active ? "page" : undefined}
      onClick={onClick}
      className={cn(
        "relative flex flex-col items-center justify-center gap-0.5 rounded-lg text-[10px] font-medium transition-colors",
        compact ? "h-11 flex-1 md:h-14 md:w-14 md:flex-none" : "h-14 w-14",
        active ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-muted hover:text-foreground",
      )}
    >
      <Icon className="size-5" />
      {i18n(label)}
      {!!badge && (
        <span className="absolute top-1 right-1.5 min-w-4 rounded-full bg-red-500 px-1 text-center text-[10px] leading-4 text-white">
          {badge > 99 ? "99+" : badge}
        </span>
      )}
    </button>
  );
}

// ---------------------------------------------------------------- Danh sách theo mục

function Row({
  avatar,
  name,
  group,
  title,
  subtitle,
  meta,
  active,
  onClick,
  actions,
}: {
  avatar: string | null;
  name: string;
  group?: boolean;
  title: ReactNode;
  subtitle?: ReactNode;
  meta?: ReactNode;
  active?: boolean;
  onClick?: () => void;
  actions?: ReactNode;
}) {
  return (
    <li className={cn("flex items-center gap-3 px-3 py-2.5", onClick && "hover:bg-muted/60 cursor-pointer", active && "bg-muted")} onClick={onClick}>
      <PeerAvatar name={name} avatar={avatar} group={group} />
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-2">
          <div className="min-w-0 truncate text-sm">{title}</div>
          {meta}
        </div>
        {subtitle && <div className="text-muted-foreground truncate text-xs">{subtitle}</div>}
      </div>
      {actions}
    </li>
  );
}

function Empty({ children }: { children: ReactNode }) {
  return <p className="text-muted-foreground px-4 py-8 text-center text-sm">{children}</p>;
}

function RequestsList({ channelId, term, onOpen }: { channelId: string; term: string; onOpen: (userId: string) => void }) {
  const { tx: i18n } = useLocale();
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState<string | null>(null);
  const requests = useQuery({
    queryKey: KEYS.requests(channelId),
    staleTime: 60_000,
    queryFn: async () => {
      const res = await getFriendRequests(channelId);
      if (res.status_code >= 400) throw new Error(res.message);
      return res.data;
    },
    retry: false,
  });
  const act = async (action: FriendAction, user: FriendRequestItem) => {
    setBusy(`${action}:${user.id}`);
    try {
      const res = await privateFriendAction(channelId, action, user.id);
      if (res.status_code >= 400) toast.error(res.message);
      else toast.success(res.message);
      await queryClient.invalidateQueries({ queryKey: KEYS.requests(channelId) });
      queryClient.invalidateQueries({ queryKey: KEYS.directory(channelId) });
    } catch (error: any) {
      toast.error(error?.response?.data?.message ?? i18n("Thao tác thất bại"));
    } finally {
      setBusy(null);
    }
  };
  if (requests.isLoading) return <ListSkeleton />;
  if (requests.isError) return <Empty>{(requests.error as Error).message}</Empty>;
  const data = requests.data ?? { received: [], sent: [], suggested: [] };
  const section = (label: string, items: FriendRequestItem[], render: (u: FriendRequestItem) => ReactNode) => {
    const list = items.filter((u) => matches(term, u.name, u.phone));
    if (!list.length) return null;
    return (
      <>
        <li className="text-muted-foreground bg-muted/40 px-3 py-1.5 text-[11px] font-semibold tracking-wide uppercase">
          {i18n(label)} ({list.length})
        </li>
        {list.map(render)}
      </>
    );
  };
  const small = (action: FriendAction, user: FriendRequestItem, label: string, variant: "default" | "outline" = "outline") => (
    <Button
      size="sm"
      variant={variant}
      className="h-7 px-2 text-xs"
      disabled={busy !== null}
      onClick={(e) => {
        e.stopPropagation();
        void act(action, user);
      }}
    >
      {busy === `${action}:${user.id}` ? <Loader2 className="size-3 animate-spin" /> : i18n(label)}
    </Button>
  );
  const total = data.received.length + data.sent.length + data.suggested.length;
  if (!total) return <Empty>{i18n("Không có lời mời kết bạn nào.")}</Empty>;
  return (
    <ul className="min-h-0 flex-1 overflow-y-auto">
      {section("Đã nhận", data.received, (u) => (
        <Row
          key={`r${u.id}`}
          avatar={u.avatar}
          name={u.name ?? ""}
          title={<span className="font-medium">{u.name}</span>}
          subtitle={u.message}
          onClick={() => onOpen(u.id)}
          actions={
            <div className="flex gap-1">
              {small("accept", u, "Đồng ý", "default")}
              {small("reject", u, "Từ chối")}
            </div>
          }
        />
      ))}
      {section("Đã gửi", data.sent, (u) => (
        <Row
          key={`s${u.id}`}
          avatar={u.avatar}
          name={u.name ?? ""}
          title={u.name}
          subtitle={u.message}
          onClick={() => onOpen(u.id)}
          actions={small("undo", u, "Thu hồi")}
        />
      ))}
      {section("Gợi ý kết bạn", data.suggested, (u) => (
        <Row key={`g${u.id}`} avatar={u.avatar} name={u.name ?? ""} title={u.name} subtitle={u.phone} actions={small("send", u, "Kết bạn")} />
      ))}
    </ul>
  );
}

function ListSkeleton() {
  return (
    <div className="space-y-2 p-3">
      {Array.from({ length: 6 }).map((_, i) => (
        <Skeleton key={i} className="h-12 w-full" />
      ))}
    </div>
  );
}

// ---------------------------------------------------------------- Trang

export function PrivateInbox() {
  const { tx: i18n } = useLocale();
  const vault = usePrivateVault();
  const queryClient = useQueryClient();
  const { socket } = useSocket();
  const searchParams = useSearchParams();
  const [login, setLogin] = useState<{ id: string; initial?: ZaloPersonalLogin | null } | null>(null);
  const [selected, setSelected] = useState<string | null>(() => searchParams.get("thread"));
  const [section, setSection] = useState<Section>("chats");
  const [term, setTerm] = useState("");
  const [onlyUnread, setOnlyUnread] = useState(false);
  const [dialog, setDialog] = useState<"message" | "group" | "friend" | "password" | "remove" | null>(null);
  const [adding, setAdding] = useState(false);
  const [accountId, setAccountId] = useState<string | null>(null);
  const [opening, setOpening] = useState<string | null>(null);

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
  const channelId = account?.id ?? "";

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
  const threadList = useMemo(() => allThreads.filter((t) => t.channel_id === channelId), [allThreads, channelId]);
  const lastRows = useMemo(() => threadList.map((t) => t.last_message), [threadList]);
  const openedLast = useOpened(lastRows, vault.secret);

  const directoryQuery = useQuery({
    queryKey: KEYS.directory(channelId),
    enabled: !!channelId && account?.status === "connected",
    staleTime: 5 * 60_000,
    queryFn: async () => {
      const res = await getPrivateDirectory(channelId);
      if (res.status_code >= 400) throw new Error(res.message);
      return res.data;
    },
    retry: false,
  });
  const requestsQuery = useQuery({
    queryKey: KEYS.requests(channelId),
    enabled: !!channelId && account?.status === "connected",
    staleTime: 60_000,
    queryFn: async () => {
      const res = await getFriendRequests(channelId);
      if (res.status_code >= 400) throw new Error(res.message);
      return res.data;
    },
    retry: false,
  });
  const friends = directoryQuery.data?.friends ?? [];
  const groups = directoryQuery.data?.groups ?? [];
  const directory: Directory = useMemo(() => {
    const map: Directory = new Map();
    friends.forEach((f) => map.set(`user:${f.id}`, { name: f.name, avatar: f.avatar }));
    groups.forEach((g) => map.set(`group:${g.id}`, { name: g.name, avatar: g.avatar }));
    return map;
  }, [friends, groups]);
  const threadByZalo = useMemo(() => {
    const map = new Map<string, PrivateThread>();
    threadList.forEach((t) => t.thread_id && map.set(`${t.thread_type}:${t.thread_id}`, t));
    return map;
  }, [threadList]);

  // Mở từ thông báo: cuộc trò chuyện có thể thuộc tài khoản khác tài khoản đang chọn
  useEffect(() => {
    const target = allThreads.find((t) => t.id === selected);
    if (target && target.channel_id !== account?.id && accountList.some((a) => a.id === target.channel_id)) {
      setAccountId(target.channel_id);
    }
  }, [allThreads, selected, account?.id, accountList]);

  useEffect(() => {
    if (!socket) return;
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

  const reconnect = useMutation({
    mutationFn: () => reconnectPrivateAccount(channelId),
    onSuccess: (res) => {
      if (res.status_code >= 400) toast.error(res.message);
      queryClient.invalidateQueries({ queryKey: KEYS.accounts });
    },
  });

  /** Mở (hoặc tạo dòng rỗng cho) cuộc trò chuyện với một người bạn hay một nhóm chưa có tin. */
  const openWith = async (type: "user" | "group", zaloId: string) => {
    const existing = threadByZalo.get(`${type}:${zaloId}`);
    if (existing) {
      setSelected(existing.id);
      setSection("chats");
      return;
    }
    setOpening(`${type}:${zaloId}`);
    try {
      const res = await openPrivateThread(channelId, type, zaloId);
      if (res.status_code >= 400) {
        toast.error(res.message);
        return;
      }
      await queryClient.invalidateQueries({ queryKey: KEYS.threads });
      setSelected(res.data.id);
      setSection("chats");
    } catch (error: any) {
      toast.error(error?.response?.data?.message ?? i18n("Không mở được cuộc trò chuyện"));
    } finally {
      setOpening(null);
    }
  };

  const forwardOptions: ForwardOption[] = useMemo(() => {
    const seen = new Set<string>();
    const out: ForwardOption[] = [];
    threadList.forEach((t) => {
      if (!t.thread_id) return;
      const key = `${t.thread_type}:${t.thread_id}`;
      seen.add(key);
      const last = t.last_message ? openedLast[t.last_message.id] : null;
      out.push({ key, thread_type: t.thread_type, thread_id: t.thread_id, name: threadName(t, last, directory), avatar: threadAvatar(t, last, directory) });
    });
    friends.forEach((f) => !seen.has(`user:${f.id}`) && out.push({ key: `user:${f.id}`, thread_type: "user", thread_id: f.id, name: f.name ?? f.id, avatar: f.avatar }));
    groups.forEach((g) => !seen.has(`group:${g.id}`) && out.push({ key: `group:${g.id}`, thread_type: "group", thread_id: g.id, name: g.name ?? g.id, avatar: g.avatar }));
    return out;
  }, [threadList, openedLast, directory, friends, groups]);

  if (accounts.isLoading) return <Skeleton className="h-[calc(100dvh-12rem)] w-full" />;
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
  const unreadTotal = threadList.reduce((sum, t) => sum + (t.muted ? 0 : t.unread_count), 0);
  const receivedCount = requestsQuery.data?.received.length ?? 0;
  const disconnected = account.status !== "connected";

  const chats = threadList.filter((t) => {
    if (onlyUnread && !t.unread_count) return false;
    const last = t.last_message ? openedLast[t.last_message.id] : null;
    return matches(term, threadName(t, last, directory));
  });

  const sectionHeader: Record<Section, { title: string; actions: ReactNode }> = {
    chats: {
      title: "Trò chuyện",
      actions: (
        <Button size="icon" variant="ghost" className="size-8" aria-label={i18n("Nhắn theo số điện thoại")} title={String(i18n("Nhắn theo số điện thoại"))} onClick={() => setDialog("message")}>
          <MessageSquarePlus className="size-4" />
        </Button>
      ),
    },
    friends: {
      title: "Danh bạ",
      actions: (
        <Button size="icon" variant="ghost" className="size-8" aria-label={i18n("Thêm bạn")} title={String(i18n("Thêm bạn"))} onClick={() => setDialog("friend")}>
          <UserPlus className="size-4" />
        </Button>
      ),
    },
    groups: {
      title: "Nhóm",
      actions: (
        <Button size="icon" variant="ghost" className="size-8" aria-label={i18n("Tạo nhóm")} title={String(i18n("Tạo nhóm"))} onClick={() => setDialog("group")}>
          <Plus className="size-4" />
        </Button>
      ),
    },
    requests: {
      title: "Lời mời kết bạn",
      actions: (
        <Button size="icon" variant="ghost" className="size-8" aria-label={i18n("Thêm bạn")} title={String(i18n("Thêm bạn"))} onClick={() => setDialog("friend")}>
          <UserPlus className="size-4" />
        </Button>
      ),
    },
  };

  const directoryState = (list: ReactNode) =>
    disconnected ? (
      <Empty>{i18n("Tài khoản đang mất kết nối nên chưa tải được danh bạ.")}</Empty>
    ) : directoryQuery.isLoading ? (
      <ListSkeleton />
    ) : directoryQuery.isError ? (
      <Empty>{(directoryQuery.error as Error).message}</Empty>
    ) : (
      list
    );

  const opener = (type: "user" | "group", id: string) => opening === `${type}:${id}` && <Loader2 className="text-muted-foreground size-4 animate-spin" />;

  const navProps = (value: Section) => ({
    active: section === value,
    onClick: () => {
      // Mỗi mục tìm theo kiểu riêng (tên, số điện thoại): chuyển mục thì bắt đầu lại
      if (value !== section) setTerm("");
      setSection(value);
      if (value !== "chats") setSelected(null);
    },
    badge: value === "chats" ? unreadTotal : value === "requests" ? receivedCount : undefined,
  });

  const accountMenu = (compact?: boolean) => (
    <AccountMenu
      compact={compact}
      account={account}
      accounts={accountList}
      onSelect={(id) => {
        setAccountId(id);
        setSelected(null);
      }}
      onAdd={() => setAdding(true)}
      onQr={() => setLogin({ id: account.id })}
      onReconnect={() => reconnect.mutate()}
      onChangePassword={() => setDialog("password")}
      onRemove={() => setDialog("remove")}
    />
  );

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2">
      {disconnected && (
        <div className="flex flex-wrap items-center gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-sm">
          <TriangleAlert className="size-4 shrink-0 text-amber-600" />
          <span className="min-w-0 flex-1">
            {account.status === "displaced"
              ? i18n("Tài khoản vừa mở Zalo Web ở nơi khác. Hệ thống tự nối lại sau vài phút; đóng Zalo Web để kênh ổn định.")
              : account.status === "need_login" || !account.has_session
                ? i18n("Phiên Zalo đã hết hạn. Quét lại mã QR để nhận tin mới.")
                : i18n("Đang nối lại với Zalo...")}
          </span>
          {account.status === "need_login" || !account.has_session ? (
            <Button size="sm" onClick={() => setLogin({ id: account.id })}>
              <QrCode className="size-3.5" />
              {i18n("Quét mã QR")}
            </Button>
          ) : (
            <Button size="sm" variant="outline" disabled={reconnect.isPending} onClick={() => reconnect.mutate()}>
              <RefreshCw className="size-3.5" />
              {i18n("Nối lại ngay")}
            </Button>
          )}
        </div>
      )}

      {/* Cao theo màn hình, không theo số tin: mọi cột cuộn bên trong */}
      <div className="bg-card flex h-[calc(100dvh-13rem)] min-h-[440px] flex-col overflow-hidden rounded-xl border md:h-[calc(100dvh-12.5rem)] md:flex-row">
        {/* Thanh dọc (màn rộng) / ngang (điện thoại) */}
        <nav className={cn("bg-muted/30 flex shrink-0 items-center gap-1 border-b p-1.5 md:w-[72px] md:flex-col md:border-r md:border-b-0 md:py-3", current && "hidden md:flex")}>
          <div className="px-1 md:mb-3 md:px-0">{accountMenu(true)}</div>
          {SECTIONS.map((s) => (
            <NavButton key={s.value} compact label={s.label} icon={s.icon} {...navProps(s.value)} />
          ))}
        </nav>

        {/* Cột danh sách */}
        <div className={cn("flex min-h-0 w-full flex-col border-r md:w-80 md:shrink-0", current && "hidden md:flex")}>
          <div className="flex items-center justify-between gap-2 px-3 pt-3 pb-2">
            <h2 className="text-base font-semibold">{i18n(sectionHeader[section].title)}</h2>
            <div className="flex items-center gap-0.5">
              {section !== "chats" && section !== "requests" && (
                <Button
                  size="icon"
                  variant="ghost"
                  className="size-8"
                  aria-label={i18n("Tải lại danh bạ")}
                  title={String(i18n("Tải lại danh bạ"))}
                  disabled={directoryQuery.isFetching}
                  onClick={async () => {
                    const res = await getPrivateDirectory(channelId, true);
                    if (res.status_code < 400) queryClient.setQueryData(KEYS.directory(channelId), res.data);
                  }}
                >
                  <RefreshCw className={cn("size-4", directoryQuery.isFetching && "animate-spin")} />
                </Button>
              )}
              {sectionHeader[section].actions}
            </div>
          </div>
          <div className="px-3 pb-2">
            <div className="relative">
              <Search className="text-muted-foreground absolute top-2.5 left-2.5 size-4" />
              <Input
                className="pr-8 pl-8"
                value={term}
                placeholder={String(i18n(section === "friends" || section === "requests" ? "Tìm theo tên hoặc số điện thoại" : "Tìm kiếm"))}
                onChange={(e) => setTerm(e.target.value)}
              />
              {term && (
                <button type="button" aria-label={i18n("Xóa tìm kiếm")} className="text-muted-foreground absolute top-2.5 right-2.5" onClick={() => setTerm("")}>
                  <X className="size-4" />
                </button>
              )}
            </div>
            {section === "chats" && (
              <div className="mt-2 flex gap-1">
                {[
                  { value: false, label: "Tất cả" },
                  { value: true, label: "Chưa đọc" },
                ].map((f) => (
                  <Button
                    key={f.label}
                    size="sm"
                    variant={onlyUnread === f.value ? "secondary" : "ghost"}
                    className="h-7 rounded-full px-3 text-xs"
                    onClick={() => setOnlyUnread(f.value)}
                  >
                    {i18n(f.label)}
                  </Button>
                ))}
              </div>
            )}
          </div>

          {section === "chats" &&
            (threads.isLoading ? (
              <ListSkeleton />
            ) : chats.length === 0 ? (
              <Empty>
                {threadList.length === 0
                  ? i18n("Chưa có tin nào. Mở Danh bạ hoặc Nhóm để bắt đầu trò chuyện.")
                  : i18n("Không có kết quả")}
              </Empty>
            ) : (
              <ul className="min-h-0 flex-1 overflow-y-auto">
                {chats.map((thread) => {
                  const last = thread.last_message ? openedLast[thread.last_message.id] : null;
                  const name = threadName(thread, last, directory);
                  const unread = thread.unread_count > 0;
                  return (
                    <Row
                      key={thread.id}
                      avatar={threadAvatar(thread, last, directory)}
                      name={name}
                      group={thread.thread_type === "group"}
                      active={selected === thread.id}
                      onClick={() => setSelected(thread.id)}
                      title={
                        <span className="flex items-center gap-1">
                          <span className={cn("truncate", unread ? "font-semibold" : "font-medium")}>{name}</span>
                          {thread.pinned && <Pin className="text-muted-foreground size-3 shrink-0" />}
                          {thread.muted && <BellOff className="text-muted-foreground size-3 shrink-0" />}
                        </span>
                      }
                      meta={<span className="text-muted-foreground shrink-0 text-[11px]">{timeLabel(thread.last_message_at)}</span>}
                      subtitle={
                        <span className="flex items-center justify-between gap-2">
                          <span className={cn("truncate", unread && "text-foreground")}>{preview(thread.last_message, last, (t) => i18n(t))}</span>
                          {unread && (
                            <span className={cn("rounded-full px-1.5 text-[10px] font-medium text-white", thread.muted ? "bg-muted-foreground" : "bg-blue-600")}>
                              {thread.unread_count > 99 ? "99+" : thread.unread_count}
                            </span>
                          )}
                        </span>
                      }
                    />
                  );
                })}
              </ul>
            ))}

          {section === "friends" &&
            directoryState(
              (() => {
                const list = friends.filter((f) => matches(term, f.name, f.phone));
                return list.length === 0 ? (
                  <Empty>{friends.length ? i18n("Không có kết quả") : i18n("Chưa có bạn bè nào.")}</Empty>
                ) : (
                  <ul className="min-h-0 flex-1 overflow-y-auto">
                    <li className="text-muted-foreground px-3 py-1 text-[11px]">{i18n("{n} bạn bè", { n: asText(list.length) })}</li>
                    {list.map((f) => (
                      <Row
                        key={f.id}
                        avatar={f.avatar}
                        name={f.name ?? ""}
                        onClick={() => void openWith("user", f.id)}
                        title={<span className="font-medium">{f.name ?? f.id}</span>}
                        subtitle={threadByZalo.has(`user:${f.id}`) ? i18n("Đã có trò chuyện") : f.phone}
                        actions={opener("user", f.id)}
                      />
                    ))}
                  </ul>
                );
              })(),
            )}

          {section === "groups" &&
            directoryState(
              (() => {
                const list = groups.filter((g) => matches(term, g.name));
                return list.length === 0 ? (
                  <Empty>{groups.length ? i18n("Không có kết quả") : i18n("Chưa tham gia nhóm nào.")}</Empty>
                ) : (
                  <ul className="min-h-0 flex-1 overflow-y-auto">
                    <li className="text-muted-foreground px-3 py-1 text-[11px]">{i18n("{n} nhóm", { n: asText(list.length) })}</li>
                    {list.map((g) => {
                      const thread = threadByZalo.get(`group:${g.id}`);
                      return (
                        <Row
                          key={g.id}
                          avatar={g.avatar}
                          name={g.name ?? ""}
                          group
                          onClick={() => void openWith("group", g.id)}
                          title={<span className="font-medium">{g.name ?? g.id}</span>}
                          subtitle={
                            <>
                              {g.total_members != null ? i18n("{n} thành viên", { n: asText(g.total_members) }) : ""}
                              {thread ? "" : ` · ${i18n("chưa có tin")}`}
                            </>
                          }
                          actions={opener("group", g.id)}
                        />
                      );
                    })}
                  </ul>
                );
              })(),
            )}

          {section === "requests" &&
            (disconnected ? (
              <Empty>{i18n("Tài khoản đang mất kết nối.")}</Empty>
            ) : (
              <RequestsList channelId={channelId} term={term} onOpen={(id) => void openWith("user", id)} />
            ))}
        </div>

        {/* Khung trò chuyện */}
        <div className={cn("min-w-0 flex-1 flex-col", current ? "flex" : "hidden md:flex")}>
          {current ? (
            <Conversation
              key={current.id}
              thread={current}
              channelId={channelId}
              name={threadName(current, currentLast as OpenedPayload | null, directory)}
              avatar={threadAvatar(current, currentLast as OpenedPayload | null, directory)}
              forwardOptions={forwardOptions}
              onBack={() => setSelected(null)}
            />
          ) : (
            <div className="text-muted-foreground flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center text-sm">
              <span className="bg-primary/10 text-primary flex size-14 items-center justify-center rounded-full">
                <Lock className="size-6" />
              </span>
              <p className="text-foreground font-medium">{i18n("Zalo của tôi")}</p>
              <p className="max-w-sm">{i18n("Chọn một cuộc trò chuyện, hoặc mở Danh bạ, Nhóm để nhắn cho người chưa có tin. Tin nhắn được mã hóa, chỉ bạn đọc được.")}</p>
            </div>
          )}
        </div>
      </div>

      <NewMessageDialog open={dialog === "message"} onOpenChange={(v) => setDialog(v ? "message" : null)} channelId={channelId} />
      <AddFriendDialog open={dialog === "friend"} onOpenChange={(v) => setDialog(v ? "friend" : null)} channelId={channelId} />
      <ChangePasswordDialog open={dialog === "password"} onOpenChange={(v) => setDialog(v ? "password" : null)} />
      <RemoveAccountDialog
        open={dialog === "remove"}
        onOpenChange={(v) => setDialog(v ? "remove" : null)}
        accountId={channelId}
        onRemoved={() => {
          setAccountId(null);
          setSelected(null);
        }}
      />
      <CreateZaloGroupDialog
        open={dialog === "group"}
        onOpenChange={(v) => setDialog(v ? "group" : null)}
        findUser={(phone) => privateGroupApi("", channelId).findUser(phone)}
        create={(name, ids) => createPrivateGroup(channelId, name, ids)}
        onCreated={async () => {
          const res = await getPrivateDirectory(channelId, true);
          if (res.status_code < 400) queryClient.setQueryData(KEYS.directory(channelId), res.data);
        }}
      />
      {loginDialog}
    </div>
  );
}
