"use client";



import { asText } from "@/lib/i18n/translate";
import { useLocale } from "@/contexts/locale-context";
import { useShortcut } from "@/lib/shortcuts/use-shortcut";

import {
  ArrowLeft,
  ArrowLeftCircleIcon,
  ArrowRightCircleIcon,
  EllipsisVertical,
  PenBox,
  RotateCcw,
  Save,
  Search,
  Trash2,
  MessagesSquare,
  List,
  PanelLeft,
} from "lucide-react";
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  chatwootOmniKeys,
  useInfiniteFilterConversations,
  useListAccountCustomFilters,
  useDeleteAccountCustomFilter,
} from "@/hooks/chatwoot/use-chatwoot";
import type {
  FilterConversationsRequest,
  TenantConversationsListMeta,
} from "@/services/chatwoot/interface";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuth } from "@/contexts/auth-context";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import type {
  ChatConversation,
  ChatMessage,
  ChatUser,
  PendingMessage,
  ReplyDraft,
} from "../utils/types";
import { useChat } from "../utils/use-chat";
import { ChatConversationList } from "./chat-conversation-list";
import type { ConversationAssigneeType } from "./chat-conversation-list";
import {
  ChatNotificationSidebar,
  type ConversationSidebarAssigneeFilter,
  type ConversationSidebarLabelFilter,
} from "./chat-notification-sidebar";
import {
  ChatCustomerPanel,
  useCanShowCustomerPanel,
} from "@/features/customers/components/chat-customer-panel";
import { useSidebar } from "@/components/ui/sidebar";
import { useChatLayout, type ChatLayout } from "../hooks/use-chat-layout";
import { ChatHeader } from "./chat-header";
import { MessageInput } from "./message-input";
import { MessageList } from "./message-list";
import { ClaimGate } from "../queue/claim-gate";
import { useChatQueueEntry, useChatQueueRealtime } from "@/hooks/chat-queue/use-chat-queue";
import { EmptyData } from "@/components/empty-data";
import { StringParam, NumberParam, useQueryParams } from "use-query-params";
import { coerceToDate } from "@/helpers/format-message-time";
import { useChatUnreadStore } from "../utils/chat-unread-store";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { NavigationRailFilter } from "@/components/navigation-rail-filter";
import { ChatConversationFilterForm } from "./chat-conversation-filter-form";
import { ChatFilterCustomDialog } from "./chat-filter-custom-dialog";
import {
  buildFilterConversationsPayload,
  buildSidebarFilterRequest,
  EMPTY_CHAT_CONVERSATION_FILTER,
  extractAccountCustomFilters,
  extractFilterConversationsMetaFromPages,
  extractFilterConversationsPayloadFromPages,
  customFilterQueryToDraft,
  customFilterQueryToRequest,
  parseCustomFilterId,
  DEFAULT_CHAT_CONVERSATION_STATUSES,
  conversationStatusBadgeStyle,
  conversationStatusLabel,
  normalizeConversationStatuses,
  countActiveChatConversationFilters,
  hasActiveChatConversationFilter,
  type ChatConversationFilterDraft,
} from "../utils/conversation-filter";
import {
  buildAppliedFilterDraftFromQuery,
  buildRailFilterQueryFromDraft,
  CLEAR_RAIL_FILTER_QUERY,
  CLEAR_SIDEBAR_SCOPE_QUERY,
  CommaArrayParam,
  hasRailFilterQuery,
  parseSidebarAssigneeFilter,
} from "../utils/chat-filter-query-params";
import type { AccountCustomFilter } from "@/services/chatwoot/interface";

/** Cột thư mục bọc memo: chỉ vẽ lại khi props thật sự đổi. */
const MemoChatNotificationSidebar = memo(ChatNotificationSidebar);

/** Cửa sổ nhỏ hơn mức này thì tự thu gọn thanh menu trái của ứng dụng khi vào màn trò chuyện, nhường chỗ cho hội thoại. */
const APP_SIDEBAR_AUTO_COLLAPSE_BELOW = 1680;
const CUSTOMER_PANEL_STORAGE_KEY = "omni-chat-customer-panel";

/**
 * Thanh menu trái của ứng dụng chiếm 280px: cửa sổ không thật rộng thì thu gọn nó khi vào màn trò chuyện
 * và trả lại như cũ khi rời đi. Chỉ thu gọn một lần lúc vào; người dùng mở lại thì giữ nguyên ý họ.
 *
 * Tách thành component riêng vì useSidebar() làm component dùng nó vẽ lại mỗi lần thanh menu thu/mở;
 * để trong Chats thì cả màn trò chuyện vẽ lại đúng lúc animation bắt đầu, làm thanh menu khựng.
 */
function AppSidebarAutoCollapse() {
  const {
    open: appSidebarOpen,
    setOpen: setAppSidebarOpen,
    isMobile: isAppSidebarMobile,
  } = useSidebar();
  const appSidebarOpenRef = useRef(appSidebarOpen);
  const setAppSidebarOpenRef = useRef(setAppSidebarOpen);
  useEffect(() => {
    appSidebarOpenRef.current = appSidebarOpen;
    setAppSidebarOpenRef.current = setAppSidebarOpen;
  });
  useEffect(() => {
    if (isAppSidebarMobile) return;
    if (window.innerWidth >= APP_SIDEBAR_AUTO_COLLAPSE_BELOW) return;
    if (!appSidebarOpenRef.current) return;

    setAppSidebarOpenRef.current(false);
    return () => setAppSidebarOpenRef.current(true);
  }, [isAppSidebarMobile]);
  return null;
}

/** Hằng số ổn định: mảng tạo mới mỗi lần render sẽ làm mọi component con bị vẽ lại. */
const NO_USERS: ChatUser[] = [];
const NO_MESSAGES: ChatMessage[] = [];

/** Tuỳ chỉnh nền rail lọc chat — đổi class Tailwind tại đây (chỉ dark hoặc cả light) */
const CHAT_FILTER_RAIL_OVERLAY_SURFACE = "dark:bg-slate-950/50";

function ConversationListStatusBadge({
  status,
}: {
  status: string | string[];
}) {
  const statuses = normalizeConversationStatuses(status);
  if (statuses.length === 0) return null;

  return (
    <span
      className="flex shrink-0 items-center gap-1"
      title={statuses.map(conversationStatusLabel).join(", ")}
    >
      {statuses.map((value) => (
        <span
          key={value}
          className={cn(
            "size-2 rounded-full",
            conversationStatusBadgeStyle(value).dot,
          )}
          aria-label={conversationStatusLabel(value)}
        />
      ))}
    </span>
  );
}

function ConversationListCountBadge({ count }: { count: number }) {
  const { tx: i18n } = useLocale();
  return (
    <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-primary/25 bg-primary/10 px-2 py-2 text-[11px] font-semibold leading-none tabular-nums text-primary">
      {count}
      <span className="font-normal text-primary/75">{i18n("cuộc")}</span>
    </span>
  );
}

type ChatFilterSearchButtonProps = {
  activeFilterCount: number;
  onClick: () => void;
  buttonClassName?: string;
  iconClassName?: string;
  tooltipSide?: "top" | "right" | "bottom" | "left";
};

function ChatFilterSearchButton({
  activeFilterCount,
  onClick,
  buttonClassName,
  iconClassName = "size-4",
  tooltipSide = "top",
}: ChatFilterSearchButtonProps) {
  const { tx: i18n } = useLocale();
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          onClick={onClick}
          className={cn("relative shrink-0 cursor-pointer", buttonClassName)}
          aria-label={
            activeFilterCount > 0
              ? i18n("Mở bộ lọc ({activeFilterCount} điều kiện)", { activeFilterCount: asText(activeFilterCount) })
              : i18n("Mở sidebar tìm kiếm")
          }
        >
          <Search className={iconClassName} />
          {activeFilterCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 z-10 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[9px] font-bold text-white">
              {activeFilterCount > 99 ? "99+" : activeFilterCount}
            </span>
          )}
        </Button>
      </TooltipTrigger>
      <TooltipContent side={tooltipSide}>
        {activeFilterCount > 0
          ? i18n("Bộ lọc ({activeFilterCount} điều kiện)", { activeFilterCount: asText(activeFilterCount) })
          : i18n("Mở sidebar tìm kiếm")}
      </TooltipContent>
    </Tooltip>
  );
}

type ChatFilterSaveButtonProps = {
  mode: "create" | "update";
  disabled?: boolean;
  onClick: () => void;
  buttonClassName?: string;
  iconClassName?: string;
  tooltipSide?: "top" | "right" | "bottom" | "left";
};

function ChatFilterSaveButton({
  mode,
  disabled = false,
  onClick,
  buttonClassName,
  iconClassName = "size-4",
  tooltipSide = "top",
}: ChatFilterSaveButtonProps) {
  const { tx: i18n } = useLocale();
  const label = mode === "update" ? "Cập nhật bộ lọc" : "Lưu bộ lọc";

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          onClick={onClick}
          disabled={disabled}
          className={cn("shrink-0 cursor-pointer", buttonClassName)}
          aria-label={i18n(label)}
        >
          {mode === "update" ? (
            <PenBox className={iconClassName} />
          ) : (
            <Save className={iconClassName} />
          )}
        </Button>
      </TooltipTrigger>
      <TooltipContent side={tooltipSide}>{i18n(label)}</TooltipContent>
    </Tooltip>
  );
}

type ChatFilterDeleteButtonProps = {
  onClick: () => void;
  buttonClassName?: string;
  iconClassName?: string;
  tooltipSide?: "top" | "right" | "bottom" | "left";
};

function ChatFilterDeleteButton({
  onClick,
  buttonClassName,
  iconClassName = "size-4",
  tooltipSide = "top",
}: ChatFilterDeleteButtonProps) {
  const { tx: i18n } = useLocale();
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          onClick={onClick}
          className={cn(
            "shrink-0 cursor-pointer text-destructive hover:bg-destructive/10 hover:text-destructive",
            buttonClassName,
          )}
          aria-label={i18n("Xóa bộ lọc")}
        >
          <Trash2 className={iconClassName} />
        </Button>
      </TooltipTrigger>
      <TooltipContent side={tooltipSide}>{i18n("Xóa bộ lọc")}</TooltipContent>
    </Tooltip>
  );
}

type ChatSidebarFilterToolbarProps = {
  appliedFilterCount: number;
  customFilterDialogMode: "create" | "update";
  canSaveCustomFilter: boolean;
  canDeleteCustomFilter: boolean;
  onOpenFilterRail: () => void;
  onClearFilters: () => void;
  onOpenSaveDialog: () => void;
  onOpenDeleteDialog: () => void;
  compact?: boolean;
};

const FILTER_TOOLBAR_ICON_BUTTON_CLASS = "size-8";
const FILTER_TOOLBAR_ICON_CLASS = "size-3.5";
const CHAT_SPLIT_HEADER_CLASS =
  "flex h-16 shrink-0 items-center border-b border-border";

type FilterActionsMenuProps = Pick<
  ChatSidebarFilterToolbarProps,
  | "appliedFilterCount"
  | "customFilterDialogMode"
  | "canSaveCustomFilter"
  | "canDeleteCustomFilter"
  | "onClearFilters"
  | "onOpenSaveDialog"
  | "onOpenDeleteDialog"
> & {
  triggerClassName?: string;
  tooltipSide?: "top" | "right" | "bottom" | "left";
  menuSide?: "top" | "right" | "bottom" | "left";
};

function FilterActionsMenu({
  appliedFilterCount,
  customFilterDialogMode,
  canSaveCustomFilter,
  canDeleteCustomFilter,
  onClearFilters,
  onOpenSaveDialog,
  onOpenDeleteDialog,
  triggerClassName,
  tooltipSide = "top",
  menuSide = "bottom",
}: FilterActionsMenuProps) {
  const { tx: i18n } = useLocale();
  const saveLabel =
    customFilterDialogMode === "update" ? "Cập nhật bộ lọc" : "Lưu bộ lọc";

  return (
    <DropdownMenu>
      <Tooltip>
        <TooltipTrigger asChild>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className={cn(
                "shrink-0 cursor-pointer",
                FILTER_TOOLBAR_ICON_BUTTON_CLASS,
                triggerClassName,
              )}
              aria-label={i18n("Thao tác bộ lọc")}
            >
              <EllipsisVertical className={FILTER_TOOLBAR_ICON_CLASS} />
            </Button>
          </DropdownMenuTrigger>
        </TooltipTrigger>
        <TooltipContent side={tooltipSide}>{i18n("Thao tác bộ lọc")}</TooltipContent>
      </Tooltip>
      <DropdownMenuContent align="end" side={menuSide} className="w-48">
        <DropdownMenuItem
          onClick={onClearFilters}
          disabled={appliedFilterCount === 0}
        >
          <RotateCcw className="size-4" />
          {i18n("Reset bộ lọc")}
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={onOpenSaveDialog}
          disabled={!canSaveCustomFilter}
        >
          {customFilterDialogMode === "update" ? (
            <PenBox className="size-4" />
          ) : (
            <Save className="size-4" />
          )}
          {saveLabel}
        </DropdownMenuItem>
        {canDeleteCustomFilter && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              variant="destructive"
              onClick={onOpenDeleteDialog}
            >
              <Trash2 className="size-4" />
              {i18n("Xóa bộ lọc")}
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function ChatSidebarFilterToolbar({
  appliedFilterCount,
  customFilterDialogMode,
  canSaveCustomFilter,
  canDeleteCustomFilter,
  onOpenFilterRail,
  onClearFilters,
  onOpenSaveDialog,
  onOpenDeleteDialog,
  compact = false,
}: ChatSidebarFilterToolbarProps) {
  const { tx: i18n } = useLocale();
  const sharedMenuProps: FilterActionsMenuProps = {
    appliedFilterCount,
    customFilterDialogMode,
    canSaveCustomFilter,
    canDeleteCustomFilter,
    onClearFilters,
    onOpenSaveDialog,
    onOpenDeleteDialog,
  };

  if (compact) {
    return (
      <div className="flex w-full items-center justify-center gap-0.5">
        <ChatFilterSearchButton
          activeFilterCount={appliedFilterCount}
          onClick={onOpenFilterRail}
          buttonClassName={FILTER_TOOLBAR_ICON_BUTTON_CLASS}
          iconClassName={FILTER_TOOLBAR_ICON_CLASS}
          tooltipSide="right"
        />
        <FilterActionsMenu
          {...sharedMenuProps}
          tooltipSide="right"
          menuSide="right"
        />
      </div>
    );
  }

  return (
    <div className="flex items-center gap-0.5 rounded-lg border bg-muted/30 p-0.5 shadow-sm">
      <ChatFilterSearchButton
        activeFilterCount={appliedFilterCount}
        onClick={onOpenFilterRail}
        buttonClassName={FILTER_TOOLBAR_ICON_BUTTON_CLASS}
        iconClassName={FILTER_TOOLBAR_ICON_CLASS}
      />
      <div className="mx-0.5 h-5 w-px shrink-0 bg-border" aria-hidden="true" />
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            onClick={onClearFilters}
            disabled={appliedFilterCount === 0}
            className={cn(
              "cursor-pointer shrink-0",
              FILTER_TOOLBAR_ICON_BUTTON_CLASS,
            )}
            aria-label={i18n("Reset bộ lọc")}
          >
            <RotateCcw className={FILTER_TOOLBAR_ICON_CLASS} />
          </Button>
        </TooltipTrigger>
        <TooltipContent>{i18n("Reset bộ lọc")}</TooltipContent>
      </Tooltip>
      <ChatFilterSaveButton
        mode={customFilterDialogMode}
        disabled={!canSaveCustomFilter}
        onClick={onOpenSaveDialog}
        buttonClassName={FILTER_TOOLBAR_ICON_BUTTON_CLASS}
        iconClassName={FILTER_TOOLBAR_ICON_CLASS}
      />
      {canDeleteCustomFilter && (
        <ChatFilterDeleteButton
          onClick={onOpenDeleteDialog}
          buttonClassName={FILTER_TOOLBAR_ICON_BUTTON_CLASS}
          iconClassName={FILTER_TOOLBAR_ICON_CLASS}
        />
      )}
    </div>
  );
}

type ChatSidebarCollapsedHeaderProps = {
  onExpand: () => void;
  filterToolbar: ChatSidebarFilterToolbarProps;
};

function ChatSidebarCollapsedHeader({
  onExpand,
  filterToolbar,
}: ChatSidebarCollapsedHeaderProps) {
  const { tx: i18n } = useLocale();
  return (
    <div className="flex h-full w-full">
      <div className="flex w-16 shrink-0 items-center justify-center border-r px-1 py-2">
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="secondary"
              size="icon"
              onClick={onExpand}
              className={cn(
                "shrink-0 cursor-pointer shadow-sm",
                FILTER_TOOLBAR_ICON_BUTTON_CLASS,
              )}
              aria-label={i18n("Mở danh sách trò chuyện")}
            >
              <ArrowRightCircleIcon className={FILTER_TOOLBAR_ICON_CLASS} />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="right">{i18n("Mở danh sách trò chuyện")}</TooltipContent>
        </Tooltip>
      </div>
      <div className="flex min-w-0 w-20 flex-1 items-center justify-center px-1 py-2">
        <ChatSidebarFilterToolbar compact {...filterToolbar} />
      </div>
    </div>
  );
}

const normalizeConversation = (
  conversation: Record<string, unknown>,
): ChatConversation => {
  const meta = (conversation["meta"] ?? {}) as Record<string, unknown>;
  const sender = (meta.sender ?? {}) as Record<string, unknown>;
  const assignee = (meta.assignee ?? {}) as Record<string, unknown>;
  const lastMessage = (conversation["last_non_activity_message"] ??
    {}) as Record<string, unknown>;

  const senderId =
    typeof sender.id === "number" || typeof sender.id === "string"
      ? String(sender.id)
      : typeof conversation.contact_id === "number"
        ? String(conversation.contact_id)
        : "unknown-user";

  const conversationId =
    typeof conversation.id === "number" || typeof conversation.id === "string"
      ? String(conversation.id)
      : typeof conversation.uuid === "string"
        ? conversation.uuid
        : `conversation-${Date.now()}`;

  const name =
    typeof sender.name === "string" && sender.name.length > 0
      ? sender.name
      : `Cuộc trò chuyện #${conversationId}`;

  const avatar =
    (typeof sender.thumbnail === "string" && sender.thumbnail) ||
    (typeof sender.avatar_url === "string" && sender.avatar_url) ||
    "";

  const unreadCount =
    typeof conversation["unread_count"] === "number"
      ? conversation["unread_count"]
      : 0;
  const labels = Array.isArray(conversation["labels"])
    ? conversation["labels"].filter(
        (label): label is string =>
          typeof label === "string" && label.trim().length > 0,
      )
    : [];

  const lastMessageContent =
    (typeof lastMessage.content === "string" && lastMessage.content) ||
    (typeof conversation["last_activity_message"] === "string" &&
      conversation["last_activity_message"]) ||
    "Chưa có tin nhắn";

  // Sort list by the latest conversation activity, not only by the last
  // non-activity message. Actions like adding labels update `last_activity_at`
  // while `last_non_activity_message` may still point to an older message.
  const lastMessageTimestamp = coerceToDate(
    conversation["last_activity_at"] ??
      conversation["timestamp"] ??
      conversation.updated_at ??
      lastMessage.created_at ??
      conversation.created_at,
  );

  const rawInboxId = conversation["inbox_id"];
  const inboxId =
    typeof rawInboxId === "number"
      ? rawInboxId
      : typeof rawInboxId === "string"
        ? Number(rawInboxId)
        : Number.NaN;

  return {
    id: conversationId,
    type: "direct",
    participants: [senderId],
    name,
    avatar,
    labels,
    lastMessage: {
      id:
        typeof lastMessage.id === "number" || typeof lastMessage.id === "string"
          ? String(lastMessage.id)
          : `last-${conversationId}`,
      content: lastMessageContent,
      timestamp: String(lastMessageTimestamp),
      senderId,
    },
    unreadCount,
    isPinned: false,
    isMuted: Boolean(conversation["muted"]),
    status:
      typeof conversation["status"] === "string"
        ? conversation["status"]
        : "open",
    inboxId: Number.isFinite(inboxId) ? inboxId : undefined,
    meta: {
      sender: {
        id:
          typeof sender.id === "number" || typeof sender.id === "string"
            ? String(sender.id)
            : undefined,
        name: typeof sender.name === "string" ? sender.name : undefined,
        email: typeof sender.email === "string" ? sender.email : undefined,
        phoneNumber:
          typeof sender.phone_number === "string"
            ? sender.phone_number
            : undefined,
        identifier:
          typeof sender.identifier === "string" ? sender.identifier : undefined,
        thumbnail:
          typeof sender.thumbnail === "string" ? sender.thumbnail : undefined,
        availabilityStatus:
          typeof sender.availability_status === "string"
            ? sender.availability_status
            : undefined,
        lastActivityAt:
          typeof sender.last_activity_at === "number" ||
          typeof sender.last_activity_at === "string"
            ? String(sender.last_activity_at)
            : undefined,
        createdAt:
          typeof sender.created_at === "number" ||
          typeof sender.created_at === "string"
            ? String(sender.created_at)
            : undefined,
      },
      channel: typeof meta.channel === "string" ? meta.channel : undefined,
      assignee: {
        id:
          typeof assignee.id === "number" || typeof assignee.id === "string"
            ? String(assignee.id)
            : undefined,
        availableName:
          typeof assignee.available_name === "string"
            ? assignee.available_name
            : undefined,
        name: typeof assignee.name === "string" ? assignee.name : undefined,
        email: typeof assignee.email === "string" ? assignee.email : undefined,
        role: typeof assignee.role === "string" ? assignee.role : undefined,
        thumbnail:
          typeof assignee.thumbnail === "string"
            ? assignee.thumbnail
            : undefined,
        availabilityStatus:
          typeof assignee.availability_status === "string"
            ? assignee.availability_status
            : undefined,
      },
      assigneeType:
        typeof meta.assignee_type === "string" ? meta.assignee_type : undefined,
      hmacVerified:
        typeof meta.hmac_verified === "boolean"
          ? meta.hmac_verified
          : undefined,
    },
  };
};

// Giữ nguyên đối tượng ChatConversation cho bản ghi thô không đổi: danh sách (mỗi dòng đã memo) chỉ vẽ lại
// đúng dòng nào thật sự đổi, thay vì cả trăm dòng mỗi lần cache hội thoại được cập nhật.
const normalizedConversationCache = new WeakMap<object, ChatConversation>();

const normalizeConversationCached = (
  conversation: Record<string, unknown>,
): ChatConversation => {
  const cached = normalizedConversationCache.get(conversation);
  if (cached) return cached;

  const next = normalizeConversation(conversation);
  normalizedConversationCache.set(conversation, next);
  return next;
};

export function Chat() {
  const { tx: i18n } = useLocale();
  const users = NO_USERS;
  const [query, setQuery] = useQueryParams({
    conversation_id: StringParam,
    message_id: StringParam,
    assignee: StringParam,
    inbox_id: NumberParam,
    team_id: StringParam,
    label: StringParam,
    custom_filter: NumberParam,
    status: CommaArrayParam,
    filter_assignee: StringParam,
    filter_inbox: StringParam,
    filter_labels: CommaArrayParam,
  });
  const selectedConversationFromQuery = query.conversation_id ?? null;

  const sidebarConversationAssignee = parseSidebarAssigneeFilter(
    query.assignee,
  );
  const sidebarInboxId =
    typeof query.inbox_id === "number" && Number.isFinite(query.inbox_id)
      ? query.inbox_id
      : null;
  const sidebarTeamId = query.team_id?.trim() ? query.team_id.trim() : null;
  const sidebarLabel = query.label?.trim() ? query.label.trim() : null;
  const sidebarCustomFilterId =
    typeof query.custom_filter === "number" &&
    Number.isFinite(query.custom_filter)
      ? query.custom_filter
      : null;

  const [conversationAssigneeType, setConversationAssigneeType] =
    useState<ConversationAssigneeType>("all");

  const [isChatFilterRailOpen, setIsChatFilterRailOpen] = useState(false);
  const [chatFilterDraft, setChatFilterDraft] =
    useState<ChatConversationFilterDraft>(EMPTY_CHAT_CONVERSATION_FILTER);
  const [isCustomFilterDialogOpen, setIsCustomFilterDialogOpen] =
    useState(false);
  const [isCustomFilterDeleteDialogOpen, setIsCustomFilterDeleteDialogOpen] =
    useState(false);

  const isChatFilterActive =
    sidebarCustomFilterId !== null || hasRailFilterQuery(query);

  const appliedChatFilter = useMemo(
    () => buildAppliedFilterDraftFromQuery(query),
    [query],
  );

  const { user } = useAuth();
  const tenantId = user?.tenant_id ?? "";
  const queryClient = useQueryClient();

  const { data: customFiltersResponse } = useListAccountCustomFilters(tenantId);

  const savedCustomFilters = useMemo(
    () => extractAccountCustomFilters(customFiltersResponse),
    [customFiltersResponse],
  );

  const selectedSidebarCustomFilter = useMemo(
    () =>
      sidebarCustomFilterId
        ? (savedCustomFilters.find(
            (filter) =>
              parseCustomFilterId(filter.id) === sidebarCustomFilterId,
          ) ?? null)
        : null,
    [savedCustomFilters, sidebarCustomFilterId],
  );

  const activeFilterRequest = useMemo((): FilterConversationsRequest | null => {
    if (!isChatFilterActive) return null;

    if (sidebarCustomFilterId && selectedSidebarCustomFilter) {
      return customFilterQueryToRequest(selectedSidebarCustomFilter.query);
    }

    if (hasRailFilterQuery(query)) {
      return buildFilterConversationsPayload(appliedChatFilter);
    }

    return null;
  }, [
    appliedChatFilter,
    isChatFilterActive,
    query,
    selectedSidebarCustomFilter,
    sidebarCustomFilterId,
  ]);

  const exitChatFilterMode = useCallback(() => {
    setChatFilterDraft(EMPTY_CHAT_CONVERSATION_FILTER);
    setIsChatFilterRailOpen(false);
    setQuery(CLEAR_RAIL_FILTER_QUERY, "replaceIn");
  }, [setQuery]);

  const handleSidebarConversationAssigneeChange = useCallback(
    (value: ConversationSidebarAssigneeFilter) => {
      setQuery(
        {
          assignee: value,
          ...CLEAR_SIDEBAR_SCOPE_QUERY,
        },
        "replaceIn",
      );
    },
    [setQuery],
  );

  const handleSidebarInboxChange = useCallback(
    (inboxId: number | null) => {
      setQuery(
        {
          assignee: undefined,
          inbox_id: inboxId ?? undefined,
          team_id: undefined,
          label: undefined,
          ...CLEAR_RAIL_FILTER_QUERY,
        },
        "replaceIn",
      );
    },
    [setQuery],
  );

  const handleSidebarTeamChange = useCallback(
    (teamId: string | null) => {
      setQuery(
        {
          assignee: undefined,
          inbox_id: undefined,
          team_id: teamId ?? undefined,
          label: undefined,
          ...CLEAR_RAIL_FILTER_QUERY,
        },
        "replaceIn",
      );
    },
    [setQuery],
  );

  const handleSidebarLabelChange = useCallback(
    (label: ConversationSidebarLabelFilter) => {
      setQuery(
        {
          assignee: undefined,
          inbox_id: undefined,
          team_id: undefined,
          label: label ?? undefined,
          ...CLEAR_RAIL_FILTER_QUERY,
        },
        "replaceIn",
      );
    },
    [setQuery],
  );

  const sidebarFilterBundle = useMemo(
    () =>
      buildSidebarFilterRequest({
        conversationAssignee: sidebarConversationAssignee,
        inboxId: sidebarInboxId,
        teamId: sidebarTeamId,
        label: sidebarLabel,
      }),
    [sidebarConversationAssignee, sidebarInboxId, sidebarTeamId, sidebarLabel],
  );

  const listFilterRequest = useMemo((): FilterConversationsRequest => {
    if (isChatFilterActive && activeFilterRequest?.payload?.length) {
      return activeFilterRequest;
    }
    return sidebarFilterBundle.request;
  }, [activeFilterRequest, isChatFilterActive, sidebarFilterBundle.request]);

  const listFilterQuery = useMemo(
    () => (isChatFilterActive ? undefined : sidebarFilterBundle.query),
    [isChatFilterActive, sidebarFilterBundle.query],
  );

  const conversationListNavigationKey = useMemo(() => {
    if (isChatFilterActive) {
      if (sidebarCustomFilterId) {
        return `filter:${sidebarCustomFilterId}`;
      }
      return `rail-filter:${JSON.stringify(activeFilterRequest?.payload ?? [])}`;
    }
    if (typeof sidebarInboxId === "number") {
      return `inbox:${sidebarInboxId}`;
    }
    if (typeof sidebarTeamId === "string" && sidebarTeamId.length > 0) {
      return `team:${sidebarTeamId}`;
    }
    if (sidebarLabel) {
      return `label:${sidebarLabel}`;
    }
    return `assignee:${sidebarConversationAssignee}`;
  }, [
    isChatFilterActive,
    sidebarCustomFilterId,
    activeFilterRequest,
    sidebarInboxId,
    sidebarTeamId,
    sidebarLabel,
    sidebarConversationAssignee,
  ]);

  const conversationListNavigationKeyRef = useRef(
    conversationListNavigationKey,
  );

  useEffect(() => {
    if (!tenantId) return;

    if (
      conversationListNavigationKeyRef.current === conversationListNavigationKey
    ) {
      return;
    }

    conversationListNavigationKeyRef.current = conversationListNavigationKey;

    void queryClient.resetQueries({
      queryKey: chatwootOmniKeys.tenantConversationsBase(tenantId),
    });
  }, [conversationListNavigationKey, tenantId, queryClient]);

  const {
    data: filteredConversationsList,
    isLoading: isFilterLoading,
    isFetching: isFilterFetching,
    isFetchingNextPage: isFilterFetchingNextPage,
    fetchNextPage: fetchNextFilterPage,
    hasNextPage: hasNextFilterPage,
  } = useInfiniteFilterConversations(
    tenantId,
    listFilterRequest,
    Boolean(tenantId && listFilterRequest.payload.length),
    listFilterQuery,
  );

  const filteredConversationPages = filteredConversationsList?.pages;

  const filteredChatwootPayload = useMemo(
    () => extractFilterConversationsPayloadFromPages(filteredConversationPages),
    [filteredConversationPages],
  );

  const displayConversations = useMemo(
    () => (filteredChatwootPayload ?? []).map(normalizeConversationCached),
    [filteredChatwootPayload],
  );

  const isConversationListLoading = isFilterLoading;
  const isConversationListFetching = isFilterFetching;
  const isApplyingChatFilter =
    isChatFilterActive && isFilterFetching && !isFilterFetchingNextPage;

  const chatwootConversationsMeta = useMemo(() => {
    const filterMeta = extractFilterConversationsMetaFromPages(
      filteredConversationPages,
    );
    if (filterMeta) return filterMeta;
    if (filteredChatwootPayload !== null) {
      const total = displayConversations.length;
      return {
        mine_count: 0,
        assigned_count: 0,
        unassigned_count: 0,
        all_count: total,
      } satisfies TenantConversationsListMeta;
    }
    return null;
  }, [
    displayConversations.length,
    filteredChatwootPayload,
    filteredConversationPages,
  ]);

  const handleLoadMoreConversations = useCallback(() => {
    if (!hasNextFilterPage || isFilterFetchingNextPage) return;
    void fetchNextFilterPage();
  }, [fetchNextFilterPage, hasNextFilterPage, isFilterFetchingNextPage]);

  const shouldHideConversationTabs =
    isChatFilterActive ||
    sidebarInboxId !== null ||
    sidebarLabel !== null ||
    sidebarTeamId !== null ||
    sidebarConversationAssignee !== "me";

  // Chỉ đăng ký đúng phần dữ liệu cần dùng: đăng ký cả store khiến mọi thay đổi (tin nhắn của hội thoại
  // khác, đánh dấu đã đọc...) đều vẽ lại cả màn hình và toàn bộ danh sách.
  const selectedConversationInStore = useChat((state) => state.selectedConversation);
  const setSelectedConversation = useChat((state) => state.setSelectedConversation);
  const setConversations = useChat((state) => state.setConversations);
  const toggleMute = useChat((state) => state.toggleMute);
  const selectedConversation = selectedConversationFromQuery;

  // Cột thư mục ít dùng nên thu gọn sẵn, nhường chỗ cho nội dung hội thoại
  const [isNotificationSidebarCollapsed, setIsNotificationSidebarCollapsed] =
    useState(true);
  const [isConversationListCollapsed, setIsConversationListCollapsed] =
    useState(false);

  // Callback ổn định để danh sách (đã memo) không phải vẽ lại mỗi khi màn hình này vẽ lại.
  const setQueryRef = useRef(setQuery);
  const selectedFromQueryRef = useRef(selectedConversationFromQuery);
  useEffect(() => {
    setQueryRef.current = setQuery;
    selectedFromQueryRef.current = selectedConversationFromQuery;
  });

  // Điện thoại: mở hội thoại là một bước điều hướng mới, nên nút Back của máy (hay vuốt quay lại)
  // đưa người dùng về danh sách chứ không rời khỏi màn trò chuyện.
  const layoutRef = useRef<ChatLayout>("wide");
  const pushedSelectionRef = useRef(false);

  const handleSelectConversationFromList = useCallback((id: string) => {
    if (layoutRef.current === "narrow") {
      pushedSelectionRef.current = true;
      setQueryRef.current({ conversation_id: id, message_id: undefined }, "pushIn");
      return;
    }
    setQueryRef.current({ conversation_id: id, message_id: undefined }, "replaceIn");
  }, []);

  // J/K: hội thoại kế tiếp/trước theo đúng thứ tự đang hiện trong danh sách; R: đưa con trỏ vào ô soạn
  const stepConversation = useCallback(
    (direction: 1 | -1) => {
      const ids = [
        ...new Set(
          Array.from(document.querySelectorAll<HTMLElement>("[data-conversation-id]"), (row) =>
            row.getAttribute("data-conversation-id"),
          ).filter((id): id is string => !!id),
        ),
      ];
      if (ids.length === 0) return;
      const current = selectedFromQueryRef.current;
      const index = current ? ids.indexOf(current) : -1;
      const next = ids[index < 0 ? 0 : Math.min(ids.length - 1, Math.max(0, index + direction))];
      if (!next || next === current) return;
      handleSelectConversationFromList(next);
      document
        .querySelector(`[data-conversation-id="${CSS.escape(next)}"]`)
        ?.scrollIntoView({ block: "nearest" });
    },
    [handleSelectConversationFromList],
  );
  useShortcut("chats.next", () => stepConversation(1));
  useShortcut("chats.prev", () => stepConversation(-1));
  useShortcut("chats.reply", () => {
    document.querySelector<HTMLTextAreaElement>("textarea[data-chat-composer]")?.focus();
  });

  const handleBackToList = useCallback(() => {
    if (pushedSelectionRef.current) {
      pushedSelectionRef.current = false;
      window.history.back();
      return;
    }
    setQueryRef.current({ conversation_id: undefined }, "replaceIn");
  }, []);

  const handleConversationDeleted = useCallback((id: string) => {
    if (selectedFromQueryRef.current === id) {
      setQueryRef.current({ conversation_id: undefined }, "replaceIn");
    }
  }, []);

  const openChatFilterRail = useCallback(() => {
    setChatFilterDraft(appliedChatFilter);
    setIsChatFilterRailOpen(true);
  }, [appliedChatFilter]);

  const handleClearChatFilters = useCallback(() => {
    exitChatFilterMode();
  }, [exitChatFilterMode]);

  const handleApplyChatFilters = useCallback(() => {
    if (!tenantId || !hasActiveChatConversationFilter(chatFilterDraft)) {
      return;
    }

    setQuery(buildRailFilterQueryFromDraft(chatFilterDraft), "replaceIn");
    setIsChatFilterRailOpen(false);
  }, [chatFilterDraft, setQuery, tenantId]);

  const handleSidebarCustomFilterSelect = useCallback(
    (filter: AccountCustomFilter) => {
      if (!tenantId) return;

      const filterId = parseCustomFilterId(filter.id);
      if (filterId === null) return;

      setQuery(
        {
          assignee: undefined,
          inbox_id: undefined,
          team_id: undefined,
          label: undefined,
          custom_filter: filterId,
          status: undefined,
          filter_assignee: undefined,
          filter_inbox: undefined,
          filter_labels: undefined,
        },
        "replaceIn",
      );
      setChatFilterDraft(customFilterQueryToDraft(filter.query));
      setIsChatFilterRailOpen(false);
    },
    [setQuery, tenantId],
  );

  const appliedChatFilterCount = useMemo(
    () =>
      isChatFilterActive
        ? countActiveChatConversationFilters(appliedChatFilter)
        : 0,
    [appliedChatFilter, isChatFilterActive],
  );

  const customFilterDialogMode = sidebarCustomFilterId ? "update" : "create";
  const canSaveCustomFilter = isChatFilterActive && appliedChatFilterCount > 0;
  const canDeleteCustomFilter = sidebarCustomFilterId !== null;

  const { mutate: deleteCustomFilter, isPending: isDeletingCustomFilter } =
    useDeleteAccountCustomFilter();

  const handleConfirmDeleteCustomFilter = useCallback(() => {
    if (!tenantId || sidebarCustomFilterId === null) return;

    deleteCustomFilter(
      { tenantId, filterId: sidebarCustomFilterId },
      {
        onSuccess: (res) => {
          if (res.status_code === 200) {
            setIsCustomFilterDeleteDialogOpen(false);
            handleClearChatFilters();
          }
        },
      },
    );
  }, [
    tenantId,
    sidebarCustomFilterId,
    deleteCustomFilter,
    handleClearChatFilters,
  ]);

  const conversationListStatus = isChatFilterActive
    ? appliedChatFilter.status
    : [...DEFAULT_CHAT_CONVERSATION_STATUSES];

  const filteredConversationCount = useMemo(() => {
    if (!isChatFilterActive) return 0;
    return chatwootConversationsMeta?.all_count ?? displayConversations.length;
  }, [
    isChatFilterActive,
    chatwootConversationsMeta?.all_count,
    displayConversations.length,
  ]);

  const [replyDraft, setReplyDraft] = useState<ReplyDraft | null>(null);
  const [pendingMessages, setPendingMessages] = useState<PendingMessage[]>([]);

  useEffect(() => {
    setReplyDraft(null);
    setPendingMessages([]);
  }, [selectedConversation]);

  const conversationFromDisplayList = useMemo(
    () =>
      selectedConversation
        ? displayConversations.find((conv) => conv.id === selectedConversation)
        : undefined,
    [displayConversations, selectedConversation],
  );

  const [activeConversationSnapshot, setActiveConversationSnapshot] =
    useState<ChatConversation | null>(null);
  const previousSelectedConversationRef = useRef<string | null>(null);

  useEffect(() => {
    if (!selectedConversation) {
      setActiveConversationSnapshot(null);
      previousSelectedConversationRef.current = null;
      return;
    }

    const selectionChanged =
      previousSelectedConversationRef.current !== selectedConversation;
    previousSelectedConversationRef.current = selectedConversation;

    if (conversationFromDisplayList) {
      setActiveConversationSnapshot(conversationFromDisplayList);
      return;
    }

    if (selectionChanged) {
      setActiveConversationSnapshot(null);
    }
  }, [selectedConversation, conversationFromDisplayList]);

  useEffect(() => {
    const nextConversations = [...displayConversations];

    if (selectedConversation) {
      const isSelectedVisible = displayConversations.some(
        (conv) => conv.id === selectedConversation,
      );

      if (!isSelectedVisible && activeConversationSnapshot) {
        nextConversations.push(activeConversationSnapshot);
      }
    }

    setConversations(nextConversations);
    useChatUnreadStore.getState().mergeFromConversations(displayConversations);
  }, [
    activeConversationSnapshot,
    displayConversations,
    selectedConversation,
    setConversations,
  ]);

  useEffect(() => {
    if (selectedConversationInStore !== selectedConversation) {
      setSelectedConversation(selectedConversation);
    }
  }, [
    selectedConversation,
    selectedConversationInStore,
    setSelectedConversation,
  ]);

  const storeConversation = useChat((state) =>
    selectedConversation
      ? state.conversations.find((conv) => conv.id === selectedConversation)
      : undefined,
  );

  const currentConversation = useMemo(() => {
    if (!activeConversationSnapshot) return undefined;

    if (
      !storeConversation ||
      storeConversation.id !== activeConversationSnapshot.id
    ) {
      return activeConversationSnapshot;
    }

    return {
      ...activeConversationSnapshot,
      isMuted: storeConversation.isMuted,
      isPinned: storeConversation.isPinned,
      unreadCount: storeConversation.unreadCount,
      status: storeConversation.status ?? activeConversationSnapshot.status,
      lastMessage:
        storeConversation.lastMessage ?? activeConversationSnapshot.lastMessage,
    };
  }, [activeConversationSnapshot, storeConversation]);

  const storeMessages = useChat((state) =>
    selectedConversation ? state.messages[selectedConversation] : undefined,
  );

  // Chat còn chờ người nhận: chưa mở khung tin nhắn, chỉ hiện màn hình Nhận chat (máy chủ cũng chặn đọc/gửi)
  useChatQueueRealtime();
  const queueEntry = useChatQueueEntry(selectedConversation);
  const queueGate = queueEntry && !queueEntry.can_open ? queueEntry : null;
  const currentMessages = storeMessages ?? NO_MESSAGES;

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const handleSendMessage = (_content: string) => {
    // Tin nhắn thực sẽ xuất hiện sau khi React Query invalidate và refetch
  };

  const handleBeforeSend = useCallback(
    (id: string, content: string, filesCount: number) => {
      if (!selectedConversation) return;
      setPendingMessages((prev) => [
        ...prev,
        {
          id,
          content,
          filesCount,
          created_at: new Date().toISOString(),
          status: "sending",
          conversationId: selectedConversation,
        },
      ]);
    },
    [selectedConversation],
  );

  const handleSendResult = useCallback(
    (id: string, succeeded: boolean, retry?: () => Promise<void>) => {
      if (succeeded) {
        // Gỡ optimistic ngay — tin thật đã được append vào cache trong mutation onSuccess
        // (MessageList còn reconcile thêm nếu socket/cache tới trước).
        setPendingMessages((prev) => prev.filter((m) => m.id !== id));
      } else {
        setPendingMessages((prev) =>
          prev.map((m) =>
            m.id === id ? { ...m, status: "failed", retry } : m,
          ),
        );
      }
    },
    [],
  );

  const handleToggleMute = () => {
    if (selectedConversation) {
      toggleMute(selectedConversation);
    }
  };

  // ---- Bố cục theo chiều rộng khung chứa (xem use-chat-layout.ts)
  const rootRef = useRef<HTMLDivElement>(null);
  const layout = useChatLayout(rootRef);
  const isNarrow = layout === "narrow";
  const isWide = layout === "wide";

  useEffect(() => {
    layoutRef.current = layout;
  }, [layout]);


  // ---- Thông tin khách hàng: cột ghim (màn rộng, nhớ lựa chọn) hoặc ngăn kéo (màn hẹp)
  const canShowCustomerPanel = useCanShowCustomerPanel(selectedConversation);
  const [isCustomerDockOpen, setIsCustomerDockOpen] = useState(true);
  const [isCustomerSheetOpen, setIsCustomerSheetOpen] = useState(false);

  useEffect(() => {
    try {
      if (window.localStorage.getItem(CUSTOMER_PANEL_STORAGE_KEY) === "0") {
        setIsCustomerDockOpen(false);
      }
    } catch {
      // Trình duyệt chặn lưu trữ: dùng mặc định (mở)
    }
  }, []);

  useEffect(() => {
    setIsCustomerSheetOpen(false);
  }, [selectedConversation]);

  const handleToggleCustomerPanel = () => {
    if (isWide) {
      const next = !isCustomerDockOpen;
      setIsCustomerDockOpen(next);
      try {
        window.localStorage.setItem(CUSTOMER_PANEL_STORAGE_KEY, next ? "1" : "0");
      } catch {
        // Không lưu được thì lần sau về mặc định
      }
      return;
    }
    setIsCustomerSheetOpen((open) => !open);
  };
  const isCustomerPanelOpen = isWide ? isCustomerDockOpen : isCustomerSheetOpen;

  // Điện thoại: hiện lần lượt danh sách hoặc hội thoại (như app nhắn tin) thay vì dồn cả hai lên một màn hình
  const narrowView: "list" | "chat" | null = isNarrow
    ? selectedConversation
      ? "chat"
      : "list"
    : null;
  const isFolderPanelOnly = isNarrow && !isNotificationSidebarCollapsed;

  const isSidebarContentCollapsed =
    !isNarrow && isNotificationSidebarCollapsed && isConversationListCollapsed;
  const isSidebarFullyExpanded =
    !isNarrow && !isNotificationSidebarCollapsed && !isConversationListCollapsed;
  // Độ rộng cột trái có chặn dưới/trên, không còn co giãn tùy ý theo phần trăm cửa sổ
  const sidebarWidthClass = isNarrow
    ? "w-full"
    : isSidebarFullyExpanded
      ? "w-[clamp(34rem,45%,46rem)]"
      : !isNotificationSidebarCollapsed && isConversationListCollapsed
        ? "w-[clamp(16rem,calc(18%+5rem),22rem)]"
        : isNotificationSidebarCollapsed && !isConversationListCollapsed
          ? "w-[clamp(22rem,calc(27%+4rem),31rem)]"
          : "w-36";
  const folderColumnClass = isNarrow
    ? "w-16"
    : isNotificationSidebarCollapsed
      ? "w-16"
      : isConversationListCollapsed
        ? "w-[calc(100%-5rem)]"
        : isSidebarFullyExpanded
          ? "w-[38%]"
          : "w-[35%]";
  const listColumnClass = isNarrow
    ? "flex-1"
    : isConversationListCollapsed
      ? "w-20"
      : isNotificationSidebarCollapsed
        ? "w-[calc(100%-4rem)]"
        : "flex-1";

  const sidebarFilterToolbarProps: ChatSidebarFilterToolbarProps = {
    appliedFilterCount: appliedChatFilterCount,
    customFilterDialogMode,
    canSaveCustomFilter,
    canDeleteCustomFilter,
    onOpenFilterRail: openChatFilterRail,
    onClearFilters: handleClearChatFilters,
    onOpenSaveDialog: () => setIsCustomFilterDialogOpen(true),
    onOpenDeleteDialog: () => setIsCustomFilterDeleteDialogOpen(true),
  };

  const handleExpandSidebar = useCallback(() => {
    setIsNotificationSidebarCollapsed(false);
    setIsConversationListCollapsed(false);
  }, []);

  // Điện thoại: chọn xong một thư mục thì quay lại danh sách hội thoại ngay
  const folderSidebarProps = useMemo(() => {
    const closeFolderPanelOnNarrow = () => {
      if (layoutRef.current === "narrow") setIsNotificationSidebarCollapsed(true);
    };
    return {
      tenantId,
      sidebarConversationAssignee,
      sidebarInboxId,
      sidebarTeamId,
      sidebarLabel,
      sidebarCustomFilterId,
      isSwitchingMenu: isConversationListFetching && !isConversationListLoading,
      onSidebarConversationAssigneeChange: (
        value: ConversationSidebarAssigneeFilter,
      ) => {
        handleSidebarConversationAssigneeChange(value);
        closeFolderPanelOnNarrow();
      },
      onSidebarInboxChange: (value: Parameters<typeof handleSidebarInboxChange>[0]) => {
        handleSidebarInboxChange(value);
        closeFolderPanelOnNarrow();
      },
      onSidebarTeamChange: (value: Parameters<typeof handleSidebarTeamChange>[0]) => {
        handleSidebarTeamChange(value);
        closeFolderPanelOnNarrow();
      },
      onSidebarLabelChange: (value: ConversationSidebarLabelFilter) => {
        handleSidebarLabelChange(value);
        closeFolderPanelOnNarrow();
      },
      onSidebarCustomFilterSelect: (filter: AccountCustomFilter) => {
        handleSidebarCustomFilterSelect(filter);
        closeFolderPanelOnNarrow();
      },
    };
  }, [
    handleSidebarConversationAssigneeChange,
    handleSidebarCustomFilterSelect,
    handleSidebarInboxChange,
    handleSidebarLabelChange,
    handleSidebarTeamChange,
    isConversationListFetching,
    isConversationListLoading,
    sidebarConversationAssignee,
    sidebarCustomFilterId,
    sidebarInboxId,
    sidebarLabel,
    sidebarTeamId,
    tenantId,
  ]);

  const conversationListElement = (isCollapsed: boolean) => (
    <ChatConversationList
      tenantId={tenantId}
      conversations={displayConversations}
      users={users}
      selectedConversation={selectedConversation}
      isCollapsed={isCollapsed}
      isLoading={isConversationListLoading}
      hideTabs={shouldHideConversationTabs}
      teamId={sidebarTeamId}
      listScrollResetKey={conversationListNavigationKey}
      isLoadingMore={isFilterFetchingNextPage}
      hasMore={Boolean(hasNextFilterPage)}
      conversationsMeta={chatwootConversationsMeta}
      assigneeType={conversationAssigneeType}
      onAssigneeTypeChange={setConversationAssigneeType}
      onLoadMore={handleLoadMoreConversations}
      onSelectConversation={handleSelectConversationFromList}
      onConversationDeleted={handleConversationDeleted}
    />
  );

  return (
    <TooltipProvider delayDuration={450} skipDelayDuration={200}>
      <AppSidebarAutoCollapse />
      <div
        ref={rootRef}
        data-layout={layout}
        className={cn(
          "relative isolate flex h-full min-h-0 flex-1 w-full overflow-hidden shadow-sm",
          !isNarrow && "pl-1",
        )}
      >
        <div
          className={cn(
            "@container/left flex h-full min-h-0 shrink-0 flex-col border-r transition-[width] duration-300 ease-in-out",
            sidebarWidthClass,
            // Giữ nguyên (nhưng ẩn) để danh sách còn nguyên vị trí cuộn khi quay lại từ hội thoại
            narrowView === "chat" &&
              "pointer-events-none invisible absolute inset-0 z-0",
          )}
          aria-hidden={narrowView === "chat" ? true : undefined}
        >
          <div className={CHAT_SPLIT_HEADER_CLASS}>
            {isSidebarContentCollapsed ? (
              <ChatSidebarCollapsedHeader
                onExpand={handleExpandSidebar}
                filterToolbar={sidebarFilterToolbarProps}
              />
            ) : (
              <div className="flex h-full w-full items-center justify-between gap-2 overflow-hidden px-3 @[26rem]/left:px-4">
                <h2 className="flex min-w-0 flex-1 items-center gap-2 text-lg font-semibold leading-none">
                  <MessagesSquare className="size-4 shrink-0" />
                  <span className="hidden min-w-0 truncate py-1 whitespace-nowrap @[23rem]/left:inline">
                    {i18n("Trò chuyện")}
                  </span>
                  {conversationListStatus.length > 0 && (
                    <ConversationListStatusBadge
                      status={conversationListStatus}
                    />
                  )}
                  {isChatFilterActive && (
                    <ConversationListCountBadge
                      count={filteredConversationCount}
                    />
                  )}
                </h2>

                <div className="flex shrink-0 items-center gap-1">
                  <ChatSidebarFilterToolbar {...sidebarFilterToolbarProps} />

                  {isNarrow ? (
                    <Button
                      variant={
                        !isNotificationSidebarCollapsed ? "secondary" : "ghost"
                      }
                      size="icon"
                      onClick={() =>
                        setIsNotificationSidebarCollapsed((prev) => !prev)
                      }
                      className="size-9 shrink-0 cursor-pointer"
                      title={i18n("Thư mục")}
                      aria-label={
                        isNotificationSidebarCollapsed
                          ? i18n("Mở thư mục hội thoại")
                          : i18n("Đóng thư mục hội thoại")
                      }
                      aria-pressed={!isNotificationSidebarCollapsed}
                    >
                      <PanelLeft className="size-4" />
                    </Button>
                  ) : isSidebarFullyExpanded ? (
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => {
                            setIsNotificationSidebarCollapsed(true);
                            setIsConversationListCollapsed(true);
                          }}
                          className="cursor-pointer shrink-0"
                          aria-label={i18n("Thu gọn danh sách trò chuyện")}
                        >
                          <ArrowLeftCircleIcon className="size-5" />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>
                        {i18n("Thu gọn danh sách trò chuyện")}
                      </TooltipContent>
                    </Tooltip>
                  ) : (
                    <div className="flex items-center rounded-md border p-1">
                      <Button
                        variant={
                          !isNotificationSidebarCollapsed
                            ? "secondary"
                            : "ghost"
                        }
                        size="sm"
                        onClick={() =>
                          setIsNotificationSidebarCollapsed((prev) => !prev)
                        }
                        className="size-7 p-0"
                        title={i18n("Thư mục")}
                        aria-label={
                          isNotificationSidebarCollapsed
                            ? i18n("Mở cột thư mục")
                            : i18n("Đóng cột thư mục")
                        }
                      >
                        <PanelLeft className="size-4" />
                      </Button>
                      <Button
                        variant={
                          !isConversationListCollapsed ? "secondary" : "ghost"
                        }
                        size="sm"
                        onClick={() =>
                          setIsConversationListCollapsed((prev) => !prev)
                        }
                        className="size-7 p-0"
                        title={i18n("Danh sách")}
                        aria-label={
                          isConversationListCollapsed
                            ? i18n("Mở danh sách trò chuyện")
                            : i18n("Đóng danh sách trò chuyện")
                        }
                      >
                        <List className="size-4" />
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {isSidebarContentCollapsed ? (
            <div className="flex min-h-0 flex-1 overflow-hidden">
              <div className="w-16 shrink-0 border-r">
                <MemoChatNotificationSidebar {...folderSidebarProps} isCollapsed />
              </div>
              <div className="min-h-0 min-w-0 w-20 flex-1">
                {conversationListElement(true)}
              </div>
            </div>
          ) : isFolderPanelOnly ? (
            <div className="min-h-0 flex-1 overflow-hidden">
              <MemoChatNotificationSidebar
                {...folderSidebarProps}
                isCollapsed={false}
              />
            </div>
          ) : (
            <div className="flex min-h-0 flex-1 overflow-hidden">
              <div
                className={cn(
                  "shrink-0 transition-[width] duration-300 ease-in-out",
                  folderColumnClass,
                )}
              >
                <MemoChatNotificationSidebar
                  {...folderSidebarProps}
                  isCollapsed={isNotificationSidebarCollapsed}
                />
              </div>
              <div
                className={cn(
                  "min-w-0 transition-[width] duration-300 ease-in-out",
                  listColumnClass,
                )}
              >
                {conversationListElement(isConversationListCollapsed && !isNarrow)}
              </div>
            </div>
          )}
        </div>

        <div
          className={cn(
            "flex min-h-0 min-w-0 flex-1 basis-0 flex-col overflow-hidden",
            narrowView === "list" && "hidden",
          )}
        >
          <div
            className={cn(
              CHAT_SPLIT_HEADER_CLASS,
              isNarrow ? "gap-1 px-2" : "gap-2 px-4",
            )}
          >
            {isNarrow && (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={handleBackToList}
                className="size-10 shrink-0 cursor-pointer"
                aria-label={i18n("Quay lại danh sách trò chuyện")}
              >
                <ArrowLeft className="size-5" />
              </Button>
            )}

            <div className="@container/chat-header min-w-0 flex-1">
              <ChatHeader
                conversation={currentConversation || null}
                users={users}
                onToggleMute={handleToggleMute}
                onToggleCustomerPanel={
                  canShowCustomerPanel ? handleToggleCustomerPanel : undefined
                }
                isCustomerPanelOpen={isCustomerPanelOpen}
              />
            </div>
          </div>

          <div className="flex-1 flex flex-col min-h-0">
            {selectedConversation && queueGate ? (
              <ClaimGate
                conversation={currentConversation}
                item={queueGate}
                onLost={handleBackToList}
              />
            ) : selectedConversation ? (
              <>
                <MessageList
                  messages={currentMessages}
                  users={users}
                  tenantId={tenantId}
                  conversationId={selectedConversation}
                  focusMessageId={query.message_id ?? null}
                  onReplyToMessage={setReplyDraft}
                  pendingMessages={pendingMessages}
                />

                <MessageInput
                  key={`${tenantId}:${selectedConversation}`}
                  tenantId={tenantId}
                  conversationId={selectedConversation}
                  onSendMessage={handleSendMessage}
                  contactName={currentConversation?.name}
                  isZaloGroup={Boolean(currentConversation?.meta?.sender?.identifier?.startsWith("zpg:"))}
                  placeholder={
                    isNarrow
                      ? i18n("Nhập tin nhắn...")
                      : i18n("Nhắn tin cho {v0}...", { v0: asText(currentConversation?.name || "") })
                  }
                  replyDraft={replyDraft}
                  onClearReply={() => setReplyDraft(null)}
                  onBeforeSend={handleBeforeSend}
                  onSendResult={handleSendResult}
                />
              </>
            ) : (
              <div className="flex-1 p-4">
                <EmptyData
                  icon={MessagesSquare}
                  title={i18n("Chưa chọn cuộc trò chuyện")}
                  description={i18n("Vui lòng chọn một cuộc trò chuyện ở danh sách bên trái để bắt đầu.")}
                  showButton={false}
                  className="h-full"
                />
              </div>
            )}
          </div>
        </div>

        <ChatCustomerPanel
          conversationId={selectedConversation}
          tenantId={tenantId || undefined}
          variant={isWide ? "docked" : "sheet"}
          open={isCustomerPanelOpen}
          onOpenChange={setIsCustomerSheetOpen}
        />

        <NavigationRailFilter
          displayMode="overlay"
          hideDock
          open={isChatFilterRailOpen}
          onOpenChange={setIsChatFilterRailOpen}
          orientation="vertical"
          overlayPanelWidth={420}
          overlaySurfaceClassName={CHAT_FILTER_RAIL_OVERLAY_SURFACE}
          overlayContent={
            <ChatConversationFilterForm
              tenantId={tenantId}
              value={chatFilterDraft}
              onChange={setChatFilterDraft}
            />
          }
          overlayFooter={
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                className="h-9 flex-1"
                onClick={handleClearChatFilters}
                disabled={
                  !hasActiveChatConversationFilter(chatFilterDraft) &&
                  !isChatFilterActive
                }
              >
                {i18n("Xóa bộ lọc")}{" "}
              </Button>
              <Button
                type="button"
                className="h-9 flex-1"
                onClick={handleApplyChatFilters}
                disabled={
                  !hasActiveChatConversationFilter(chatFilterDraft) ||
                  isApplyingChatFilter
                }
              >
                {isApplyingChatFilter ? i18n("Đang lọc...") : i18n("Áp dụng bộ lọc")}
              </Button>
            </div>
          }
        />

        <ChatFilterCustomDialog
          open={isCustomFilterDialogOpen}
          onOpenChange={setIsCustomFilterDialogOpen}
          tenantId={tenantId}
          mode={customFilterDialogMode}
          filterId={sidebarCustomFilterId ?? undefined}
          initialName={selectedSidebarCustomFilter?.name ?? ""}
          filterType={selectedSidebarCustomFilter?.filter_type}
          filterDraft={appliedChatFilter}
        />

        <ConfirmDialog
          open={isCustomFilterDeleteDialogOpen}
          onOpenChange={setIsCustomFilterDeleteDialogOpen}
          title={i18n("Xóa bộ lọc")}
          description={
            <>
              {i18n("Bạn có chắc muốn xóa bộ lọc")}{" "}
              <span className="font-medium text-foreground">
                {selectedSidebarCustomFilter?.name?.trim() || i18n("bộ lọc này")}
              </span>
              ?
            </>
          }
          confirmText={i18n("Xóa bộ lọc")}
          cancelText={i18n("Hủy")}
          loading={isDeletingCustomFilter}
          onConfirm={handleConfirmDeleteCustomFilter}
        />
      </div>
    </TooltipProvider>
  );
}
