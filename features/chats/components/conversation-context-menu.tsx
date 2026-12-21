"use client";



import { asText } from "@/lib/i18n/translate";
import { useLocale } from "@/contexts/locale-context";
import { useCallback } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  AlarmClockOff,
  Check,
  Clock3,
  Link2,
  SquareArrowOutUpRight,
  Tag,
  Trash2,
  UserPlus,
  Users, Undo2 } from "lucide-react";
import { toast } from "sonner";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuSub,
  ContextMenuSubContent,
  ContextMenuSubTrigger,
} from "@/components/ui/context-menu";
import {
  useAssignTenantConversation,
  useBulkAction,
  useDeleteTenantConversation,
  useToggleTenantConversationStatus,
} from "@/hooks/chatwoot/use-chatwoot";
import { cn } from "@/lib/utils";
import { isManagedInbox, useChatQueue, useReleaseChat } from "@/hooks/chat-queue/use-chat-queue";
import { applyConversationStatusToListCache } from "../utils/chatwoot-realtime-cache";
import type { ChatConversation } from "../utils/types";

export type ConversationLabelOption = {
  id: string;
  title: string;
  color: string;
};

export type ConversationAgentOption = {
  id: string;
  uuid: string;
  name: string;
  email?: string;
  thumbnail?: string;
};

export type ConversationTeamOption = {
  id: string;
  name: string;
  description?: string;
};

export const formatConversationLabel = (label: string) =>
  label
    .split(/[_-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");

export function resolveAgentUuid(agent: ConversationAgentOption): string {
  return agent.uuid.trim() || agent.id.trim();
}

export function findAgentByAssignee(
  agents: ConversationAgentOption[],
  assigneeId?: string,
  assigneeEmail?: string,
): ConversationAgentOption | undefined {
  const normalizedId = assigneeId?.trim();
  const normalizedEmail = assigneeEmail?.trim().toLowerCase();

  return agents.find((agent) => {
    if (
      normalizedId &&
      (agent.id === normalizedId || agent.uuid === normalizedId)
    ) {
      return true;
    }

    if (normalizedEmail && agent.email?.toLowerCase() === normalizedEmail) {
      return true;
    }

    return false;
  });
}

const unixSecondsAtHour = (date: Date, hour: number) => {
  const next = new Date(date);
  next.setHours(hour, 0, 0, 0);
  return Math.floor(next.getTime() / 1000);
};

const getSnoozeUntilTomorrow = () => {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  return unixSecondsAtHour(tomorrow, 9);
};

const getSnoozeUntilNextWeek = () => {
  const nextWeek = new Date();
  const day = nextWeek.getDay();
  const daysUntilMonday = (8 - day) % 7 || 7;
  nextWeek.setDate(nextWeek.getDate() + daysUntilMonday);
  return unixSecondsAtHour(nextWeek, 9);
};

const CONTEXT_MENU_CONTENT_CLASSNAME =
  "min-w-[180px] rounded-lg border bg-background/95 backdrop-blur-sm p-1 shadow-md";
const CONTEXT_MENU_ITEM_CLASSNAME =
  "min-h-7 rounded-md px-2 py-1 text-xs leading-none cursor-pointer transition-colors [&_svg]:size-3.5";
const CONTEXT_MENU_SUB_TRIGGER_CLASSNAME =
  "min-h-7 rounded-md px-2 py-1 text-xs leading-none cursor-pointer transition-colors [&_svg]:size-3.5";

interface ConversationContextMenuContentProps {
  tenantId: string;
  /** Hội thoại đang được bấm chuột phải / nhấn giữ. `null` thì không vẽ gì. */
  conversation: ChatConversation | null;
  labelOptions: ConversationLabelOption[];
  agents: ConversationAgentOption[];
  teams: ConversationTeamOption[];
  isLoadingAgents: boolean;
  isLoadingTeams: boolean;
  /** UUID nhân viên đang đăng nhập — dùng khi gán nhóm mà hội thoại chưa có người phụ trách. */
  currentAgentUuid: string;
  onDeleted?: (conversationId: string) => void;
}

/**
 * Menu chuột phải dùng chung cho cả danh sách hội thoại (một bản duy nhất, không phải một bản cho mỗi dòng).
 * Các thao tác (đổi trạng thái, gán nhãn, gán người/nhóm, xóa) nằm gọn ở đây để trạng thái "đang gửi"
 * của chúng không làm vẽ lại cả danh sách.
 */
export function ConversationContextMenuContent({
  tenantId,
  conversation,
  labelOptions,
  agents,
  teams,
  isLoadingAgents,
  isLoadingTeams,
  currentAgentUuid,
  onDeleted,
}: ConversationContextMenuContentProps) {
  const { tx: i18n } = useLocale();
  const queryClient = useQueryClient();
  const { mutate: deleteConversation, isPending: isDeletingConversation } =
    useDeleteTenantConversation();
  const {
    mutate: assignTenantConversation,
    isPending: isAssigningTenantConversation,
  } = useAssignTenantConversation();
  const { mutate: bulkAction, isPending: isBulkActionPending } =
    useBulkAction();
  const {
    mutate: toggleConversationStatus,
    isPending: isTogglingConversationStatus,
  } = useToggleTenantConversationStatus();
  const { data: chatQueue } = useChatQueue();
  const { mutate: releaseChat, isPending: isReleasingChat } = useReleaseChat();

  const buildConversationUrl = useCallback((conversationId: string) => {
    if (typeof window === "undefined") return "";

    const url = new URL(window.location.href);
    url.searchParams.set("conversation_id", conversationId);
    url.searchParams.delete("conversationId");
    return url.toString();
  }, []);

  const handleOpenConversationInNewTab = useCallback(
    (target: ChatConversation) => {
      const url = buildConversationUrl(target.id);
      if (!url) return;

      window.open(url, "_blank", "noopener,noreferrer");
      toast.success(i18n("Đã mở cuộc trò chuyện trong tab mới"), {
        description: i18n("Cuộc trò chuyện với {name} đã được mở ở tab mới.", { name: asText(target.name) }),
      });
    },
    [buildConversationUrl, i18n],
  );

  const handleCopyConversationLink = useCallback(
    async (target: ChatConversation) => {
      const url = buildConversationUrl(target.id);
      if (!url) return;

      try {
        await navigator.clipboard.writeText(url);
        toast.success(i18n("Đã sao chép liên kết hội thoại"), {
          description: i18n("Liên kết của cuộc trò chuyện với {name} đã được sao chép.", { name: asText(target.name) }),
        });
      } catch {
        toast.error(i18n("Không thể sao chép liên kết"), {
          description: i18n("Trình duyệt đã chặn quyền truy cập clipboard."),
        });
      }
    },
    [buildConversationUrl, i18n],
  );

  const handleDeleteConversation = useCallback(
    (target: ChatConversation) => {
      if (!tenantId.trim() || isDeletingConversation) return;

      deleteConversation(
        { tenantId, conversationId: target.id },
        {
          onSuccess: (res) => {
            const statusCode = res?.status_code ?? 200;
            if (statusCode !== 200 && statusCode !== 204) return;
            onDeleted?.(target.id);
          },
        },
      );
    },
    [deleteConversation, isDeletingConversation, onDeleted, tenantId],
  );

  const handleToggleConversationLabel = useCallback(
    (target: ChatConversation, label: ConversationLabelOption) => {
      if (!tenantId.trim()) return;

      const hasLabel = target.labels.includes(label.title);

      bulkAction({
        tenantId,
        data: {
          type: "Conversation",
          ids: [target.id],
          labels: hasLabel ? { remove: [label.title] } : { add: [label.title] },
        },
      });
    },
    [bulkAction, tenantId],
  );

  const handleAssignConversation = useCallback(
    (target: ChatConversation, agent: ConversationAgentOption) => {
      if (!tenantId.trim() || isBulkActionPending) return;

      const conversationId = Number(target.id.trim());
      const assigneeId = agent.uuid.trim() || agent.id.trim();
      if (!Number.isFinite(conversationId) || !assigneeId) {
        toast.error(i18n("Không thể gán nhân viên cho cuộc trò chuyện này"));
        return;
      }

      bulkAction({
        tenantId,
        data: {
          type: "Conversation",
          ids: [conversationId],
          fields: {
            assignee_id: assigneeId,
          },
        },
      });
    },
    [bulkAction, isBulkActionPending, tenantId, i18n],
  );

  const handleAssignTeam = useCallback(
    (target: ChatConversation, team: ConversationTeamOption) => {
      if (!tenantId.trim() || isAssigningTenantConversation) return;

      const conversationId = target.id.trim();
      const teamId = team.id.trim();
      if (!conversationId || !teamId) {
        toast.error(i18n("Không thể gán nhóm xử lý cho cuộc trò chuyện này"));
        return;
      }

      const matchedAssignee = findAgentByAssignee(
        agents,
        target.meta?.assignee?.id,
        target.meta?.assignee?.email,
      );
      const assigneeAgentUuid = matchedAssignee
        ? resolveAgentUuid(matchedAssignee)
        : currentAgentUuid;

      assignTenantConversation({
        tenantId,
        conversationId,
        data: {
          assignee_agent_uuid: assigneeAgentUuid,
          team_id: teamId,
        },
      });
    },
    [
      agents,
      assignTenantConversation,
      currentAgentUuid,
      isAssigningTenantConversation,
      tenantId,
      i18n,
    ],
  );

  const handleChangeConversationStatus = useCallback(
    (
      target: ChatConversation,
      status: "pending" | "resolved" | "snoozed",
      snoozedUntil: number | null = null,
    ) => {
      if (!tenantId.trim() || isTogglingConversationStatus) return;
      if (target.status === status) return;

      const conversationId = target.id.trim();
      if (!conversationId) {
        toast.error(i18n("Không thể cập nhật trạng thái cuộc trò chuyện này"));
        return;
      }

      toggleConversationStatus(
        {
          tenantId,
          conversationId,
          data: {
            status,
            snoozed_until: status === "snoozed" ? snoozedUntil : null,
          },
        },
        {
          onSuccess: () => {
            applyConversationStatusToListCache(
              queryClient,
              tenantId,
              target.id,
              status,
            );
          },
        },
      );
    },
    [isTogglingConversationStatus, queryClient, tenantId, toggleConversationStatus, i18n],
  );

  // Chat của chính mình ở inbox chế độ nhận chat thì trả về hàng chờ được (quản trị viên dùng menu gán)
  const canRelease =
    !!conversation &&
    conversation.status !== "resolved" &&
    isManagedInbox(chatQueue, conversation.inboxId) &&
    currentAgentUuid.length > 0 &&
    String(conversation.meta?.assignee?.id ?? "").trim() === currentAgentUuid;

  if (!conversation) return null;

  return (
    <ContextMenuContent className={CONTEXT_MENU_CONTENT_CLASSNAME}>
      <ContextMenuItem
        disabled={
          isTogglingConversationStatus || conversation.status === "resolved"
        }
        className={CONTEXT_MENU_ITEM_CLASSNAME}
        onSelect={() =>
          handleChangeConversationStatus(conversation, "resolved")
        }
      >
        <Check />
        {i18n("Đã xử lý")}
      </ContextMenuItem>
      <ContextMenuItem
        disabled={
          isTogglingConversationStatus || conversation.status === "pending"
        }
        className={CONTEXT_MENU_ITEM_CLASSNAME}
        onSelect={() => handleChangeConversationStatus(conversation, "pending")}
      >
        <Clock3 />
        {i18n("Chờ xử lý")}
      </ContextMenuItem>
      <ContextMenuSub>
        <ContextMenuSubTrigger className={CONTEXT_MENU_SUB_TRIGGER_CLASSNAME}>
          <AlarmClockOff />
          {i18n("Tạm ẩn")}
        </ContextMenuSubTrigger>
        <ContextMenuSubContent className="w-52 rounded-lg p-1">
          <ContextMenuItem
            disabled={
              isTogglingConversationStatus || conversation.status === "snoozed"
            }
            className={CONTEXT_MENU_ITEM_CLASSNAME}
            onSelect={() =>
              handleChangeConversationStatus(conversation, "snoozed", null)
            }
          >
            {i18n("Đến khi có tin nhắn mới")}
          </ContextMenuItem>
          <ContextMenuItem
            disabled={
              isTogglingConversationStatus || conversation.status === "snoozed"
            }
            className={CONTEXT_MENU_ITEM_CLASSNAME}
            onSelect={() =>
              handleChangeConversationStatus(
                conversation,
                "snoozed",
                getSnoozeUntilTomorrow(),
              )
            }
          >
            {i18n("Đến ngày mai")}
          </ContextMenuItem>
          <ContextMenuItem
            disabled={
              isTogglingConversationStatus || conversation.status === "snoozed"
            }
            className={CONTEXT_MENU_ITEM_CLASSNAME}
            onSelect={() =>
              handleChangeConversationStatus(
                conversation,
                "snoozed",
                getSnoozeUntilNextWeek(),
              )
            }
          >
            {i18n("Đến tuần sau")}
          </ContextMenuItem>
        </ContextMenuSubContent>
      </ContextMenuSub>
      <ContextMenuSeparator className="my-1" />
      <ContextMenuSub>
        <ContextMenuSubTrigger className={CONTEXT_MENU_SUB_TRIGGER_CLASSNAME}>
          <Tag />
          {i18n("Gán nhãn")}
        </ContextMenuSubTrigger>
        <ContextMenuSubContent className="w-40 rounded-lg p-1">
          {labelOptions.length > 0 ? (
            labelOptions.map((label) => {
              const hasLabel = conversation.labels.includes(label.title);

              return (
                <ContextMenuItem
                  key={label.id}
                  disabled={isBulkActionPending}
                  className={CONTEXT_MENU_ITEM_CLASSNAME}
                  onSelect={() =>
                    handleToggleConversationLabel(conversation, label)
                  }
                >
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: label.color }}
                    aria-hidden="true"
                  />
                  <span className="flex-1 truncate">
                    {formatConversationLabel(label.title)}
                  </span>
                  {hasLabel && <Check className="size-3.5 text-primary" />}
                </ContextMenuItem>
              );
            })
          ) : (
            <ContextMenuItem disabled className={CONTEXT_MENU_ITEM_CLASSNAME}>
              {i18n("Chưa có nhãn")}
            </ContextMenuItem>
          )}
        </ContextMenuSubContent>
      </ContextMenuSub>
      {canRelease && (
        <ContextMenuItem
          disabled={isReleasingChat}
          className={CONTEXT_MENU_ITEM_CLASSNAME}
          onSelect={() => releaseChat(Number(conversation.id))}
        >
          <Undo2 />
          {i18n("Trả chat về hàng chờ")}
        </ContextMenuItem>
      )}
      <ContextMenuSub>
        <ContextMenuSubTrigger className={CONTEXT_MENU_SUB_TRIGGER_CLASSNAME}>
          <UserPlus />
          {i18n("Gán nhân viên xử lý")}
        </ContextMenuSubTrigger>
        <ContextMenuSubContent className="max-h-64 w-52 overflow-y-auto rounded-lg p-1">
          {isLoadingAgents ? (
            <ContextMenuItem disabled className={CONTEXT_MENU_ITEM_CLASSNAME}>
              {i18n("Đang tải nhân viên...")}
            </ContextMenuItem>
          ) : agents.length > 0 ? (
            agents.map((agent) => {
              const currentAssigneeId = String(
                conversation.meta?.assignee?.id ?? "",
              ).trim();
              const currentAssigneeEmail = String(
                conversation.meta?.assignee?.email ?? "",
              )
                .trim()
                .toLowerCase();
              const agentEmail = agent.email?.trim().toLowerCase() ?? "";
              const isCurrent =
                (currentAssigneeId.length > 0 &&
                  (currentAssigneeId === agent.id ||
                    currentAssigneeId === agent.uuid)) ||
                (currentAssigneeEmail.length > 0 &&
                  agentEmail.length > 0 &&
                  currentAssigneeEmail === agentEmail);

              return (
                <ContextMenuItem
                  key={agent.uuid || agent.id}
                  disabled={isBulkActionPending}
                  className={cn(CONTEXT_MENU_ITEM_CLASSNAME)}
                  onSelect={(event) => {
                    if (isCurrent || isBulkActionPending) {
                      event.preventDefault();
                      return;
                    }
                    handleAssignConversation(conversation, agent);
                  }}
                >
                  <Avatar className="size-5 shrink-0">
                    {agent.thumbnail ? (
                      <AvatarImage src={agent.thumbnail} alt={agent.name} />
                    ) : null}
                    <AvatarFallback className="text-[9px] font-medium">
                      {agent.name.charAt(0).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <span className="flex-1 truncate py-1">{agent.name}</span>
                  {isCurrent ? (
                    <Check className="size-3.5 text-primary" />
                  ) : null}
                </ContextMenuItem>
              );
            })
          ) : (
            <ContextMenuItem disabled className={CONTEXT_MENU_ITEM_CLASSNAME}>
              {i18n("Chưa có nhân viên")}
            </ContextMenuItem>
          )}
        </ContextMenuSubContent>
      </ContextMenuSub>
      <ContextMenuSub>
        <ContextMenuSubTrigger className={CONTEXT_MENU_SUB_TRIGGER_CLASSNAME}>
          <Users />
          {i18n("Gán nhóm xử lý")}
        </ContextMenuSubTrigger>
        <ContextMenuSubContent className="max-h-64 w-52 overflow-y-auto rounded-lg p-1">
          {isLoadingTeams ? (
            <ContextMenuItem disabled className={CONTEXT_MENU_ITEM_CLASSNAME}>
              {i18n("Đang tải nhóm...")}
            </ContextMenuItem>
          ) : teams.length > 0 ? (
            teams.map((team) => (
              <ContextMenuItem
                key={team.id}
                disabled={isAssigningTenantConversation}
                className={CONTEXT_MENU_ITEM_CLASSNAME}
                onSelect={() => handleAssignTeam(conversation, team)}
              >
                <Users className="size-3.5 shrink-0 text-muted-foreground" />
                <span className="flex-1 truncate py-1">{team.name}</span>
              </ContextMenuItem>
            ))
          ) : (
            <ContextMenuItem disabled className={CONTEXT_MENU_ITEM_CLASSNAME}>
              {i18n("Chưa có nhóm")}
            </ContextMenuItem>
          )}
        </ContextMenuSubContent>
      </ContextMenuSub>
      <ContextMenuSeparator className="my-1" />
      <ContextMenuItem
        className={CONTEXT_MENU_ITEM_CLASSNAME}
        onSelect={() => handleOpenConversationInNewTab(conversation)}
      >
        <SquareArrowOutUpRight />
        {i18n("Mở tab mới")}
      </ContextMenuItem>
      <ContextMenuItem
        className={CONTEXT_MENU_ITEM_CLASSNAME}
        onSelect={() => void handleCopyConversationLink(conversation)}
      >
        <Link2 />
        {i18n("Sao chép liên kết")}
      </ContextMenuItem>
      <ContextMenuSeparator className="my-1" />
      <ContextMenuItem
        variant="destructive"
        className={CONTEXT_MENU_ITEM_CLASSNAME}
        disabled={isDeletingConversation || !tenantId.trim()}
        onSelect={() => handleDeleteConversation(conversation)}
      >
        <Trash2 />
        {isDeletingConversation ? i18n("Đang xóa...") : i18n("Xóa cuộc trò chuyện")}
      </ContextMenuItem>
    </ContextMenuContent>
  );
}
