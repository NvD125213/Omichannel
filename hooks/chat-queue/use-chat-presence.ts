import { tr } from "@/lib/i18n/translate";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import { toast } from "sonner";
import {
  type ChatPresence,
  type PresenceStatus,
  chatQueueService,
} from "@/services/chat-queue/service";

const PRESENCE_KEY = ["chat-presence"] as const;
const HEARTBEAT_MS = 30_000;
/** Không thao tác chừng này thì báo "vắng" để hàng đợi không giao chat mới */
const IDLE_MS = 5 * 60_000;
const ACTIVITY_EVENTS = [
  "pointerdown",
  "pointermove",
  "keydown",
  "scroll",
  "touchstart",
] as const;

export function useChatPresence() {
  return useQuery({
    queryKey: PRESENCE_KEY,
    queryFn: chatQueueService.presence,
    staleTime: 60_000,
    // Người không có quyền xem chat chỉ không thấy nút này, không cần báo lỗi
    retry: false,
    meta: { silent: true },
  });
}

export function useSetChatPresence() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (status: PresenceStatus) =>
      chatQueueService.setPresence(status),
    onSuccess: (data) =>
      queryClient.setQueryData<ChatPresence>(PRESENCE_KEY, data),
    onError: () =>
      toast.error(tr("Chưa đổi được trạng thái. Bạn thử lại nhé.")),
  });
}

/**
 * Tín hiệu sống 30 giây một lần khi doanh nghiệp dùng hàng đợi hoặc ca trực, kèm việc có thao tác trong 5 phút qua không.
 * Quay lại làm việc sau khi vắng thì gửi ngay, không đợi nhịp kế tiếp.
 */
export function useChatHeartbeat(enabled: boolean) {
  const queryClient = useQueryClient();
  const lastActivity = useRef(0);

  useEffect(() => {
    if (!enabled) return;
    lastActivity.current = Date.now();
    let cancelled = false;
    const send = () => {
      const idle = Date.now() - lastActivity.current > IDLE_MS;
      chatQueueService
        .heartbeat(idle)
        .then((data) => {
          if (!cancelled)
            queryClient.setQueryData<ChatPresence>(PRESENCE_KEY, data);
        })
        .catch(() => undefined);
    };
    const onActivity = () => {
      const wasIdle = Date.now() - lastActivity.current > IDLE_MS;
      lastActivity.current = Date.now();
      if (wasIdle) send();
    };
    send();
    const timer = window.setInterval(send, HEARTBEAT_MS);
    ACTIVITY_EVENTS.forEach((name) =>
      window.addEventListener(name, onActivity, { passive: true }),
    );
    return () => {
      cancelled = true;
      window.clearInterval(timer);
      ACTIVITY_EVENTS.forEach((name) =>
        window.removeEventListener(name, onActivity),
      );
    };
  }, [enabled, queryClient]);
}
