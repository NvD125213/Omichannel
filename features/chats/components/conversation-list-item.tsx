"use client";



import { asText } from "@/lib/i18n/translate";
import { useLocale } from "@/contexts/locale-context";
import { memo, useCallback, useSyncExternalStore } from "react";
import type { KeyboardEvent } from "react";
import {
  Cast,
  Dot,
  Hash,
  MessageSquareReply,
  Pin,
  User,
  Users,
  VolumeX,
} from "lucide-react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { QueueStrip } from "../queue/queue-strip";
import { Checkbox } from "@/components/ui/checkbox";
import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from "@/components/ui/hover-card";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { formatConversationTimeParts } from "@/helpers/format-message-time";
import { cn } from "@/lib/utils";
import {
  CONVERSATION_STATUS_BADGE_STYLES,
  conversationStatusLabel,
} from "../utils/conversation-filter";
import type { ChatConversation } from "../utils/types";
import { formatConversationLabel } from "./conversation-context-menu";

export function ConversationStatusChip({
  status,
  compact = false,
  collapseWhenNarrow = false,
}: {
  status?: string;
  compact?: boolean;
  /** Danh sách hẹp (container `list` < 24rem): chỉ còn chấm màu, nhường chỗ cho tên khách. */
  collapseWhenNarrow?: boolean;
}) {
  const value = status || "open";
  const style =
    CONVERSATION_STATUS_BADGE_STYLES[value] ??
    CONVERSATION_STATUS_BADGE_STYLES.open;

  if (collapseWhenNarrow) {
    return (
      <>
        <span
          role="img"
          aria-label={conversationStatusLabel(value)}
          title={conversationStatusLabel(value)}
          className={cn(
            "size-2 shrink-0 rounded-full @[24rem]/list:hidden",
            style.dot,
          )}
        />
        <span
          className={cn(
            "hidden shrink-0 items-center gap-1 rounded-full border px-1.5 py-0.5 text-[10px] font-medium leading-none @[24rem]/list:inline-flex",
            style.bg,
            style.text,
            style.border,
          )}
        >
          <span className={cn("size-1.5 rounded-full", style.dot)} aria-hidden />
          {conversationStatusLabel(value)}
        </span>
      </>
    );
  }

  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1 rounded-full border font-medium leading-none",
        compact ? "px-1.5 py-0.5 text-[10px]" : "px-2 py-0.5 text-[10px]",
        style.bg,
        style.text,
        style.border,
      )}
    >
      <span className={cn("size-1.5 rounded-full", style.dot)} aria-hidden />
      {conversationStatusLabel(value)}
    </span>
  );
}

/**
 * Cờ dùng chung "menu chuột phải đang mở". Khi đang mở menu thì thẻ xem trước tin nhắn cuối không được hiện,
 * nếu không nó sẽ nổi lên chồng lên menu và nuốt phím Esc đầu tiên.
 */
let conversationMenuOpen = false;
const conversationMenuListeners = new Set<() => void>();

export function setConversationMenuOpen(open: boolean) {
  if (conversationMenuOpen === open) return;
  conversationMenuOpen = open;
  conversationMenuListeners.forEach((listener) => listener());
}

const subscribeConversationMenuOpen = (listener: () => void) => {
  conversationMenuListeners.add(listener);
  return () => {
    conversationMenuListeners.delete(listener);
  };
};
const getConversationMenuOpen = () => conversationMenuOpen;
const getServerConversationMenuOpen = () => false;

function ConversationHoverPreview({
  conversation,
}: {
  conversation: ChatConversation;
}) {
  const { tx: i18n } = useLocale();
  const isMenuOpen = useSyncExternalStore(
    subscribeConversationMenuOpen,
    getConversationMenuOpen,
    getServerConversationMenuOpen,
  );
  if (isMenuOpen) return null;

  return (
    <HoverCardContent side="right" align="start" className="w-80 space-y-2">
      <p className="flex items-center justify-between gap-3 text-sm font-semibold">
        <span className="min-w-0 truncate">{conversation.name}</span>
        <ConversationStatusChip status={conversation.status} />
      </p>
      <p className="text-muted-foreground text-xs">{i18n("Tin nhắn cuối")}</p>
      <p className="max-h-48 overflow-y-auto text-sm break-words whitespace-pre-wrap">
        {conversation.lastMessage.content || i18n("Chưa có tin nhắn")}
      </p>
    </HoverCardContent>
  );
}

/** Hai chữ cái đầu của tên, dùng làm ảnh đại diện thay thế. */
const getInitials = (name: string) =>
  name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2);

type RegisterRef = (conversationId: string, node: HTMLElement | null) => void;

interface ConversationListItemProps {
  conversation: ChatConversation;
  isSelected: boolean;
  selectionMode: boolean;
  isChecked: boolean;
  isOnline: boolean;
  /** Tên kênh (inbox) đã tính sẵn để dòng không phải tự tra cứu. */
  inboxName: string;
  labelColorMap: Map<string, string>;
  onSelect: (conversationId: string) => void;
  onToggleChecked: (conversationId: string) => void;
  registerRef: RegisterRef;
}

/**
 * Một dòng hội thoại. Có `memo`: chuyển hội thoại chỉ vẽ lại đúng hai dòng (dòng cũ và dòng mới),
 * không vẽ lại hàng trăm dòng còn lại. Dòng ngoài màn hình được trình duyệt bỏ qua bước bố cục
 * (`content-visibility: auto`).
 */
export const ConversationListItem = memo(function ConversationListItem({
  conversation,
  isSelected,
  selectionMode,
  isChecked,
  isOnline,
  inboxName,
  labelColorMap,
  onSelect,
  onToggleChecked,
  registerRef,
}: ConversationListItemProps) {
  const { tx: i18n } = useLocale();
  const conversationId = conversation.id;
  const conversationTime = formatConversationTimeParts(
    conversation.lastMessage.timestamp,
  );
  const assigneeName =
    conversation.meta?.assignee?.availableName?.trim() ||
    conversation.meta?.assignee?.name?.trim() ||
    "";
  const hasUnread = conversation.unreadCount > 0 && !isSelected;
  const visibleLabels = conversation.labels.slice(0, 3);
  const hiddenLabelCount = Math.max(
    0,
    conversation.labels.length - visibleLabels.length,
  );

  const setRef = useCallback(
    (node: HTMLDivElement | null) => registerRef(conversationId, node),
    [registerRef, conversationId],
  );

  const activate = useCallback(() => {
    if (selectionMode) onToggleChecked(conversationId);
    else onSelect(conversationId);
  }, [conversationId, onSelect, onToggleChecked, selectionMode]);

  const handleKeyDown = useCallback(
    (event: KeyboardEvent<HTMLDivElement>) => {
      if (event.target !== event.currentTarget) return;
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      activate();
    },
    [activate],
  );

  return (
    <HoverCard
      openDelay={500}
      closeDelay={80}
      open={selectionMode ? false : undefined}
    >
      <HoverCardTrigger asChild>
        <div
          ref={setRef}
          role="button"
          tabIndex={0}
          aria-current={isSelected ? "true" : undefined}
          data-conversation-id={conversationId}
          className={cn(
            "group relative flex min-w-0 cursor-pointer items-start gap-2.5 overflow-hidden rounded-xl px-2.5 py-2.5 outline-none transition-colors duration-200 sm:gap-3 sm:px-3 sm:py-3",
            "focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/40",
            "[contain-intrinsic-size:auto_92px] [content-visibility:auto]",
            isSelected
              ? "bg-primary/10 shadow-[inset_3px_0_0_0] shadow-primary"
              : "hover:bg-accent/60 active:bg-accent/70",
          )}
          onClick={activate}
          onKeyDown={handleKeyDown}
        >
          {selectionMode && (
            <Checkbox
              className="mt-3.5 shrink-0"
              checked={isChecked}
              aria-label={i18n("Chọn {name}", { name: asText(conversation.name) })}
            />
          )}
          <div className="relative mt-0.5 shrink-0">
            <Avatar
              className={cn(
                "size-11 transition-shadow sm:size-12",
                isSelected &&
                  "ring-2 ring-primary/50 ring-offset-2 ring-offset-background",
              )}
            >
              <AvatarImage src={conversation.avatar} alt={conversation.name} />
              <AvatarFallback className="bg-linear-to-br from-primary/25 to-primary/10 text-xs font-semibold text-primary">
                {conversation.type === "group" ? (
                  <Users className="size-5" />
                ) : (
                  getInitials(conversation.name)
                )}
              </AvatarFallback>
            </Avatar>

            {conversation.type === "direct" && isOnline && (
              <span className="absolute right-0 bottom-0 size-3 rounded-full border-2 border-background bg-emerald-500" />
            )}

            {conversation.type === "group" && (
              <span className="absolute right-0 bottom-0 flex size-3.5 items-center justify-center rounded-full border-2 border-background bg-sky-500">
                <Hash className="size-2 text-white" />
              </span>
            )}
          </div>

          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex min-w-0 items-center gap-1">
              <h3
                className={cn(
                  "min-w-0 flex-1 truncate text-sm leading-5 sm:text-[15px]",
                  hasUnread
                    ? "font-bold text-foreground"
                    : "font-medium text-foreground",
                )}
              >
                {conversation.name}
              </h3>
              <ConversationStatusChip
                status={conversation.status}
                compact
                collapseWhenNarrow
              />
              {conversation.isPinned && (
                <Pin className="size-3.5 shrink-0 text-foreground/55" />
              )}
              {conversation.isMuted && (
                <VolumeX className="size-3.5 shrink-0 text-foreground/55" />
              )}
              {hasUnread && (
                <span className="relative ml-0.5 inline-flex size-5 shrink-0 items-center justify-center">
                  {/* Chỉ nhấp nháy vài lần để gây chú ý, không chạy mãi (tốn máy khi có nhiều hội thoại chưa đọc) */}
                  <span
                    aria-hidden
                    className="absolute inline-flex size-full rounded-full bg-emerald-500/45 animate-ping motion-reduce:animate-none"
                    style={{ animationIterationCount: 3 }}
                  />
                  <Badge
                    variant="default"
                    className="relative z-10 h-5 min-w-5 justify-center rounded-full border-0 bg-emerald-500 px-1.5 text-[10px] font-bold text-white shadow-[0_0_0_3px_rgba(16,185,129,0.22)]"
                  >
                    {conversation.unreadCount > 99
                      ? "99+"
                      : conversation.unreadCount}
                  </Badge>
                </span>
              )}
            </div>

            <div className="flex min-w-0 items-center">
              <MessageSquareReply
                className={cn(
                  "mr-1 size-3.5 shrink-0",
                  hasUnread ? "text-foreground/70" : "text-foreground/45",
                )}
                aria-hidden
              />
              <p
                className={cn(
                  "min-w-0 truncate text-[11px] leading-4 sm:text-xs",
                  hasUnread ? "font-bold" : "font-normal text-foreground/65",
                )}
              >
                {conversation.lastMessage.content || i18n("Chưa có tin nhắn")}
              </p>
              <span
                className={cn(
                  hasUnread ? "text-foreground/50" : "text-foreground/35",
                )}
                aria-hidden
              >
                <Dot className="size-3.5 shrink-0" />
              </span>
              <span
                className={cn(
                  "shrink-0 text-xs leading-none tabular-nums",
                  hasUnread
                    ? "font-bold text-foreground/70"
                    : "font-medium text-foreground/40",
                )}
              >
                {conversationTime}
              </span>
            </div>

            <QueueStrip conversationId={conversationId} />

            {(visibleLabels.length > 0 || inboxName || assigneeName) && (
              <div className="flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-1 pt-0.5">
                {visibleLabels.map((label) => {
                  const labelColor = labelColorMap.get(label) ?? "#64748b";
                  return (
                    <span
                      key={label}
                      className="inline-flex max-w-full min-w-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold tracking-wide"
                      style={{
                        color: labelColor,
                        backgroundColor: `${labelColor}18`,
                        boxShadow: `inset 0 0 0 1px ${labelColor}33`,
                      }}
                    >
                      <span
                        className="size-1.5 shrink-0 rounded-full"
                        style={{ backgroundColor: labelColor }}
                        aria-hidden
                      />
                      <span className="truncate">
                        {formatConversationLabel(label)}
                      </span>
                    </span>
                  );
                })}

                {hiddenLabelCount > 0 && (
                  <span className="inline-flex items-center rounded-full bg-foreground/5 px-1.5 py-0.5 text-[10px] font-semibold text-foreground/60">
                    +{hiddenLabelCount}
                  </span>
                )}

                {/* Kênh + người phụ trách: tự rút gọn bằng "…" khi cột hẹp, không đè lên nhau */}
                <span className="ml-auto flex min-w-0 max-w-full items-center gap-2 text-[10px] font-medium text-foreground/55">
                  <span className="inline-flex min-w-0 shrink items-center gap-1">
                    <Cast className="size-3 shrink-0 opacity-80" />
                    <span className="truncate">{inboxName}</span>
                  </span>
                  {assigneeName ? (
                    <span className="inline-flex min-w-0 shrink items-center gap-1">
                      <User className="size-3 shrink-0 opacity-80" />
                      <span className="truncate">{assigneeName}</span>
                    </span>
                  ) : null}
                </span>
              </div>
            )}
          </div>
        </div>
      </HoverCardTrigger>
      <ConversationHoverPreview conversation={conversation} />
    </HoverCard>
  );
});

interface CollapsedConversationItemProps {
  conversation: ChatConversation;
  isSelected: boolean;
  onSelect: (conversationId: string) => void;
  registerRef: RegisterRef;
}

/** Dòng hội thoại ở chế độ thu gọn (chỉ có ảnh đại diện + chú thích khi rê chuột). */
export const CollapsedConversationItem = memo(function CollapsedConversationItem({
  conversation,
  isSelected,
  onSelect,
  registerRef,
}: CollapsedConversationItemProps) {
  const conversationId = conversation.id;

  const setRef = useCallback(
    (node: HTMLDivElement | null) => registerRef(conversationId, node),
    [registerRef, conversationId],
  );

  return (
    <div
      ref={setRef}
      className="mx-auto w-fit"
      data-conversation-id={conversationId}
    >
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            type="button"
            onClick={() => onSelect(conversationId)}
            className={cn(
              "flex size-11 items-center justify-center rounded-xl border transition-colors",
              isSelected
                ? "border-primary bg-primary/10"
                : "border-transparent hover:bg-accent",
            )}
            aria-label={conversation.name}
          >
            <Avatar className="h-10 w-10">
              <AvatarImage src={conversation.avatar} alt={conversation.name} />
              <AvatarFallback className="bg-linear-to-br from-primary/20 to-primary/10 text-xs">
                {conversation.type === "group" ? (
                  <Users className="size-4 text-primary" />
                ) : (
                  getInitials(conversation.name)
                )}
              </AvatarFallback>
            </Avatar>
          </button>
        </TooltipTrigger>
        <TooltipContent
          side="right"
          align="center"
          sideOffset={8}
          className="max-w-56 px-2 py-1 text-[11px]"
        >
          <span className="block truncate">{conversation.name}</span>
          <span className="mt-0.5 block text-[10px] text-muted-foreground">
            {conversationStatusLabel(conversation.status || "open")}
          </span>
        </TooltipContent>
      </Tooltip>
    </div>
  );
});
