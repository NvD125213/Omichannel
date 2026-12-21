import apiClient from "@/lib/api-client";

export interface CannedResponse {
  id: number;
  short_code: string;
  content: string;
}

export type CannedResponsePayload = Omit<CannedResponse, "id">;

interface ApiBody<T> {
  status: string;
  status_code: number;
  message: string;
  data: T;
}

const basePath = (tenantId: string) =>
  `/messaging/tenants/${tenantId}/canned-responses`;

export const listCannedResponses = async (tenantId: string) => {
  const res = await apiClient.get<ApiBody<{ messaging: CannedResponse[] }>>(
    basePath(tenantId),
  );
  return res.data;
};

export const createCannedResponse = async (
  tenantId: string,
  payload: CannedResponsePayload,
) => {
  const res = await apiClient.post<ApiBody<unknown>>(
    basePath(tenantId),
    payload,
  );
  return res.data;
};

export const updateCannedResponse = async (
  tenantId: string,
  id: number,
  payload: CannedResponsePayload,
) => {
  const res = await apiClient.patch<ApiBody<unknown>>(
    `${basePath(tenantId)}/${id}`,
    payload,
  );
  return res.data;
};

export const deleteCannedResponse = async (tenantId: string, id: number) => {
  const res = await apiClient.delete<ApiBody<unknown>>(
    `${basePath(tenantId)}/${id}`,
  );
  return res.data;
};
