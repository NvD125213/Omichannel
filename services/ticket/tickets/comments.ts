import apiClient from "@/lib/api-client";
import type { TicketEvent } from "@/services/ticket/ticket-events/services";

interface ApiBody<T> {
  status: string;
  status_code: number;
  message: string;
  data: T;
}

/** Bình luận nội bộ lưu thành sự kiện COMMENTED nên dùng chung dạng với sự kiện. */
export const ticketCommentService = {
  add: async (ticketId: string, content: string) => {
    const response = await apiClient.post<ApiBody<TicketEvent>>(
      `/tickets/${ticketId}/comments`,
      { content },
    );
    return response.data;
  },

  update: async (ticketId: string, eventId: string, content: string) => {
    const response = await apiClient.put<ApiBody<TicketEvent>>(
      `/tickets/${ticketId}/comments/${eventId}`,
      { content },
    );
    return response.data;
  },

  remove: async (ticketId: string, eventId: string) => {
    const response = await apiClient.delete<ApiBody<{ id: string }>>(
      `/tickets/${ticketId}/comments/${eventId}`,
    );
    return response.data;
  },
};
