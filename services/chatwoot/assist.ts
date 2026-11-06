import apiClient from "@/lib/api-client";

export type AssistAction = "suggest_reply" | "summary" | "ticket_draft";

export interface TicketDraft {
  title: string;
  description: string;
  priority: string;
}

interface AssistResponse<T> {
  status_code: number;
  message: string;
  data: T | null;
}

export async function requestConversationAssist<T>(
  tenantId: string,
  conversationId: number,
  action: AssistAction,
) {
  const response = await apiClient.post<AssistResponse<T>>(
    `/messaging/tenants/${tenantId}/conversations/${conversationId}/ai-assist`,
    { action },
    { timeout: 70000 },
  );
  return response.data;
}
