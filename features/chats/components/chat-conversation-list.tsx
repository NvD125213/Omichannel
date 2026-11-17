"use client";



import { asText } from "@/lib/i18n/translate";
import { useLocale } from "@/contexts/locale-context";
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  ChevronLeft,
  ChevronRight,
  Inbox,
  CircleHelp,
  Search,
  X,
  ListChecks,
} from "lucide-react";

import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { PERMISSIONS } from "@/constants/permission";
import { useAuth } from "@/contexts/auth-context";
import { CHAT_CONVERSATION_STATUS_OPTIONS } from "@/features/chats/utils/conversation-filter";
import { BroadcastDialog } from "@/features/broadcasts/components/broadcast-dialog";
import { Button } from "@/components/ui/button";
import { ContextMenu, ContextMenuTrigger } from "@/components/ui/context-menu";
import { EmptyData } from "@/components/empty-data";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { toast } from "sonner";
import {
  useBulkAction,
  useListChatwootAgents,
  useListTenantInboxes,
  useListTenantLabels,
  useTenantConversationLastSeen,
  useListTenantTeams,
  useSearchTenantConversations,
} from "@/hooks/chatwoot/use-chatwoot";
import { useMe } from "@/hooks/user/use-me";

type ConversationTab = "all" | "me" | "unassigned";

export type ConversationAssigneeType = ConversationTab;

const TAB_CYCLE: ConversationTab[] = ["all", "me", "unassigned"];
const TAB_COLORS: Record<ConversationTab, string> = {
  all: "bg-green-500",
  me: "bg-red-500",
  unassigned: "bg-amber-500",
};
const TAB_LABELS: Record<ConversationTab, string> = {
  all: "Tất cả",
  me: "Của tôi",
  unassigned: "Chưa giao",
};
const ASSIGNEE_TABS_HELP =
  "Các tab lọc theo nhân sự được phân công xử lý cuộc trò chuyện: Tất cả (mọi người), Của tôi (bạn phụ trách), Chưa phân công (chưa gán cho ai xử lý).";

const LABEL_FALLBACK_COLORS = [
  "#3b82f6",
  "#10b981",
  "#f59e0b",
  "#ef4444",
  "#8b5cf6",
  "#06b6d4",
];

const coerceStringArray = (value: unknown): string[] | null =>
  Array.isArray(value) && value.every((item) => typeof item === "string")
    ? value
    : null;

const coerceObjectArray = (
  value: unknown,
): Array<Record<string, unknown>> | null =>
  Array.isArray(value) &&
  value.every(
    (item) => item !== null && typeof item === "object" && !Array.isArray(item),
  )
    ? (value as Array<Record<string, unknown>>)
    : null;

function extractRawLabels(
  response: unknown,
): Array<string | Record<string, unknown>> {
  if (!response || typeof response !== "object") return [];
  const root = response as Record<string, unknown>;
  const fromData = root.data as Record<string, unknown> | undefined;
  const chatwoot = fromData?.messaging as Record<string, unknown> | undefined;

  const chatwootPayloadObjects = coerceObjectArray(chatwoot?.payload);
  if (chatwootPayloadObjects) return chatwootPayloadObjects;

  const chatwootPayloadStrings = coerceStringArray(chatwoot?.payload);
  if (chatwootPayloadStrings) return chatwootPayloadStrings;

  const dataLabelStrings = coerceStringArray(fromData?.labels);
  if (dataLabelStrings) return dataLabelStrings;

  const dataLabelObjects = coerceObjectArray(fromData?.labels);
  if (dataLabelObjects) return dataLabelObjects;

  const nestedPayloadObjects = coerceObjectArray(
    (fromData?.data as Record<string, unknown> | undefined)?.payload,
  );
  if (nestedPayloadObjects) return nestedPayloadObjects;

  const nestedPayloadStrings = coerceStringArray(
    (fromData?.data as Record<string, unknown> | undefined)?.payload,
  );
  if (nestedPayloadStrings) return nestedPayloadStrings;

  return [];
}

function extractAgentRecords(
  response: unknown,
): Array<Record<string, unknown>> {
  if (!response || typeof response !== "object") return [];
  const root = response as Record<string, unknown>;
  const data = root.data as Record<string, unknown> | undefined;

  return (
    coerceObjectArray(data?.agents) ??
    coerceObjectArray(data?.payload) ??
    coerceObjectArray(
      (data?.messaging as Record<string, unknown> | undefined)?.payload,
    ) ??
    coerceObjectArray(response) ??
    []
  );
}

function extractTeams(response: unknown): ConversationTeamOption[] {
  if (!response || typeof response !== "object") return [];
  const root = response as Record<string, unknown>;
  const data = root.data as Record<string, unknown> | undefined;
  if (!data) return [];

  const rawTeams =
    coerceObjectArray(data.teams) ??
    coerceObjectArray(data.payload) ??
    coerceObjectArray(data.messaging) ??
    coerceObjectArray(
      (data.messaging as Record<string, unknown> | undefined)?.payload,
    ) ??
    [];

  return rawTeams
    .map((raw): ConversationTeamOption | null => {
      const id = String(raw.id ?? raw.team_id ?? "").trim();
      const name = String(raw.name ?? "").trim();
      if (!id || !name) return null;

      const description =
        typeof raw.description === "string"
          ? raw.description.trim()
          : undefined;

      return {
        id,
        name,
        ...(description ? { description } : {}),
      };
    })
    .filter((team): team is ConversationTeamOption => team !== null);
}

function normalizeAgentOption(
  raw: Record<string, unknown>,
  index: number,
): ConversationAgentOption | null {
  const uuid = String(
    raw.uuid ?? raw.agent_uuid ?? raw.assignee_agent_uuid ?? "",
  ).trim();
  const id = String(raw.id ?? raw.user_id ?? uuid).trim();
  if (!uuid && !id) return null;

  const email = String(raw.email ?? "").trim();
  const name = String(raw.name ?? email ?? `Nhân viên ${index + 1}`).trim();

  const thumbnail = String(
    raw.thumbnail ?? raw.avatar_url ?? raw.avatarUrl ?? "",
  ).trim();

  return {
    id: id || uuid,
    uuid: uuid || id,
    name: name || `Nhân viên ${index + 1}`,
    ...(email ? { email } : {}),
    thumbnail: thumbnail || undefined,
  };
}

function normalizeLabelOption(
  raw: string | Record<string, unknown>,
  index: number,
): ConversationLabelOption | null {
  if (typeof raw === "string") {
    const title = raw.trim();
    return title
      ? {
          id: title,
          title,
          color: LABEL_FALLBACK_COLORS[index % LABEL_FALLBACK_COLORS.length],
        }
      : null;
  }

  const title = String(raw.title ?? raw.label ?? raw.name ?? "").trim();
  if (!title) return null;

  const color = String(raw.color ?? raw.colour ?? raw.hex_color ?? "").trim();

  return {
    id: String(raw.id ?? title),
    title,
    color: color || LABEL_FALLBACK_COLORS[index % LABEL_FALLBACK_COLORS.length],
  };
}

import { Skeleton } from "@/components/ui/skeleton";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { getTime } from "@/helpers/format-message-time";
import { cn } from "@/lib/utils";
import type { ChatConversation, ChatUser } from "../utils/types";
import {
  extractMessagingSearchConversations,
  normalizeSearchConversation,
} from "../utils/normalize-search-conversation";
import type { TenantConversationsListMeta } from "@/services/chatwoot/interface";
import { clearConversationUnreadInListCache } from "../utils/chatwoot-realtime-cache";
import { useChatUnreadStore } from "../utils/chat-unread-store";
import { useChat } from "../utils/use-chat";
import { motion, AnimatePresence } from "framer-motion";
import {
  CollapsedConversationItem,
  ConversationListItem,
  setConversationMenuOpen,
} from "./conversation-list-item";
import {
  ConversationContextMenuContent,
  findAgentByAssignee,
  resolveAgentUuid,
  type ConversationAgentOption,
  type ConversationLabelOption,
  type ConversationTeamOption,
} from "./conversation-context-menu";

interface TenantInboxItem {
  id?: number | string;
  name?: string;
}

interface ConversationListProps {
  tenantId: string;
  conversations: ChatConversation[];
  users: ChatUser[];
  selectedConversation: string | null;
  isCollapsed?: boolean;
  isLoading?: boolean;
  isLoadingMore?: boolean;
  hasMore?: boolean;
  /** Ẩn tab khi đang lọc bằng filter API — chỉ hiển thị danh sách "Tất cả" */
  hideTabs?: boolean;
  /** Đổi khi chuyển menu sidebar — reset scroll và tab về đầu danh sách */
  listScrollResetKey?: string;
  /** Meta từ GET conversations (mine_count, all_count, …) */
  conversationsMeta?: TenantConversationsListMeta | null;
  /** Tab đang chọn trên list — lọc client-side, không gọi lại API */
  assigneeType?: ConversationAssigneeType;
  /** team_id từ sidebar — lọc danh sách hội thoại theo team */
  teamId?: string | null;
  onAssigneeTypeChange?: (assigneeType: ConversationAssigneeType) => void;
  onLoadMore?: () => void;
  onSelectConversation: (conversationId: string) => void;
  onConversationDeleted?: (conversationId: string) => void;
}

function ChatConversationListBase({
  tenantId,
  conversations,
  users,
  selectedConversation,
  isCollapsed = false,
  isLoading = false,
  isLoadingMore = false,
  hasMore = false,
  hideTabs = false,
  listScrollResetKey,
  conversationsMeta = null,
  assigneeType = "all",
  teamId = null,
  onAssigneeTypeChange,
  onLoadMore,
  onSelectConversation,
  onConversationDeleted,
}: ConversationListProps) {
  const { tx: i18n } = useLocale();
  const queryClient = useQueryClient();
  const { data: currentUser } = useMe();
  // Đăng ký đúng ba mục cần dùng: đăng ký cả store sẽ vẽ lại danh sách mỗi lần có tin nhắn hay đổi hội thoại
  const searchQuery = useChat((state) => state.searchQuery);
  const setSearchQuery = useChat((state) => state.setSearchQuery);
  const markAsRead = useChat((state) => state.markAsRead);
  const clearUnread = useChatUnreadStore((state) => state.clearUnread);
  const normalizedSearchQuery = searchQuery.trim();
  const isSearchMode = normalizedSearchQuery.length > 0;

  const {
    data: searchPagesData,
    isLoading: isSearchLoading,
    isFetchingNextPage: isSearchFetchingNextPage,
    hasNextPage: hasSearchNextPage,
    fetchNextPage: fetchSearchNextPage,
    isError: isSearchError,
  } = useSearchTenantConversations(
    tenantId,
    { q: normalizedSearchQuery },
    { enabled: isSearchMode && !!tenantId.trim() },
  );

  const searchConversations = useMemo(() => {
    const pages = searchPagesData?.pages ?? [];
    const seen = new Set<string>();
    const list: ChatConversation[] = [];

    for (const page of pages) {
      const records = extractMessagingSearchConversations(page);
      for (const record of records) {
        const conversation = normalizeSearchConversation(record);
        if (seen.has(conversation.id)) continue;
        seen.add(conversation.id);
        list.push(conversation);
      }
    }

    return list;
  }, [searchPagesData]);

  const { data: inboxData } = useListTenantInboxes(tenantId);
  const { data: labelData } = useListTenantLabels(tenantId);
  const { data: agentsData, isLoading: isLoadingAgents } =
    useListChatwootAgents(tenantId);
  const { data: teamsData, isLoading: isLoadingTeams } =
    useListTenantTeams(tenantId);
  const { hasPermission } = useAuth();
  const canBulkEdit = hasPermission(PERMISSIONS.BULK_MESSAGING_ACTIONS);
  const canBroadcast = hasPermission(PERMISSIONS.SEND_BROADCAST);
  const [selectionMode, setSelectionMode] = useState(false);
  const [checkedIds, setCheckedIds] = useState<Set<string>>(new Set());
  const [isBroadcastOpen, setIsBroadcastOpen] = useState(false);
  const { mutate: bulkAction, isPending: isBulkActionPending } =
    useBulkAction();

  const inboxNameById = useMemo(() => {
    const inboxPayload = (
      inboxData?.data as { messaging?: { payload?: unknown } } | undefined
    )?.messaging?.payload;
    const inboxes: TenantInboxItem[] = Array.isArray(inboxPayload)
      ? (inboxPayload as TenantInboxItem[])
      : [];

    const map = new Map<number, string>();
    for (const inbox of inboxes) {
      const inboxId =
        typeof inbox.id === "number"
          ? inbox.id
          : typeof inbox.id === "string"
            ? Number(inbox.id)
            : Number.NaN;
      if (!Number.isFinite(inboxId)) continue;

      const inboxName =
        typeof inbox.name === "string" && inbox.name.length > 0
          ? inbox.name
          : "Kênh chưa đặt tên";
      map.set(inboxId, inboxName);
    }
    return map;
  }, [inboxData]);
  const { mutate: updateConversationLastSeen } =
    useTenantConversationLastSeen();
  const lastSeenRequestRef = useRef<string | null>(null);
  const conversationListScrollRef = useRef<HTMLDivElement>(null);
  const listScrollResetKeyRef = useRef(listScrollResetKey);
  const [searchInput, setSearchInput] = useState(searchQuery);
  const [activeTab, setActiveTabLocal] =
    useState<ConversationTab>(assigneeType);
  const SCROLL_BOTTOM_THRESHOLD = 100;
  const isTeamFiltered = typeof teamId === "string" && teamId.trim().length > 0;
  const shouldHideTabs = hideTabs || isTeamFiltered;

  const setActiveTab = useCallback(
    (tab: ConversationTab) => {
      setActiveTabLocal(tab);
      onAssigneeTypeChange?.(tab);
    },
    [onAssigneeTypeChange],
  );

  useEffect(() => {
    setActiveTabLocal(assigneeType);
  }, [assigneeType]);

  useEffect(() => {
    conversationListScrollRef.current?.scrollTo({ top: 0 });
  }, [assigneeType]);

  useEffect(() => {
    setSearchInput(searchQuery);
  }, [searchQuery]);

  useEffect(() => {
    const debounceTimer = window.setTimeout(() => {
      if (searchInput !== searchQuery) {
        setSearchQuery(searchInput);
      }
    }, 300);

    return () => window.clearTimeout(debounceTimer);
  }, [searchInput, searchQuery, setSearchQuery]);

  useEffect(() => {
    if (!listScrollResetKey) return;
    if (listScrollResetKeyRef.current === listScrollResetKey) return;

    listScrollResetKeyRef.current = listScrollResetKey;
    conversationListScrollRef.current?.scrollTo({ top: 0 });
    if (!shouldHideTabs) {
      setActiveTabLocal("all");
      onAssigneeTypeChange?.("all");
    }
  }, [shouldHideTabs, listScrollResetKey, onAssigneeTypeChange]);

  const handleConversationScroll = useCallback(
    (event: React.UIEvent<HTMLDivElement>) => {
      const target = event.currentTarget;
      const reachedBottom =
        target.scrollTop + target.clientHeight >=
        target.scrollHeight - SCROLL_BOTTOM_THRESHOLD;
      if (!reachedBottom) return;

      if (isSearchMode) {
        if (hasSearchNextPage && !isSearchFetchingNextPage) {
          void fetchSearchNextPage();
        }
        return;
      }

      if (!onLoadMore || !hasMore || isLoadingMore) return;
      onLoadMore();
    },
    [
      fetchSearchNextPage,
      hasMore,
      hasSearchNextPage,
      isLoadingMore,
      isSearchFetchingNextPage,
      isSearchMode,
      onLoadMore,
    ],
  );

  const availableAgents = useMemo(
    () =>
      extractAgentRecords(agentsData)
        .map((raw, index) => normalizeAgentOption(raw, index))
        .filter((agent): agent is ConversationAgentOption => agent !== null),
    [agentsData],
  );
  const availableTeams = useMemo(() => extractTeams(teamsData), [teamsData]);
  const currentAgentUuid = useMemo(() => {
    const currentUserEmail = currentUser?.email?.trim().toLowerCase();
    const currentUserId = currentUser?.id?.trim();

    const currentAgent = availableAgents.find((agent) => {
      if (currentUserEmail && agent.email?.toLowerCase() === currentUserEmail) {
        return true;
      }

      if (currentUserId && agent.id === currentUserId) {
        return true;
      }

      return false;
    });

    return currentAgent ? resolveAgentUuid(currentAgent) : "";
  }, [availableAgents, currentUser?.email, currentUser?.id]);

  const mineConversations = useMemo(
    () =>
      conversations.filter((conversation) => {
        const assignee = conversation.meta?.assignee;
        const assigneeId = String(assignee?.id ?? "").trim();
        const assigneeEmail = assignee?.email?.trim().toLowerCase();
        if (!assigneeId && !assigneeEmail) return false;

        const currentEmail = currentUser?.email?.trim().toLowerCase();
        const currentId = currentUser?.id?.trim();
        const currentAgentId = currentUser?.agent_id?.trim();

        if (currentEmail && assigneeEmail === currentEmail) return true;
        if (currentId && assigneeId === currentId) return true;
        if (currentAgentId && assigneeId === currentAgentId) return true;
        if (currentAgentUuid && assigneeId === currentAgentUuid) return true;

        const matchedAgent = findAgentByAssignee(
          availableAgents,
          assigneeId,
          assignee?.email,
        );
        if (!matchedAgent || !currentAgentUuid) return false;
        return resolveAgentUuid(matchedAgent) === currentAgentUuid;
      }),
    [
      availableAgents,
      conversations,
      currentAgentUuid,
      currentUser?.agent_id,
      currentUser?.email,
      currentUser?.id,
    ],
  );

  const unassignedConversations = useMemo(
    () =>
      conversations.filter((conversation) => !conversation.meta?.assignee?.id),
    [conversations],
  );

  const syncConversationReadState = useCallback(
    (conversationId: string) => {
      if (!conversationId) return;

      markAsRead(conversationId);
      clearUnread(conversationId);

      if (!tenantId) return;

      clearConversationUnreadInListCache(queryClient, tenantId, conversationId);

      const requestKey = `${tenantId}:${conversationId}`;
      if (lastSeenRequestRef.current === requestKey) return;

      lastSeenRequestRef.current = requestKey;
      updateConversationLastSeen({ tenantId, conversationId });
    },
    [
      clearUnread,
      markAsRead,
      queryClient,
      tenantId,
      updateConversationLastSeen,
    ],
  );

  const handleSelectConversation = useCallback(
    (conversationId: string) => {
      syncConversationReadState(conversationId);
      onSelectConversation(conversationId);
    },
    [onSelectConversation, syncConversationReadState],
  );

  useEffect(() => {
    if (!selectedConversation) return;
    syncConversationReadState(selectedConversation);
  }, [selectedConversation, syncConversationReadState]);

  const tabMeCount = mineConversations.length;
  const tabUnassignedCount = unassignedConversations.length;
  const tabAllCount =
    typeof conversationsMeta?.all_count === "number"
      ? conversationsMeta.all_count
      : conversations.length;
  const isEmptyByMeta = conversationsMeta?.all_count === 0;
  const tabCounts: Record<ConversationTab, number> = {
    all: tabAllCount,
    me: tabMeCount,
    unassigned: tabUnassignedCount,
  };
  const effectiveTab: ConversationTab = shouldHideTabs ? "all" : activeTab;
  const activeTabCount = tabCounts[effectiveTab];

  const sortedConversations = useMemo(() => {
    if (isSearchMode) {
      return [...searchConversations].sort((a, b) => {
        return (
          getTime(b.lastMessage.timestamp) - getTime(a.lastMessage.timestamp)
        );
      });
    }

    const tabConversations =
      effectiveTab === "me"
        ? mineConversations
        : effectiveTab === "unassigned"
          ? unassignedConversations
          : conversations;

    return [...tabConversations].sort((a, b) => {
      if (a.isPinned && !b.isPinned) return -1;
      if (!a.isPinned && b.isPinned) return 1;

      return (
        getTime(b.lastMessage.timestamp) - getTime(a.lastMessage.timestamp)
      );
    });
  }, [
    conversations,
    effectiveTab,
    isSearchMode,
    mineConversations,
    searchConversations,
    unassignedConversations,
  ]);

  const listIsLoadingMore = isSearchMode
    ? isSearchFetchingNextPage
    : Boolean(isLoadingMore);
  const showTabs = !shouldHideTabs && !isSearchMode;

  const toggleChecked = useCallback((id: string) => {
    setCheckedIds((current) => {
      const next = new Set(current);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  }, []);

  const exitSelection = useCallback(() => {
    setSelectionMode(false);
    setCheckedIds(new Set());
  }, []);

  const handleBulkStatus = (status: string) => {
    if (!tenantId.trim() || checkedIds.size === 0) return;
    bulkAction(
      {
        tenantId,
        data: {
          type: "Conversation",
          ids: [...checkedIds],
          fields: { status },
        },
      },
      {
        onSuccess: (response) => {
          if (response.status_code >= 400) {
            toast.error(response.message);
            return;
          }
          toast.success(i18n("Đã đổi trạng thái {size} hội thoại", { size: asText(checkedIds.size) }));
          exitSelection();
        },
      },
    );
  };

  const conversationItemRefs = useRef(new Map<string, HTMLElement>());
  const loadMoreForScrollRef = useRef<string | null>(null);
  const previousSelectedConversationRef = useRef<string | null>(null);

  const registerConversationItemRef = useCallback(
    (conversationId: string, node: HTMLElement | null) => {
      if (node) {
        conversationItemRefs.current.set(conversationId, node);
      } else {
        conversationItemRefs.current.delete(conversationId);
      }
    },
    [],
  );

  const scrollSelectedConversationIntoView = useCallback(() => {
    if (!selectedConversation) return false;

    const node = conversationItemRefs.current.get(selectedConversation);
    if (!node) return false;

    // Dòng đã nằm gọn trong khung nhìn thì để yên: tự cuộn sau mỗi lần bấm làm danh sách giật.
    const container = conversationListScrollRef.current;
    if (container) {
      const box = container.getBoundingClientRect();
      const row = node.getBoundingClientRect();
      if (row.top >= box.top && row.bottom <= box.bottom) return true;
    }

    node.scrollIntoView({ block: "center", behavior: "smooth" });
    return true;
  }, [selectedConversation]);

  useEffect(() => {
    if (!selectedConversation || isLoading) return;

    const selectionChanged =
      previousSelectedConversationRef.current !== selectedConversation;
    previousSelectedConversationRef.current = selectedConversation;

    const isVisibleInList = sortedConversations.some(
      (conversation) => conversation.id === selectedConversation,
    );

    if (isVisibleInList) {
      loadMoreForScrollRef.current = null;
      if (!selectionChanged) return;

      const frame = requestAnimationFrame(() => {
        scrollSelectedConversationIntoView();
      });
      return () => cancelAnimationFrame(frame);
    }

    const conversationInData = conversations.find(
      (conversation) => conversation.id === selectedConversation,
    );

    if (conversationInData) {
      loadMoreForScrollRef.current = null;
      // Chỉ tự chuyển sang tab "Tất cả" khi *chọn* hội thoại mới từ URL/deep-link,
      // không reset tab khi người dùng chủ động đổi tab.
      if (selectionChanged && activeTab !== "all") {
        setActiveTab("all");
      }
      return;
    }

    if (
      !isSearchMode &&
      hasMore &&
      onLoadMore &&
      !isLoadingMore &&
      loadMoreForScrollRef.current !== selectedConversation
    ) {
      loadMoreForScrollRef.current = selectedConversation;
      onLoadMore();
    }
  }, [
    activeTab,
    conversations,
    hasMore,
    isLoading,
    isLoadingMore,
    isSearchMode,
    onLoadMore,
    scrollSelectedConversationIntoView,
    selectedConversation,
    setActiveTab,
    sortedConversations,
  ]);

  const labelOptions = useMemo(
    () =>
      extractRawLabels(labelData)
        .map((raw, index) => normalizeLabelOption(raw, index))
        .filter((label): label is ConversationLabelOption => label !== null),
    [labelData],
  );
  const labelColorMap = useMemo(
    () => new Map(labelOptions.map((label) => [label.title, label.color])),
    [labelOptions],
  );

  // Một menu chuột phải cho cả danh sách: chỉ ghi nhớ dòng được bấm, nội dung menu chỉ dựng khi mở.
  const menuTargetIdRef = useRef<string | null>(null);
  const [menuConversationId, setMenuConversationId] = useState<string | null>(
    null,
  );
  const captureMenuTarget = useCallback((event: React.SyntheticEvent) => {
    const row = (event.target as Element | null)?.closest?.(
      "[data-conversation-id]",
    );
    menuTargetIdRef.current = row?.getAttribute("data-conversation-id") ?? null;
  }, []);
  const blockMenuOutsideRows = useCallback((event: React.MouseEvent) => {
    // Bấm vào khoảng trống giữa các dòng: không mở menu rỗng.
    if (menuTargetIdRef.current === null) event.preventDefault();
  }, []);
  const handleMenuOpenChange = useCallback((open: boolean) => {
    setConversationMenuOpen(open);
    if (open) setMenuConversationId(menuTargetIdRef.current);
  }, []);
  // Rời màn hình khi menu đang mở thì Radix không báo "đóng": trả cờ về để thẻ xem trước không bị ẩn mãi
  useEffect(() => () => setConversationMenuOpen(false), []);
  const menuConversation = useMemo(
    () =>
      menuConversationId
        ? (sortedConversations.find((item) => item.id === menuConversationId) ??
          null)
        : null,
    [menuConversationId, sortedConversations],
  );
  const contextMenuContent = (
    <ConversationContextMenuContent
      tenantId={tenantId}
      conversation={menuConversation}
      labelOptions={labelOptions}
      agents={availableAgents}
      teams={availableTeams}
      isLoadingAgents={isLoadingAgents}
      isLoadingTeams={isLoadingTeams}
      currentAgentUuid={currentAgentUuid}
      onDeleted={onConversationDeleted}
    />
  );

  const onlineUserIds = useMemo(
    () =>
      new Set(
        users.filter((user) => user.status === "online").map((user) => user.id),
      ),
    [users],
  );

  const getInboxName = (conversation: ChatConversation) =>
    conversation.inboxId !== undefined && Number.isFinite(conversation.inboxId)
      ? (inboxNameById.get(conversation.inboxId) ?? "Kênh chưa đặt tên")
      : conversation.meta?.channel?.trim() || "Kênh chưa đặt tên";

  const renderConversationTabs = () => (
    <TooltipProvider delayDuration={200}>
      <div className="relative min-w-0 shrink-0 border-b px-2 pb-2 pt-2 sm:pt-3">
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              aria-label={i18n("Giải thích tab phân công")}
              className="absolute top-2 right-1 z-10 inline-flex items-center justify-center rounded-full text-primary transition-colors hover:bg-primary/10"
            >
              <CircleHelp
                className="size-4 bg-primary text-white rounded-full"
                strokeWidth={2.5}
              />
            </button>
          </TooltipTrigger>
          <TooltipContent
            side="left"
            sideOffset={6}
            className="max-w-64 rounded-md px-2.5 py-2 text-xs leading-relaxed"
          >
            {ASSIGNEE_TABS_HELP}
          </TooltipContent>
        </Tooltip>

        <div className="grid w-full grid-cols-3 gap-1 rounded-2xl border border-primary/15 bg-primary/10 p-1.5 pr-5 shadow-inner @[24rem]/list:gap-1.5 @[24rem]/list:pr-6">
          {TAB_CYCLE.map((tab) => {
            const isActive = activeTab === tab;
            const count = tabCounts[tab];
            const countLabel = count > 99 ? "99+" : String(count);

            return (
              <Tooltip key={tab} delayDuration={3000}>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    aria-label={i18n(TAB_LABELS[tab])}
                    aria-pressed={isActive}
                    onClick={() => setActiveTab(tab)}
                    className={cn(
                      "flex h-10 min-w-0 w-full items-center justify-center rounded-2xl border px-1 transition-all duration-200 sm:px-2",
                      isActive
                        ? [
                            "border-primary/20",
                            "bg-primary/8",
                            "text-primary",
                            "backdrop-blur-sm",
                          ]
                        : [
                            "border-transparent",
                            "text-muted-foreground",
                            "hover:border-border/60",
                            "hover:bg-background/60",
                            "hover:text-foreground",
                          ],
                    )}
                  >
                    <span className="inline-flex max-w-full min-w-0 items-center justify-center gap-1 sm:gap-1.5">
                      <span className="min-w-0 truncate py-1 text-[11px] leading-none font-bold whitespace-nowrap">
                        {i18n(TAB_LABELS[tab])}
                      </span>
                      <span
                        className={cn(
                          "inline-flex size-5 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold leading-none tabular-nums text-white",
                          TAB_COLORS[tab],
                        )}
                      >
                        {countLabel}
                      </span>
                    </span>
                  </button>
                </TooltipTrigger>
                <TooltipContent side="bottom" sideOffset={6}>
                  {i18n(TAB_LABELS[tab])}
                </TooltipContent>
              </Tooltip>
            );
          })}
        </div>
      </div>
    </TooltipProvider>
  );

  const renderConversationSearch = () => (
    <div className="shrink-0 border-b px-2 py-2.5 sm:px-3 sm:py-3">
      <div className="relative min-w-0">
        <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground sm:left-3" />
        <Input
          type="search"
          placeholder={i18n("Tìm cuộc trò chuyện...")}
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          className="min-w-0 cursor-text pr-9 pl-8 text-sm sm:pl-9"
          aria-label={i18n("Tìm kiếm cuộc trò chuyện")}
        />
        {searchInput.trim() ? (
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            className="absolute top-1/2 right-1.5 size-7 -translate-y-1/2 cursor-pointer text-muted-foreground hover:text-foreground"
            onClick={() => {
              setSearchInput("");
              setSearchQuery("");
            }}
            aria-label={i18n("Xóa tìm kiếm")}
          >
            <X className="size-3.5" />
          </Button>
        ) : null}
      </div>
    </div>
  );

  if (isCollapsed) {
    if (isLoading) {
      return (
        <div className="flex h-full flex-col overflow-hidden">
          <div className="p-2 space-y-2">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div key={idx} className="mx-auto">
                <Skeleton className="size-11 rounded-xl" />
              </div>
            ))}
          </div>
        </div>
      );
    }

    return (
      <div className="flex h-full flex-col overflow-hidden">
        {/* Compact tab slider for collapsed sidebar */}
        {showTabs && (
          <div className="flex items-center justify-between gap-0.5 border-b px-1 py-1.5">
            <button
              type="button"
              aria-label={i18n("Tab trước")}
              onClick={() => {
                const idx = TAB_CYCLE.indexOf(activeTab);
                setActiveTab(
                  TAB_CYCLE[(idx - 1 + TAB_CYCLE.length) % TAB_CYCLE.length],
                );
              }}
              className="flex size-5 shrink-0 items-center justify-center rounded text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            >
              <ChevronLeft className="size-3.5" />
            </button>

            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -5 }}
                transition={{ duration: 0.15 }}
                className="flex min-w-0 flex-1 flex-col items-center gap-0.5"
              >
                <span
                  className={cn(
                    "inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-[10px] font-semibold tabular-nums text-white",
                    TAB_COLORS[activeTab],
                  )}
                >
                  {tabCounts[activeTab]}
                </span>
                <span className="truncate text-center text-[9px] leading-none text-muted-foreground">
                  {i18n(TAB_LABELS[activeTab])}
                </span>
              </motion.div>
            </AnimatePresence>

            <button
              type="button"
              aria-label={i18n("Tab tiếp theo")}
              onClick={() => {
                const idx = TAB_CYCLE.indexOf(activeTab);
                setActiveTab(TAB_CYCLE[(idx + 1) % TAB_CYCLE.length]);
              }}
              className="flex size-5 shrink-0 items-center justify-center rounded text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            >
              <ChevronRight className="size-3.5" />
            </button>
          </div>
        )}

        <TooltipProvider delayDuration={120}>
          <ScrollArea
            className="flex-1 h-0 min-h-0"
            onScrollCapture={handleConversationScroll}
          >
            <ContextMenu onOpenChange={handleMenuOpenChange}>
              <ContextMenuTrigger asChild>
                <div
                  className="p-2 space-y-2"
                  onPointerDownCapture={captureMenuTarget}
                  onContextMenuCapture={captureMenuTarget}
                  onContextMenu={blockMenuOutsideRows}
                >
                  {sortedConversations.map((conversation) => (
                    <CollapsedConversationItem
                      key={conversation.id}
                      conversation={conversation}
                      isSelected={selectedConversation === conversation.id}
                      onSelect={handleSelectConversation}
                      registerRef={registerConversationItemRef}
                    />
                  ))}
                  {listIsLoadingMore && (
                    <div className="space-y-2 pt-1">
                      <Skeleton className="mx-auto size-11 rounded-xl" />
                      <Skeleton className="mx-auto size-11 rounded-xl" />
                    </div>
                  )}
                </div>
              </ContextMenuTrigger>
              {contextMenuContent}
            </ContextMenu>
          </ScrollArea>
        </TooltipProvider>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="flex flex-col h-full min-h-0 overflow-hidden">
        <div className="px-2 sm:px-4 py-2.5 sm:py-3 border-b shrink-0">
          <Skeleton className="h-9 w-full rounded-md" />
        </div>

        <div className="px-2 sm:px-3 pt-2 sm:pt-3 pb-2 border-b shrink-0">
          <Skeleton className="h-11 w-full min-w-0 rounded-2xl" />
        </div>

        <div className="flex-1 min-h-0 p-2 space-y-2 overflow-hidden">
          {Array.from({ length: 7 }).map((_, idx) => (
            <div
              key={idx}
              className="flex min-w-0 items-center gap-2 p-2 sm:gap-3 sm:p-3 rounded-xl border border-border/50"
            >
              <Skeleton className="h-10 w-10 sm:h-12 sm:w-12 rounded-full shrink-0" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-2/3 rounded" />
                <Skeleton className="h-3 w-5/6 rounded" />
              </div>
              <Skeleton className="h-4 w-12 rounded shrink-0" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (isEmptyByMeta && !isSearchMode) {
    return (
      <div className="@container/list flex flex-col h-full min-h-0 overflow-hidden">
        {renderConversationSearch()}

        {showTabs && renderConversationTabs()}
        <div className="flex-1 p-3">
          <EmptyData
            icon={Inbox}
            title={i18n("Không có cuộc trò chuyện")}
            description={i18n("Hiện tại chưa có dữ liệu hội thoại theo bộ lọc đang chọn.")}
            showButton={false}
            className="h-full"
          />
        </div>
      </div>
    );
  }

  return (
    <div className="@container/list flex flex-col h-full min-h-0 overflow-hidden">
      {renderConversationSearch()}

      {showTabs && renderConversationTabs()}

      {/* Conversations */}
      {!isCollapsed && canBulkEdit && (
        <div className="flex min-h-9 shrink-0 flex-wrap items-center gap-2 border-b px-3 py-1 text-xs">
          {selectionMode ? (
            <>
              <Checkbox
                checked={
                  sortedConversations.length > 0 &&
                  checkedIds.size === sortedConversations.length
                }
                aria-label={i18n("Chọn tất cả")}
                onCheckedChange={(checked) =>
                  setCheckedIds(
                    new Set(
                      checked ? sortedConversations.map((item) => item.id) : [],
                    ),
                  )
                }
              />
              <span className="font-medium">{i18n("Đã chọn")} {checkedIds.size}</span>
              <Select
                value=""
                disabled={checkedIds.size === 0 || isBulkActionPending}
                onValueChange={handleBulkStatus}
              >
                <SelectTrigger className="h-7 w-32 text-xs" aria-label={i18n("Đổi trạng thái")}>
                  <SelectValue placeholder={i18n("Đổi trạng thái")} />
                </SelectTrigger>
                <SelectContent>
                  {CHAT_CONVERSATION_STATUS_OPTIONS.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {i18n(option.label)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {canBroadcast && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="h-7 text-xs"
                  disabled={checkedIds.size === 0}
                  onClick={() => setIsBroadcastOpen(true)}
                >
                  {i18n("Nhắn hàng loạt")}
                </Button>
              )}
              <Button
                type="button"
                size="sm"
                variant="ghost"
                className="ml-auto h-7 text-xs"
                onClick={exitSelection}
              >
                Xong
              </Button>
            </>
          ) : (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              className="text-muted-foreground ml-auto h-7 text-xs"
              onClick={() => setSelectionMode(true)}
            >
              <ListChecks className="size-3.5" />
              {i18n("Chọn nhiều")}
            </Button>
          )}
        </div>
      )}
      {isBroadcastOpen && (
        <BroadcastDialog
          open
          tenantId={tenantId}
          onOpenChange={(open) => {
            setIsBroadcastOpen(open);
            if (!open) exitSelection();
          }}
          recipients={sortedConversations
            .filter((item) => checkedIds.has(item.id))
            .map((item) => ({
              conversation_id: Number(item.id),
              name: item.name,
            }))}
        />
      )}
      <AnimatePresence mode="wait" initial={false}>
        {isSearchMode && isSearchLoading && sortedConversations.length === 0 ? (
          <motion.div
            key={`search-loading-${normalizedSearchQuery}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex-1 min-h-0 space-y-2 overflow-hidden p-2"
          >
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="flex min-w-0 items-center gap-2 rounded-xl border border-border/50 p-2 sm:gap-3 sm:p-3"
              >
                <Skeleton className="size-10 shrink-0 rounded-full sm:size-12" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-2/3 rounded" />
                  <Skeleton className="h-3 w-5/6 rounded" />
                </div>
              </div>
            ))}
          </motion.div>
        ) : isSearchMode && isSearchError ? (
          <motion.div
            key={`search-error-${normalizedSearchQuery}`}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="flex-1 p-3"
          >
            <EmptyData
              icon={Inbox}
              title={i18n("Không thể tìm kiếm")}
              description={i18n("Đã xảy ra lỗi khi tìm kiếm hội thoại. Vui lòng thử lại.")}
              showButton={false}
              className="h-full"
            />
          </motion.div>
        ) : (!isSearchMode && activeTabCount === 0) ||
          sortedConversations.length === 0 ? (
          <motion.div
            key={`empty-${effectiveTab}-${searchQuery}`}
            initial={{ opacity: 0, scale: 0.96, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -16 }}
            transition={{
              duration: 0.25,
              ease: "easeOut",
            }}
            className="flex-1 p-3"
          >
            <EmptyData
              icon={Inbox}
              title={
                isSearchMode
                  ? i18n("Không tìm thấy cuộc trò chuyện")
                  : i18n("Không có cuộc trò chuyện")
              }
              description={
                isSearchMode
                  ? i18n("Thử đổi từ khóa tìm kiếm hoặc xóa bộ lọc tìm kiếm.")
                  : i18n("Hiện tại chưa có dữ liệu hội thoại theo bộ lọc đang chọn.")
              }
              showButton={false}
              className="h-full"
            />
          </motion.div>
        ) : (
          <motion.div
            key={`list-${listScrollResetKey ?? effectiveTab}-${searchQuery}`}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
            className="flex-1 h-0 min-h-0"
          >
            <ContextMenu onOpenChange={handleMenuOpenChange}>
              <ContextMenuTrigger asChild>
                <div
                  ref={conversationListScrollRef}
                  className="h-full overflow-y-auto scrollbar-none [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none] [overscroll-behavior:contain] pointer-coarse:select-none"
                  onScroll={handleConversationScroll}
                  onPointerDownCapture={captureMenuTarget}
                  onContextMenuCapture={captureMenuTarget}
                  onContextMenu={blockMenuOutsideRows}
                >
                  <div className="space-y-0.5 p-1.5 sm:p-2">
                    {sortedConversations.map((conversation) => (
                      <ConversationListItem
                        key={conversation.id}
                        conversation={conversation}
                        isSelected={selectedConversation === conversation.id}
                        selectionMode={selectionMode}
                        isChecked={
                          selectionMode && checkedIds.has(conversation.id)
                        }
                        isOnline={
                          conversation.type === "direct" &&
                          conversation.participants.length >= 1 &&
                          onlineUserIds.has(conversation.participants[0])
                        }
                        inboxName={getInboxName(conversation)}
                        labelColorMap={labelColorMap}
                        onSelect={handleSelectConversation}
                        onToggleChecked={toggleChecked}
                        registerRef={registerConversationItemRef}
                      />
                    ))}
                    {listIsLoadingMore && (
                      <div className="space-y-2 px-2 py-3">
                        <Skeleton className="h-16 w-full rounded-xl" />
                        <Skeleton className="h-16 w-full rounded-xl" />
                      </div>
                    )}
                  </div>
                </div>
              </ContextMenuTrigger>
              {contextMenuContent}
            </ContextMenu>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** Memo: chỉ vẽ lại khi props thật sự đổi (danh sách có thể có hàng trăm hội thoại). */
export const ChatConversationList = memo(ChatConversationListBase);
