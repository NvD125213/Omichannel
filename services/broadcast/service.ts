import apiClient from "@/lib/api-client";

export interface BroadcastAudience {
  inbox_id?: number;
  label?: string;
  status: "all" | "open" | "pending" | "resolved";
}

export interface BroadcastRecipient {
  conversation_id: number;
  name?: string | null;
}

export interface BroadcastItem {
  id: string;
  name: string;
  content: string;
  status: "sending" | "done" | "failed" | "cancelled";
  error: string | null;
  total: number;
  sent: number;
  failed: number;
  scheduled_at: string | null;
  created_at: string;
  finished_at: string | null;
}

interface ApiBody<T> {
  status_code: number;
  message: string;
  data: T;
}

export const broadcastService = {
  list: async () => {
    const response =
      await apiClient.get<ApiBody<{ items: BroadcastItem[] }>>("/broadcasts");
    return response.data.data.items;
  },
  preview: async (audience: BroadcastAudience) => {
    const response = await apiClient.post<
      ApiBody<{ count: number; sample: string[] }>
    >("/broadcasts/preview", audience);
    return response.data;
  },
  create: async (data: {
    name: string;
    content: string;
    audience?: BroadcastAudience;
    recipients?: BroadcastRecipient[];
    scheduled_at?: string;
  }) => {
    const response = await apiClient.post<ApiBody<BroadcastItem>>(
      "/broadcasts",
      data,
    );
    return response.data;
  },
  cancel: async (id: string) => {
    const response = await apiClient.post<ApiBody<BroadcastItem>>(
      `/broadcasts/${id}/cancel`,
    );
    return response.data;
  },
};
