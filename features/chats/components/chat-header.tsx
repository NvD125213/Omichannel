"use client";



import { asText } from "@/lib/i18n/translate";
import { useLocale } from "@/contexts/locale-context";
import { useShortcut } from "@/lib/shortcuts/use-shortcut";

import { useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  BellOff,
  ClipboardList,
  MoreVertical,
  PanelRight,
  Send,
  Star,
  Trash2,
  UserRound,
  Users,
} from "lucide-react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAuth } from "@/contexts/auth-context";
import {
  useListTenantInboxes,
  useToggleTenantConversationStatus,
} from "@/hooks/chatwoot/use-chatwoot";
import { useSendConversationRating } from "@/hooks/ratings/use-conversation-rating";
import { cn } from "@/lib/utils";
import type { ChatConversation, ChatUser } from "../utils/types";
import { ChatContactUpsertDialog } from "./chat-contact-upsert-dialog";
import {
  ZaloInfoRequestDialog,
  useCanRequestZaloInfo,
} from "./zalo-info-request-dialog";
import { PERMISSIONS } from "@/constants/permission";
import { ZaloGroupPanel } from "@/features/zalo-personal/group-panel";
import { PollDialog } from "@/features/zalo-private/components/dialogs";
import { BarChart3 } from "lucide-react";
import { publicGroupApi } from "@/services/chatwoot/zalo-personal";
import {
  ZaloSendDialog,
  useCanSendZalo,
} from "@/features/zalo-zbs/components/zalo-send-dialog";
import {
  ChatTicketActions,
  TicketMenuItems,
  useChatTicketActions,
} from "./chat-ticket-actions";
import { useBelowWidth } from "../hooks/use-below-width";
import {
  CHAT_CONVERSATION_STATUS_OPTIONS,
  conversationStatusBadgeStyle,
} from "../utils/conversation-filter";

type ConversationStatusValue = "open" | "pending" | "resolved";

/** Header hẹp hơn mức này (px) thì chuyển sang bố cục gọn. */
const COMPACT_HEADER_WIDTH = 460;

const CONVERSATION_STATUS_OPTIONS = CHAT_CONVERSATION_STATUS_OPTIONS.filter(
  (option) => option.value !== "all" && option.value !== "snoozed",
);

const getConversationStatusValue = (
  status?: string,
): ConversationStatusValue => {
  if (status === "open" || status === "pending" || status === "resolved") {
    return status;
  }
  return "open";
};

function getAvatarInitials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

interface ChatHeaderProps {
  conversation: ChatConversation | null;
  users: ChatUser[];
  onToggleMute?: () => void;
  /** Có truyền vào thì hiện nút mở/đóng thông tin khách hàng. */
  onToggleCustomerPanel?: () => void;
  isCustomerPanelOpen?: boolean;
}

/** Tên kênh (inbox) của hội thoại từ danh sách inbox của tenant. */
function resolveInboxName(
  inboxResponse: unknown,
  inboxId: number | undefined,
  fallbackChannel: string | undefined,
): string {
  const payload = (
    inboxResponse as { data?: { messaging?: { payload?: unknown } } } | undefined
  )?.data?.messaging?.payload;
  if (Array.isArray(payload) && inboxId !== undefined) {
    const match = (payload as Array<{ id?: number | string; name?: string }>).find(
      (inbox) => Number(inbox.id) === inboxId,
    );
    if (match?.name?.trim()) return match.name.trim();
  }
  return fallbackChannel?.replace("Channel::", "").trim() ?? "";
}

export function ChatHeader({
  conversation,
  users,
  onToggleMute,
  onToggleCustomerPanel,
  isCustomerPanelOpen = false,
}: ChatHeaderProps) {
  const { tx: i18n } = useLocale();
  const [isAvatarPreviewOpen, setIsAvatarPreviewOpen] = useState(false);
  const [isContactOpen, setIsContactOpen] = useState(false);
  const [isZaloOpen, setIsZaloOpen] = useState(false);
  const canSendZalo = useCanSendZalo();
  // Khung hẹp (điện thoại, cột giữa bị bó): cất bớt nút vào menu "⋯" để còn chỗ cho tên khách
  const rootRef = useRef<HTMLDivElement>(null);
  const isCompact = useBelowWidth(rootRef, COMPACT_HEADER_WIDTH);
  const ticketActions = useChatTicketActions(conversation);
  const { user, hasPermission } = useAuth();
  const tenantId = user?.tenant_id ?? "";
  const [isZaloInfoOpen, setIsZaloInfoOpen] = useState(false);
  const [isZaloGroupOpen, setIsZaloGroupOpen] = useState(false);
  const [isZaloPollOpen, setIsZaloPollOpen] = useState(false);
  // Nhóm Zalo cá nhân: contact của hội thoại mang mã "zpg:" do hệ thống đặt khi chép tin nhóm vào
  const isZaloPersonalGroup = Boolean(conversation?.meta?.sender?.identifier?.startsWith("zpg:"));
  const zaloGroupApi = useMemo(
    () => (conversation && tenantId ? publicGroupApi(tenantId, Number(conversation.id)) : null),
    [conversation, tenantId],
  );
  // Chỉ kênh Zalo OA mới có thẻ xin thông tin; server quyết định inbox nào là Zalo OA
  const canRequestZaloInfo = useCanRequestZaloInfo(tenantId, conversation?.inboxId);
  const { mutate: toggleConversationStatus, isPending: isTogglingStatus } =
    useToggleTenantConversationStatus();
  const { mutate: sendConversationRating, isPending: isSendingRating } =
    useSendConversationRating();
  const { data: inboxResponse } = useListTenantInboxes(tenantId);
  const inboxName = useMemo(
    () =>
      resolveInboxName(
        inboxResponse,
        conversation?.inboxId,
        conversation?.meta?.channel,
      ),
    [conversation?.inboxId, conversation?.meta?.channel, inboxResponse],
  );

  const conversationStatus: ConversationStatusValue =
    getConversationStatusValue(conversation?.status);

  const handleStatusChange = (value: ConversationStatusValue) => {
    if (!conversation || !tenantId || value === conversationStatus) return;

    toggleConversationStatus({
      tenantId,
      conversationId: conversation.id,
      data: {
        status: value,
        snoozed_until: null,
      },
    });
  };

  // E: đánh dấu đã xử lý hội thoại đang mở
  useShortcut(
    "chats.resolve",
    () => handleStatusChange("resolved"),
    !!conversation && !isTogglingStatus && conversationStatus !== "resolved",
  );

  const handleSendRating = () => {
    if (!conversation || !tenantId || isSendingRating) return;

    sendConversationRating({
      tenantId,
      conversationId: conversation.id,
      data: { force_resend: true },
    });
  };

  if (!conversation) {
    return (
      <div ref={rootRef} className="flex h-full items-center justify-center">
        <p className="flex items-center gap-2 text-muted-foreground">
          <AlertCircle className="size-4" />
          {i18n("Lựa chọn một cuộc hội thoại để bắt đầu trò chuyện")}
        </p>
      </div>
    );
  }

  const getConversationUsers = () =>
    users.filter((userItem) => conversation.participants.includes(userItem.id));

  const conversationUsers = getConversationUsers();
  const primaryUser = conversationUsers[0];

  const getStatusText = () => {
    if (conversation.type === "group") {
      const onlineCount = conversationUsers.filter(
        (userItem) => userItem.status === "online",
      ).length;
      return i18n("{length} thành viên, {onlineCount} trực tuyến", { length: asText(conversation.participants.length), onlineCount: asText(onlineCount) });
    }

    if (primaryUser) {
      switch (primaryUser.status) {
        case "online":
          return i18n("Đang hoạt động");
        case "away":
          return i18n("Vắng mặt");
        case "offline":
          return i18n("Hoạt động lần cuối {v0}", { v0: asText(new Date(primaryUser.lastSeen).toLocaleDateString("vi-VN")) });
        default:
          return "";
      }
    }

    return "";
  };

  const getStatusColor = () => {
    if (conversation.type === "group") return "text-muted-foreground";

    switch (primaryUser?.status) {
      case "online":
        return "text-green-600 dark:text-green-400";
      case "away":
        return "text-amber-600 dark:text-amber-400";
      case "offline":
        return "text-muted-foreground";
      default:
        return "text-muted-foreground";
    }
  };

  const assigneeName =
    conversation.meta?.assignee?.availableName?.trim() ||
    conversation.meta?.assignee?.name?.trim() ||
    "";
  const presenceText = getStatusText();
  const subtitle =
    presenceText ||
    [inboxName, assigneeName ? `Phụ trách: ${assigneeName}` : "Chưa phân công"]
      .filter(Boolean)
      .join(" · ");

  const avatarInitials =
    conversation.type === "group" ? null : getAvatarInitials(conversation.name);
  const hasAvatarImage = Boolean(conversation.avatar?.trim());

  return (
    <div
      ref={rootRef}
      className={cn(
        "flex h-full min-w-0 items-center justify-between",
        isCompact ? "gap-1.5" : "gap-3",
      )}
    >
      <div
        className={cn(
          "flex min-w-0 items-center",
          isCompact ? "gap-2" : "gap-3",
        )}
      >
        <button
          type="button"
          aria-label={i18n("Xem ảnh đại diện của {name}", { name: asText(conversation.name) })}
          onClick={() => setIsAvatarPreviewOpen(true)}
          className="rounded-full outline-none transition-transform hover:scale-[1.03] focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        >
          <Avatar
            className={cn("cursor-pointer", isCompact ? "size-8" : "size-10")}
          >
            <AvatarImage src={conversation.avatar} alt={conversation.name} />
            <AvatarFallback>
              {conversation.type === "group" ? (
                <Users className="size-5" />
              ) : (
                avatarInitials
              )}
            </AvatarFallback>
          </Avatar>
        </button>

        <Dialog
          open={isAvatarPreviewOpen}
          onOpenChange={setIsAvatarPreviewOpen}
        >
          <DialogContent
            showCloseButton
            className="max-w-fit gap-0 border-0 bg-transparent p-0 shadow-none sm:max-w-fit"
          >
            <DialogHeader className="sr-only">
              <DialogTitle>{i18n("Ảnh đại diện —")} {conversation.name}</DialogTitle>
              <DialogDescription>
                {i18n("Xem ảnh đại diện của cuộc hội thoại")}
              </DialogDescription>
            </DialogHeader>

            <div className="relative size-80 overflow-hidden sm:size-96">
              {hasAvatarImage ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={conversation.avatar}
                  alt={conversation.name}
                  className="size-full object-cover"
                />
              ) : (
                <div className="flex size-full items-center justify-center bg-muted text-muted-foreground">
                  {conversation.type === "group" ? (
                    <Users className="size-24" aria-hidden="true" />
                  ) : (
                    <span className="text-6xl font-semibold tracking-tight">
                      {avatarInitials}
                    </span>
                  )}
                </div>
              )}
            </div>
          </DialogContent>
        </Dialog>

        <div className="min-w-0 flex-1">
          <div className="flex min-w-0 items-center gap-2">
            <h2 className="truncate font-semibold">{conversation.name}</h2>
            {conversation.isMuted && (
              <BellOff className="size-4 text-muted-foreground" />
            )}
            {conversation.type === "group" && (
              <Badge variant="secondary" className="cursor-pointer text-xs">
                {i18n("Nhóm")}
              </Badge>
            )}
          </div>
          <p
            className={cn(
              "truncate",
              isCompact ? "text-xs" : "text-sm",
              getStatusColor(),
            )}
            title={i18n(subtitle)}
          >
            {i18n(subtitle)}
          </p>
        </div>
      </div>

      <div
        className={cn(
          "flex shrink-0 items-center",
          isCompact ? "gap-1" : "gap-2",
        )}
      >
        {!isCompact && <ChatTicketActions actions={ticketActions} />}
        <Select
          value={conversationStatus}
          onValueChange={(value) =>
            handleStatusChange(value as ConversationStatusValue)
          }
          disabled={!tenantId || isTogglingStatus}
        >
          {/* Khung hẹp: chỉ còn chấm màu trạng thái (tên trạng thái vẫn đọc được qua title / aria-label) */}
          <SelectTrigger
            aria-label={i18n("Trạng thái hội thoại")}
            title={
              i18n(CONVERSATION_STATUS_OPTIONS.find(
                (option) => option.value === conversationStatus,
              )?.label)
            }
            className={cn(
              "h-8 border-neutral-500/25 text-xs dark:bg-transparent",
              isCompact
                ? "w-8 justify-center px-0 [&>svg]:hidden"
                : "w-32",
              conversationStatusBadgeStyle(conversationStatus).text,
            )}
          >
            <SelectValue placeholder={i18n("Trạng thái")}>
              <span className="inline-flex items-center gap-1.5">
                <span
                  className={cn(
                    "size-2 rounded-full",
                    conversationStatusBadgeStyle(conversationStatus).dot,
                  )}
                  aria-hidden
                />
                {!isCompact && (
                  <span>
                    {
                      i18n(CONVERSATION_STATUS_OPTIONS.find(
                        (option) => option.value === conversationStatus,
                      )?.label)
                    }
                  </span>
                )}
              </span>
            </SelectValue>
          </SelectTrigger>
          <SelectContent align="end">
            {CONVERSATION_STATUS_OPTIONS.map((option) => {
              const style = conversationStatusBadgeStyle(option.value);
              return (
                <SelectItem key={option.value} value={option.value}>
                  <span className="inline-flex items-center gap-1.5">
                    <span
                      className={cn("size-1.5 rounded-full", style.dot)}
                      aria-hidden
                    />
                    <span className={style.text}>{i18n(option.label)}</span>
                  </span>
                </SelectItem>
              );
            })}
          </SelectContent>
        </Select>

        {onToggleCustomerPanel && (
          <Button
            type="button"
            variant={isCustomerPanelOpen ? "secondary" : "ghost"}
            size="icon"
            className="size-8 shrink-0 cursor-pointer"
            aria-label={i18n("Thông tin khách hàng")}
            aria-pressed={isCustomerPanelOpen}
            title={i18n("Thông tin khách hàng")}
            onClick={onToggleCustomerPanel}
          >
            <PanelRight className="size-4" />
          </Button>
        )}

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="size-8 shrink-0 cursor-pointer"
              aria-label={i18n("Thao tác hội thoại")}
            >
              <MoreVertical className="size-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="max-w-[min(18rem,92vw)]">
            {isCompact && <TicketMenuItems actions={ticketActions} />}
            {/* <DropdownMenuItem onClick={onToggleMute} className="cursor-pointer">
              {conversation.isMuted ? (
                <>
                  <Bell className="mr-2 size-4" />
                  Bật thông báo
                </>
              ) : (
                <>
                  <BellOff className="mr-2 size-4" />
                  Tắt thông báo
                </>
              )}
            </DropdownMenuItem> */}
            <DropdownMenuItem
              className="cursor-pointer"
              disabled={!tenantId}
              onClick={() => setIsContactOpen(true)}
            >
              <UserRound className="size-4" />
              {i18n("Cập nhật thông tin liên hệ")}
            </DropdownMenuItem>
            {canRequestZaloInfo && (
              <DropdownMenuItem
                className="cursor-pointer"
                onClick={() => setIsZaloInfoOpen(true)}
              >
                <ClipboardList className="size-4" />
                {i18n("Xin thông tin khách (Zalo)")}
              </DropdownMenuItem>
            )}
            {canSendZalo && (
              <DropdownMenuItem
                className="cursor-pointer"
                onClick={() => setIsZaloOpen(true)}
              >
                <Send className="size-4" />
                {i18n("Gửi tin ZBS")}
              </DropdownMenuItem>
            )}
            <DropdownMenuItem
              className="cursor-pointer"
              disabled={!tenantId || isSendingRating}
              onClick={handleSendRating}
            >
              <Star className="size-4" />
              {isSendingRating ? i18n("Đang gửi...") : i18n("Gửi đánh giá chất lượng")}
            </DropdownMenuItem>

            {isZaloPersonalGroup && (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuItem className="cursor-pointer" onClick={() => setIsZaloGroupOpen(true)}>
                  <Users className="size-4" />
                  {i18n("Thông tin nhóm Zalo")}
                </DropdownMenuItem>
                {hasPermission(PERMISSIONS.MANAGE_ZALO_GROUP_MEMBERS) && (
                  <DropdownMenuItem className="cursor-pointer" onClick={() => setIsZaloPollOpen(true)}>
                    <BarChart3 className="size-4" />
                    {i18n("Tạo bình chọn trong nhóm")}
                  </DropdownMenuItem>
                )}
              </>
            )}
            <DropdownMenuSeparator />
            <DropdownMenuItem className="cursor-pointer text-destructive">
              <Trash2 className="size-4 text-destructive" />
              {i18n("Xóa cuộc hội thoại")}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {ticketActions.createDialog}

      {isZaloOpen && conversation && (
        <ZaloSendDialog
          open
          onOpenChange={setIsZaloOpen}
          source="chat"
          conversationId={Number(conversation.id)}
        />
      )}

      {isZaloPollOpen && zaloGroupApi && (
        <PollDialog open onOpenChange={setIsZaloPollOpen} api={zaloGroupApi} />
      )}

      {isZaloGroupOpen && zaloGroupApi && conversation && (
        <ZaloGroupPanel
          open
          onOpenChange={setIsZaloGroupOpen}
          api={zaloGroupApi}
          queryKey={["zalo-group", "public", tenantId, conversation.id]}
          canManageMembers={hasPermission(PERMISSIONS.MANAGE_ZALO_GROUP_MEMBERS)}
          canAdmin={hasPermission(PERMISSIONS.ADMIN_ZALO_GROUP)}
          onLeft={() => setIsZaloGroupOpen(false)}
        />
      )}

      {isZaloInfoOpen && conversation && (
        <ZaloInfoRequestDialog
          open
          onOpenChange={setIsZaloInfoOpen}
          tenantId={tenantId}
          conversationId={Number(conversation.id)}
        />
      )}

      <ChatContactUpsertDialog
        open={isContactOpen}
        onOpenChange={setIsContactOpen}
        tenantId={tenantId}
        conversation={conversation}
      />
    </div>
  );
}
