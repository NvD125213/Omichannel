"use client";


import { asText } from "@/lib/i18n/translate";
import { useShortcut } from "@/lib/shortcuts/use-shortcut";
import { useLocale } from "@/contexts/locale-context";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { ComponentType } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  BellOff,
  BellRing,
  Bot,
  CircleAlert,
  ListTodo,
  Megaphone,
  MessageSquareMore,
  AtSign,
  PhoneMissed,
  Settings2,
  Star,
  Ticket,
  UserCheck,
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { vi } from "date-fns/locale";
import { toast } from "sonner";
import { StringParam, useQueryParams } from "use-query-params";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { ChatUnreadBadge } from "@/components/chat-unread-badge";
import { CHAT_UNREAD_LIST_PARAMS } from "@/components/chat-unread-sync";
import { useAuth } from "@/contexts/auth-context";
import { useSocket } from "@/contexts/socket-context";
import { useListTenantConversations } from "@/hooks/chatwoot/use-chatwoot";
import { ticketKeys } from "@/hooks/ticket/ticket-list/use-ticket-workflow";
import { coerceToDate } from "@/helpers/format-message-time";
import {
  formatUnreadBadgeCount,
  useChatUnreadStore,
  useTotalUnread,
} from "@/features/chats/utils/chat-unread-store";
import { cn } from "@/lib/utils";
import type { ListTenantConversationsResponse } from "@/services/chatwoot/interface";
import { notificationService } from "@/services/notification/services";
import { parseApiDateTime } from "@/utils/convert-time";
import "./notification-center.css";

const MAX_CHAT_ITEMS = 6;
const HISTORY_PAGE_SIZE = 50;
const HISTORY_KEY = ["notification-center"];

// ─── Tin nhắn chưa đọc (lấy từ danh sách hội thoại và kho chưa đọc theo thời gian thực) ──

const coerceConversationRecords = (
  value: unknown,
): Record<string, unknown>[] | null => {
  if (!Array.isArray(value)) return null;
  return value.filter(
    (item): item is Record<string, unknown> =>
      Boolean(item) && typeof item === "object" && !Array.isArray(item),
  );
};

const extractPayloadFromPage = (
  page: ListTenantConversationsResponse | undefined,
): Record<string, unknown>[] | null => {
  const data = page?.data as Record<string, unknown> | undefined;
  if (!data) return null;
  const flat = coerceConversationRecords(data.payload);
  if (flat) return flat;
  const nested = coerceConversationRecords(
    (data.data as Record<string, unknown> | undefined)?.payload,
  );
  if (nested) return nested;
  const chatwoot = data.messaging as Record<string, unknown> | undefined;
  const chatwootPayload = coerceConversationRecords(chatwoot?.payload);
  if (chatwootPayload) return chatwootPayload;
  const chatwootData = chatwoot?.data as Record<string, unknown> | undefined;
  return coerceConversationRecords(chatwootData?.payload);
};

const parseConversationRecord = (record: Record<string, unknown>) => {
  const id = String(record.id ?? "");
  const meta = (record.meta ?? {}) as Record<string, unknown>;
  const sender = (meta.sender ?? {}) as Record<string, unknown>;
  const lastMessage = (record.last_non_activity_message ?? {}) as Record<
    string,
    unknown
  >;

  const name =
    typeof sender.name === "string" && sender.name.length > 0
      ? sender.name
      : `Cuộc trò chuyện #${id}`;

  const avatar =
    (typeof sender.thumbnail === "string" && sender.thumbnail) ||
    (typeof sender.avatar_url === "string" && sender.avatar_url) ||
    "";

  const preview =
    (typeof lastMessage.content === "string" && lastMessage.content) ||
    (typeof record.last_activity_message === "string" &&
      record.last_activity_message) ||
    `${formatUnreadBadgeCount(
      typeof record.unread_count === "number" ? record.unread_count : 0,
    )} tin nhắn chưa đọc`;

  const timestamp = coerceToDate(
    record.last_activity_at ??
      record.timestamp ??
      record.updated_at ??
      lastMessage.created_at ??
      record.created_at,
  );

  return { id, name, avatar, preview, timestamp };
};

const formatRelativeTime = (date: Date | null) => {
  if (!date || Number.isNaN(date.getTime())) return "";
  return formatDistanceToNow(date, { addSuffix: true, locale: vi });
};

const buildConversationHref = (conversationId: string) =>
  `/chats?conversation_id=${encodeURIComponent(conversationId)}`;

interface UnreadChatItem {
  id: string;
  name: string;
  avatar: string;
  preview: string;
  timestamp: Date | null;
  unreadCount: number;
}

// ─── Thông báo lưu trong hệ thống ─────────────────────────────────────────────

type Group = "mention" | "chat" | "ticket" | "task" | "other";
type Tab = "all" | Group;
type Tone = "default" | "warning" | "danger" | "success";

interface NotificationData {
  type?: string;
  action?: string;
  url?: string;
  ticket_id?: string;
  task_id?: string;
  conversation_id?: number | string;
  low?: boolean;
}

interface StoredNotification {
  id: string;
  title: string;
  message: string;
  is_read: boolean;
  created_at: string;
  type: string;
  data: NotificationData;
}

interface NotificationHistory {
  notifications: StoredNotification[];
  unread: number;
}

const groupOf = (item: StoredNotification): Group => {
  if (item.type === "mention") return "mention";
  if (item.type === "ticket_update") return "ticket";
  if (item.type === "work_task") return "task";
  if (
    item.type === "conversation" ||
    item.data?.type === "conversation_assigned" ||
    item.data?.type === "zalo_group_message" ||
    item.data?.type === "zalo_private_message"
  )
    return "chat";
  return "other";
};

interface Visual {
  icon: ComponentType<{ className?: string }>;
  tone: Tone;
}

const DANGER_ACTIONS = new Set([
  "ticket_sla_breached",
  "work_task_overdue",
  "missed_call",
  "ai_limit_reached",
  "broadcast_failed",
]);
const WARNING_ACTIONS = new Set([
  "ticket_sla_warning",
  "work_task_due_soon",
  "conversation_waiting",
  "bot_handoff",
  "chat_unclaimed",
  "chat_released",
]);

const visualOf = (item: StoredNotification): Visual => {
  const data = item.data ?? {};
  const action = data.action ?? "";
  let tone: Tone = "default";
  if (DANGER_ACTIONS.has(action) || (item.type === "rating" && data.low)) {
    tone = "danger";
  } else if (WARNING_ACTIONS.has(action)) {
    tone = "warning";
  } else if (
    (item.type === "rating" && !data.low) ||
    action === "broadcast_done"
  ) {
    tone = "success";
  }

  switch (item.type) {
    case "mention":
      return { icon: AtSign, tone: "warning" };
    case "ticket_update":
      return { icon: Ticket, tone };
    case "work_task":
      return { icon: ListTodo, tone };
    case "call":
      return { icon: PhoneMissed, tone };
    case "rating":
      return { icon: Star, tone };
    case "broadcast":
      return { icon: Megaphone, tone };
    case "conversation":
      return {
        icon: action === "bot_handoff" ? Bot : MessageSquareMore,
        tone,
      };
    default:
      if (data.type === "conversation_assigned")
        return { icon: UserCheck, tone };
      if (data.type === "zalo_group_message" || data.type === "zalo_private_message")
        return { icon: MessageSquareMore, tone };
      return { icon: CircleAlert, tone };
  }
};

const TONE_CLASS: Record<Tone, string> = {
  default: "bg-primary/10 text-primary",
  warning: "bg-amber-500/15 text-amber-600 dark:text-amber-400",
  danger: "bg-destructive/10 text-destructive",
  success: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400",
};

const TABS: { value: Tab; label: string }[] = [
  { value: "all", label: "Tất cả" },
  { value: "mention", label: "Nhắc tên" },
  { value: "chat", label: "Tin nhắn" },
  { value: "ticket", label: "Ticket" },
  { value: "task", label: "Công việc" },
  { value: "other", label: "Khác" },
];

const TAB_LINKS: Partial<Record<Tab, { href: string; label: string }>> = {
  chat: { href: "/chats", label: "Mở hộp thư" },
  ticket: { href: "/tickets", label: "Xem tất cả ticket" },
  task: { href: "/tasks", label: "Xem tất cả công việc" },
};

const EMPTY_TEXT: Record<Tab, string> = {
  all: "Mọi thứ đã được xử lý. Thông báo mới sẽ hiện ở đây.",
  mention: "Khi đồng nghiệp gõ @tên bạn trong ticket, ghi chú khách hàng hoặc ghi chú hội thoại, thông báo sẽ hiện ở đây.",
  chat: "Tin nhắn chưa đọc và hội thoại chờ nhân viên sẽ hiện ở đây.",
  ticket: "Ticket được giao, đổi trạng thái hoặc sắp trễ hạn sẽ hiện ở đây.",
  task: "Việc mới, việc được giao và việc sắp đến hạn sẽ hiện ở đây.",
  other: "Cuộc gọi nhỡ, đánh giá của khách, broadcast và cảnh báo gói sẽ hiện ở đây.",
};

// Các loại thông báo lưu hiện toast khi đến qua socket; tin nhắn khách đã có kênh thời gian thực riêng
const TOAST_TYPES = new Set([
  "mention",
  "ticket_update",
  "work_task",
  "call",
  "rating",
  "conversation",
  "broadcast",
  "system",
]);

interface SocketNotification {
  title?: string;
  message?: string;
  type?: string;
  data?: NotificationData;
}

// ─── Giao diện ───────────────────────────────────────────────────────────────

function UnreadPingDot({
  count,
  className,
}: {
  count: number;
  className?: string;
}) {
  if (count <= 0) return null;

  return (
    <span
      className={cn("relative flex items-center justify-center", className)}
    >
      <span
        aria-hidden
        className="absolute inline-flex h-full w-full rounded-full bg-primary opacity-75 animate-ping"
      />
      <ChatUnreadBadge
        count={count}
        className="relative h-4 min-w-4 bg-primary px-1 text-[10px]"
      />
    </span>
  );
}

function NotificationStatusDot() {
  return (
    <span className="relative mt-1.5 flex h-2 w-2 shrink-0">
      <span
        aria-hidden
        className="absolute inline-flex h-full w-full rounded-full bg-primary opacity-75 animate-ping"
      />
      <span className="relative inline-flex h-2 w-2 rounded-full bg-primary" />
    </span>
  );
}

function BellTrigger({
  hasUnread,
  total,
}: {
  hasUnread: boolean;
  total: number;
}) {
  const { t } = useLocale();
  return (
    <Button
      variant="ghost"
      size="icon"
      className="relative size-9 overflow-visible text-muted-foreground transition-colors hover:text-foreground"
    >
      <BellRing className={cn("h-5 w-5", hasUnread && "chat-bell-shake")} />

      {hasUnread && (
        <UnreadPingDot
          count={total}
          className="absolute -top-0.5 -right-0.5 h-4 min-w-4"
        />
      )}

      <span className="sr-only">{t("Mở thông báo")}</span>
    </Button>
  );
}

const ROW_CLASS =
  "flex w-full items-start gap-3 px-5 py-3.5 text-left transition-colors hover:bg-muted/50 focus-visible:bg-muted/50 focus-visible:outline-none";

function ChatRow({
  item,
  onOpen,
}: {
  item: UnreadChatItem;
  onOpen: (conversationId: string) => void;
}) {
  const { tx: i18n } = useLocale();
  const initials = item.name
    .split(" ")
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

  return (
    <button
      type="button"
      className={cn(ROW_CLASS, "bg-primary/5")}
      onClick={() => onOpen(item.id)}
    >
      <Avatar className="size-9 shrink-0">
        {item.avatar ? <AvatarImage src={item.avatar} alt={item.name} /> : null}
        <AvatarFallback className="bg-primary/10 text-xs font-semibold text-primary">
          {initials || "?"}
        </AvatarFallback>
      </Avatar>

      <div className="min-w-0 flex-1 space-y-0.5">
        <p className="truncate text-sm font-semibold text-foreground">
          {item.name}
        </p>
        <p className="line-clamp-2 text-sm text-muted-foreground">
          {item.preview}
        </p>
        <p className="text-xs text-muted-foreground/80">
          {item.unreadCount > 1
            ? i18n("{v0} tin chưa đọc", { v0: asText(formatUnreadBadgeCount(item.unreadCount)) })
            : i18n("Tin chưa đọc")}
          {item.timestamp ? ` · ${formatRelativeTime(item.timestamp)}` : ""}
        </p>
      </div>

      <NotificationStatusDot />
    </button>
  );
}

function StoredRow({
  item,
  onOpen,
}: {
  item: StoredNotification;
  onOpen: (item: StoredNotification) => void;
}) {
  const { tx: i18n } = useLocale();
  const { icon: Icon, tone } = visualOf(item);
  const unread = !item.is_read;

  return (
    <button
      type="button"
      className={cn(ROW_CLASS, unread && "bg-primary/5")}
      onClick={() => onOpen(item)}
    >
      <span
        className={cn(
          "flex size-9 shrink-0 items-center justify-center rounded-full",
          TONE_CLASS[tone],
        )}
      >
        <Icon className="size-4" aria-hidden />
      </span>

      <div className="min-w-0 flex-1 space-y-0.5">
        <p
          className={cn(
            "line-clamp-1 text-sm text-foreground",
            unread ? "font-semibold" : "font-medium",
          )}
        >
          {i18n(item.title)}
        </p>
        <p
          className={cn(
            "line-clamp-2 text-sm whitespace-normal",
            unread ? "text-muted-foreground" : "text-muted-foreground/80",
          )}
        >
          {item.message}
        </p>
        <p className="text-xs text-muted-foreground/80">
          {formatRelativeTime(parseApiDateTime(item.created_at))}
        </p>
      </div>

      {unread && <NotificationStatusDot />}
    </button>
  );
}

type FeedItem =
  | { kind: "chat"; key: string; group: "chat"; time: number; chat: UnreadChatItem }
  | {
      kind: "stored";
      key: string;
      group: Group;
      time: number;
      stored: StoredNotification;
    };

export function NotificationCenter() {
  const { tx: i18n } = useLocale();
  const { user, isAuthenticated } = useAuth();
  const tenantId = user?.tenant_id ?? "";
  const pathname = usePathname();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { socket } = useSocket();
  const [, setQuery] = useQueryParams({
    conversation_id: StringParam,
  });
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<Tab>("all");
  useShortcut("notifications", () => setOpen((value) => !value));

  const totalChatUnread = useTotalUnread();
  const unreadEntries = useChatUnreadStore((state) => state.entries);

  const { data: conversationsList } = useListTenantConversations(
    tenantId,
    CHAT_UNREAD_LIST_PARAMS,
    { enabled: isAuthenticated && !!tenantId },
  );

  const { data: history } = useQuery({
    queryKey: HISTORY_KEY,
    enabled: isAuthenticated,
    queryFn: async (): Promise<NotificationHistory> => {
      const res = await notificationService.getNotificationsHistory({
        page: 1,
        page_size: HISTORY_PAGE_SIZE,
        unread_only: false,
        exclude_messages: true,
      });
      return {
        notifications: res?.data?.notifications ?? [],
        unread: res?.data?.unread ?? 0,
      };
    },
  });

  const storedUnread = history?.unread ?? 0;
  const totalUnread = totalChatUnread + storedUnread;
  const hasUnread = totalUnread > 0;

  // Thông báo đến qua socket: làm mới danh sách, dữ liệu liên quan và báo nhanh bằng toast
  useEffect(() => {
    if (!socket) return;

    const onNotification = (payload: SocketNotification) => {
      const type = payload?.type;
      if (!type || payload.data?.type === "chatwoot_message") return;

      queryClient.invalidateQueries({ queryKey: HISTORY_KEY });
      // Màn hình "Hôm nay" gom việc từ mọi nguồn nên mọi thông báo mới đều có thể đổi số liệu của nó
      queryClient.invalidateQueries({ queryKey: ["dashboard-today"] });
      if (!TOAST_TYPES.has(type)) return;

      const data = payload.data ?? {};
      if (type === "ticket_update") {
        queryClient.invalidateQueries({ queryKey: ["tickets"] });
        if (data.ticket_id) {
          queryClient.invalidateQueries({ queryKey: ["ticket", data.ticket_id] });
          queryClient.invalidateQueries({ queryKey: ["ticket-events"] });
          queryClient.invalidateQueries({
            queryKey: ticketKeys.workflow(data.ticket_id),
          });
        }
      } else if (type === "work_task") {
        queryClient.invalidateQueries({ queryKey: ["work-tasks"] });
      } else if (type === "call") {
        queryClient.invalidateQueries({ queryKey: ["call-logs"] });
      } else if (type === "broadcast") {
        queryClient.invalidateQueries({ queryKey: ["broadcasts"] });
        // Thông báo ZBS/ZCC (khách đồng ý cho gọi, chiến dịch xong): nút Gọi qua Zalo và danh sách tự cập nhật
        if (String(data.type ?? "").startsWith("zalo")) queryClient.invalidateQueries({ queryKey: ["zalo-zbs"] });
      }

      const action = data.action ?? "";
      const notify =
        DANGER_ACTIONS.has(action) || WARNING_ACTIONS.has(action) || data.low
          ? toast.warning
          : toast.info;
      const url = data.url;
      notify(payload.title ?? "Thông báo mới", {
        description: payload.message,
        action: url
          ? { label: "Mở", onClick: () => router.push(url) }
          : undefined,
      });
    };

    // Kết quả tin ZBS gửi lẻ (vòng gửi chạy nền nên báo lại người bấm gửi)
    const onZaloStatus = (payload: { status?: string; error_message?: string | null; is_authentication?: boolean }) => {
      queryClient.invalidateQueries({ queryKey: ["zalo-zbs"] });
      // Tin xác thực lỗi do đội vận hành tự xử lý, không báo
      if (payload?.is_authentication && payload.status !== "sent" && payload.status !== "delivered") return;
      if (payload?.status === "failed" || payload?.status === "skipped") {
        toast.error(i18n("Tin ZBS chưa gửi được"), { description: payload.error_message ?? undefined });
      } else if (payload?.status === "sent" || payload?.status === "delivered") {
        toast.success(i18n("Đã gửi tin ZBS"));
      }
    };

    socket.on("notification", onNotification);
    socket.on("zalo_message_status", onZaloStatus);
    return () => {
      socket.off("notification", onNotification);
      socket.off("zalo_message_status", onZaloStatus);
    };
  }, [socket, queryClient, router, i18n]);

  /**
   * Chat đọc conversation_id qua use-query-params (WindowHistoryAdapter).
   * Next.js <Link> chỉ cập nhật App Router, không notify adapter → lần click
   * đầu URL/loader đổi nhưng khung chat không đổi. Dùng cùng setQuery với sidebar.
   */
  const openConversation = useCallback(
    (conversationId: string) => {
      setOpen(false);
      if (pathname === "/chats") {
        setQuery({ conversation_id: conversationId }, "replaceIn");
        return;
      }
      router.push(buildConversationHref(conversationId));
    },
    [pathname, router, setQuery],
  );

  const markReadLocally = useCallback(
    (ids: string[] | "all") => {
      queryClient.setQueryData<NotificationHistory>(HISTORY_KEY, (old) => {
        if (!old) return old;
        const targets = new Set(ids === "all" ? [] : ids);
        let cleared = 0;
        const notifications = old.notifications.map((item) => {
          if (item.is_read || (ids !== "all" && !targets.has(item.id))) {
            return item;
          }
          cleared += 1;
          return { ...item, is_read: true };
        });
        return {
          notifications,
          unread: ids === "all" ? 0 : Math.max(0, old.unread - cleared),
        };
      });
    },
    [queryClient],
  );

  const openStored = useCallback(
    async (item: StoredNotification) => {
      setOpen(false);
      const url = item.data?.url;
      const conversationId = item.data?.conversation_id;
      if (conversationId != null && url?.startsWith("/chats")) {
        openConversation(String(conversationId));
      } else if (url) {
        router.push(url);
      }
      if (item.is_read) return;
      markReadLocally([item.id]);
      try {
        await notificationService.markNotification(item.id);
      } finally {
        queryClient.invalidateQueries({ queryKey: HISTORY_KEY });
      }
    },
    [markReadLocally, openConversation, queryClient, router],
  );

  const markAllRead = useCallback(async () => {
    markReadLocally("all");
    try {
      await notificationService.readAllNotifications();
    } finally {
      queryClient.invalidateQueries({ queryKey: HISTORY_KEY });
    }
  }, [markReadLocally, queryClient]);

  const feed = useMemo(() => {
    const conversationById = new Map<
      string,
      ReturnType<typeof parseConversationRecord>
    >();
    for (const page of conversationsList?.pages ?? []) {
      const payload = extractPayloadFromPage(page);
      if (!payload) continue;
      for (const record of payload) {
        const parsed = parseConversationRecord(record);
        if (!parsed.id) continue;
        conversationById.set(parsed.id, parsed);
      }
    }

    const chatItems: UnreadChatItem[] = [];
    for (const [id, entry] of Object.entries(unreadEntries)) {
      if (entry.unreadCount <= 0) continue;
      const conversation = conversationById.get(id);
      chatItems.push({
        id,
        name: conversation?.name ?? `Cuộc trò chuyện #${id}`,
        avatar: conversation?.avatar ?? "",
        preview:
          conversation?.preview ??
          `${formatUnreadBadgeCount(entry.unreadCount)} tin nhắn chưa đọc`,
        timestamp: conversation?.timestamp ?? null,
        unreadCount: entry.unreadCount,
      });
    }

    const items: FeedItem[] = chatItems.map((chat) => ({
      kind: "chat",
      key: `chat-${chat.id}`,
      group: "chat",
      // Chưa rõ giờ thì đặt lên đầu: tin chưa đọc là việc cần làm ngay
      time: chat.timestamp?.getTime() ?? Number.MAX_SAFE_INTEGER,
      chat,
    }));
    items.sort((a, b) => b.time - a.time);

    const stored: FeedItem[] = (history?.notifications ?? []).map((item) => ({
      kind: "stored",
      key: item.id,
      group: groupOf(item),
      time: parseApiDateTime(item.created_at).getTime() || 0,
      stored: item,
    }));
    return { chat: items.slice(0, MAX_CHAT_ITEMS), stored };
  }, [conversationsList?.pages, unreadEntries, history?.notifications]);

  const allItems = useMemo(
    () => [...feed.chat, ...feed.stored].sort((a, b) => b.time - a.time),
    [feed],
  );

  const visible = useMemo(
    () => (tab === "all" ? allItems : allItems.filter((item) => item.group === tab)),
    [allItems, tab],
  );

  const unreadByTab = useMemo(() => {
    const counts: Record<Tab, number> = {
      all: 0,
      mention: 0,
      chat: 0,
      ticket: 0,
      task: 0,
      other: 0,
    };
    for (const item of allItems) {
      const unread = item.kind === "chat" || !item.stored.is_read;
      if (!unread) continue;
      counts.all += 1;
      counts[item.group] += 1;
    }
    return counts;
  }, [allItems]);

  const link = TAB_LINKS[tab];

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <div className="inline-flex">
          <BellTrigger hasUnread={hasUnread} total={totalUnread} />
        </div>
      </PopoverTrigger>

      <PopoverContent
        align="end"
        sideOffset={8}
        className="w-[28rem] max-w-[calc(100vw-1rem)] overflow-hidden rounded-xl border-border/60 bg-background p-0 shadow-lg"
      >
        <div className="flex items-center justify-between gap-3 px-5 pt-4 pb-3">
          <div className="flex items-center gap-2.5">
            <h3 className="text-base font-semibold text-foreground">
              {i18n("Thông báo")}
            </h3>
            {hasUnread && (
              <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">
                {formatUnreadBadgeCount(totalUnread)} {i18n("mới")}
              </span>
            )}
          </div>
          {storedUnread > 0 && (
            <Button
              type="button"
              variant="link"
              size="sm"
              className="h-auto p-0 text-xs"
              onClick={markAllRead}
            >
              {i18n("Đánh dấu đã đọc")}
            </Button>
          )}
        </div>

        <div
          role="tablist"
          aria-label={i18n("Loại thông báo")}
          className="flex gap-1 overflow-x-auto border-b border-border/60 px-3 pb-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {TABS.map(({ value, label }) => {
            const active = tab === value;
            const count = value === "all" ? 0 : unreadByTab[value];
            return (
              <button
                key={value}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(value)}
                className={cn(
                  "inline-flex h-7 shrink-0 items-center gap-1.5 rounded-full px-2.5 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                  active
                    ? "bg-primary/10 text-primary"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                {i18n(label)}
                {count > 0 && (
                  <span
                    className={cn(
                      "min-w-4 rounded-full px-1 text-center text-[10px] leading-4",
                      active
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted-foreground/20 text-foreground",
                    )}
                  >
                    {count > 9 ? "9+" : count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {visible.length === 0 ? (
          <div className="flex flex-col items-center gap-2 px-6 py-12 text-center">
            <div className="flex size-12 items-center justify-center rounded-full bg-muted">
              <BellOff className="size-5 text-muted-foreground" />
            </div>
            <p className="text-sm font-medium text-foreground">
              {i18n("Chưa có thông báo")}
            </p>
            <p className="max-w-[18rem] text-xs text-balance text-muted-foreground">
              {EMPTY_TEXT[tab]}
            </p>
          </div>
        ) : (
          <div className="max-h-[26rem] divide-y divide-border/60 overflow-y-auto">
            {visible.map((item) =>
              item.kind === "chat" ? (
                <ChatRow
                  key={item.key}
                  item={item.chat}
                  onOpen={openConversation}
                />
              ) : (
                <StoredRow
                  key={item.key}
                  item={item.stored}
                  onOpen={openStored}
                />
              ),
            )}
          </div>
        )}

        <div className="flex items-center justify-between gap-3 border-t border-border/60 px-5 py-3 text-xs">
          <Link
            href="/settings/notifications"
            onClick={() => setOpen(false)}
            className="inline-flex items-center gap-1.5 text-muted-foreground transition-colors hover:text-foreground"
          >
            <Settings2 className="size-3.5" aria-hidden />
            {i18n("Tùy chọn thông báo")}
          </Link>
          {link && (
            <Link
              href={link.href}
              onClick={() => setOpen(false)}
              className="font-medium text-primary hover:underline"
            >
              {i18n(link.label)}
            </Link>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
