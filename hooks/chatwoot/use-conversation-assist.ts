import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { track, type UxEventName } from "@/lib/track";
import {
  requestConversationAssist,
  type AssistAction,
} from "@/services/chatwoot/assist";

const EVENTS: Record<AssistAction, UxEventName> = {
  suggest_reply: "ai_suggest_reply",
  summary: "ai_summary",
  ticket_draft: "ai_ticket_draft",
};

/** Trả dữ liệu cho `onDone`; lỗi được báo bằng toast nên nơi gọi không cần xử lý. */
export function useConversationAssist<T>(
  tenantId: string | undefined,
  conversationId: number,
  action: AssistAction,
  onDone: (data: T) => void,
) {
  return useMutation({
    mutationFn: () =>
      requestConversationAssist<T>(tenantId ?? "", conversationId, action),
    onSuccess: (response) => {
      if (response.status_code >= 400 || !response.data) {
        toast.error(response.message);
        return;
      }
      track(EVENTS[action]);
      onDone(response.data);
    },
    onError: () => toast.error("AI chưa phản hồi. Bạn thử lại sau ít phút."),
  });
}
