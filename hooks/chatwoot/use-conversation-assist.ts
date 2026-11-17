import { tr, asText } from "@/lib/i18n/translate";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { track, type UxEventName } from "@/lib/track";
import { describeMasked, type PiiKind } from "@/services/ai-privacy/service";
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
      // Báo nhân viên rằng AI không thấy dữ liệu cá nhân của khách (đã che rồi điền lại)
      const masked = describeMasked(
        (response.data as { privacy?: Partial<Record<PiiKind, number>> })
          .privacy,
      );
      if (masked) {
        toast.message(tr("Đã che dữ liệu cá nhân trước khi gửi AI"), {
          description: tr(
            "{masked} được thay bằng biến, kết quả đã điền lại thông tin thật.",
            { masked: asText(masked) },
          ),
        });
      }
    },
    onError: () =>
      toast.error(tr("AI chưa phản hồi. Bạn thử lại sau ít phút.")),
  });
}
