import apiClient from "@/lib/api-client";

export type TicketDistributionMode = "round_robin" | "least_loaded";

export interface TicketDistribution {
  enabled: boolean;
  mode: TicketDistributionMode;
  group_id: string | null;
}

interface ApiBody<T> {
  status: string;
  status_code: number;
  message: string;
  data: T;
}

export const getTicketDistribution = async () => {
  const res = await apiClient.get<ApiBody<TicketDistribution>>(
    "/ticket-distribution",
  );
  return res.data;
};

export const updateTicketDistribution = async (payload: TicketDistribution) => {
  const res = await apiClient.put<ApiBody<TicketDistribution>>(
    "/ticket-distribution",
    payload,
  );
  return res.data;
};
