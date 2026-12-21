import { tr } from "@/lib/i18n/translate";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { toast } from "sonner";
import { useSocket } from "@/contexts/socket-context";
import {
  ChatQueueError,
  type ChatMode,
  type ChatPolicyConfig,
  type QueueItem,
  type QueueWaiting,
  chatQueueService,
} from "@/services/chat-queue/service";

export const CHAT_QUEUE_KEY = ["chat-queue"] as const;
const WAITING_KEY = [...CHAT_QUEUE_KEY, "waiting"] as const;
const POLICIES_KEY = [...CHAT_QUEUE_KEY, "policies"] as const;

/** Chat đang chờ nhận mà người dùng thấy được. Làm mới ngay khi có sự kiện `chat_queue`, và mỗi 30 giây phòng khi lỡ sự kiện. */
export function useChatQueue() {
  return useQuery({
    queryKey: WAITING_KEY,
    queryFn: chatQueueService.waiting,
    staleTime: 10_000,
    refetchInterval: 30_000,
    // Người không có quyền xem hàng chờ (hoặc inbox ở chế độ thủ công) không bị làm phiền bằng lỗi
    retry: false,
  });
}

/** Dòng hàng chờ của một hội thoại. `select` để mỗi dòng danh sách chỉ vẽ lại khi dòng của chính nó đổi. */
export function useChatQueueEntry(
  conversationId: string | null | undefined,
): QueueItem | undefined {
  const id = conversationId ? Number(conversationId) : NaN;
  const { data } = useQuery({
    queryKey: WAITING_KEY,
    queryFn: chatQueueService.waiting,
    staleTime: 10_000,
    retry: false,
    enabled: Number.isFinite(id),
    select: (waiting: QueueWaiting) =>
      waiting.items.find((item) => item.conversation_id === id),
  });
  return data;
}

/** Inbox này có bật chia chat không (nhận chat, hàng đợi hoặc ca trực), dùng để hiện "Trả chat". */
export function isManagedInbox(
  waiting: QueueWaiting | undefined,
  inboxId: number | null | undefined,
) {
  if (!waiting) return false;
  const own =
    inboxId == null ? undefined : waiting.inbox_modes[String(inboxId)];
  return (own ?? waiting.default_mode) !== "manual";
}

function errorText(error: unknown, fallback: string) {
  return error instanceof Error &&
    error.message &&
    !error.message.startsWith("Request failed")
    ? error.message
    : fallback;
}

/** Làm mới danh sách hội thoại (chat vừa chuyển sang "Của tôi") cùng hàng chờ. */
function useRefreshChats() {
  const queryClient = useQueryClient();
  return () => {
    void queryClient.invalidateQueries({ queryKey: CHAT_QUEUE_KEY });
    void queryClient.invalidateQueries({
      queryKey: ["omni-chatwoot"],
      predicate: (query) => query.queryKey.includes("conversations"),
    });
  };
}

export function useClaimChat() {
  const queryClient = useQueryClient();
  const refresh = useRefreshChats();
  return useMutation({
    mutationFn: (conversationId: number) =>
      chatQueueService.claim(conversationId),
    onSuccess: (_, conversationId) => {
      // Gỡ thẻ ngay, không chờ lần tải lại, để chat mở được liền
      queryClient.setQueryData<QueueWaiting>(WAITING_KEY, (current) =>
        current
          ? {
              ...current,
              items: current.items.filter(
                (item) => item.conversation_id !== conversationId,
              ),
            }
          : current,
      );
      toast.success(tr("Đã nhận chat"));
      refresh();
    },
    onError: (error) => {
      if (error instanceof ChatQueueError && error.code === "already_claimed") {
        toast.warning(
          error.by
            ? `Chat này vừa được ${error.by} nhận`
            : "Chat này vừa có người nhận",
        );
      } else {
        toast.error(errorText(error, "Chưa nhận được chat. Bạn thử lại nhé."));
      }
      // Thẻ cũ đã sai: tải lại để biến mất hoặc đổi trạng thái
      refresh();
    },
  });
}

export function useReleaseChat() {
  const refresh = useRefreshChats();
  return useMutation({
    mutationFn: (conversationId: number) =>
      chatQueueService.release(conversationId),
    onSuccess: () => {
      toast.success(tr("Đã trả chat về hàng chờ"));
      refresh();
    },
    onError: (error) =>
      toast.error(errorText(error, "Chưa trả được chat. Bạn thử lại nhé.")),
  });
}

/** Nghe sự kiện `chat_queue` của máy chủ (chat mới chờ, có người nhận, đã đóng) để thẻ đổi gần như tức thì. */
export function useChatQueueRealtime() {
  const { socket } = useSocket();
  const refresh = useRefreshChats();
  useEffect(() => {
    if (!socket) return;
    const onEvent = () => refresh();
    socket.on("chat_queue", onEvent);
    return () => {
      socket.off("chat_queue", onEvent);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [socket]);
}

export function useChatPolicies() {
  return useQuery({
    queryKey: POLICIES_KEY,
    queryFn: chatQueueService.policies,
    staleTime: 30_000,
  });
}

export function useSaveChatPolicy() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: {
      inbox_id: number | null;
      mode: ChatMode;
      config: ChatPolicyConfig;
    }) => chatQueueService.savePolicy(payload),
    onSuccess: (data) => {
      queryClient.setQueryData(POLICIES_KEY, data);
      void queryClient.invalidateQueries({ queryKey: WAITING_KEY });
      toast.success(
        data.queued
          ? `Đã lưu. ${data.queued} chat đang chờ đã vào hàng nhận.`
          : "Đã lưu cách chia chat",
      );
      data.warnings?.forEach((warning) => toast.warning(warning));
    },
    onError: (error) =>
      toast.error(errorText(error, "Chưa lưu được. Bạn thử lại nhé.")),
  });
}
