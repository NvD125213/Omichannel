import apiClient from "@/lib/api-client";

export type ZaloOaStatus = "connected" | "need_auth";

export interface ZaloOaConnection {
  id: string;
  name: string | null;
  app_id: string;
  oa_id: number | null;
  inbox_id: number | null;
  status: ZaloOaStatus;
  token_expires_at: string | null;
  created_at: string | null;
  /** Chỉ có ngay sau khi tạo */
  authorization_url?: string | null;
}

export interface ZaloOaSetupInfo {
  oauth_callback_url: string;
  zalo_webhook_url: string;
  messaging_webhook_url: string;
}

interface ApiBody<T> {
  status: string;
  status_code: number;
  message: string;
  data: T;
}

const base = (tenantId: string) => `/messaging/tenants/${tenantId}/zalo-oa`;

export const getZaloOaSetup = async (tenantId: string) =>
  (await apiClient.get<ApiBody<ZaloOaSetupInfo>>(`${base(tenantId)}/setup`))
    .data;

export const listZaloOa = async (tenantId: string) =>
  (
    await apiClient.get<ApiBody<{ items: ZaloOaConnection[]; total: number }>>(
      base(tenantId),
    )
  ).data;

export const createZaloOa = async (
  tenantId: string,
  payload: { name: string; app_id: string; secret_key: string },
) =>
  (await apiClient.post<ApiBody<ZaloOaConnection>>(base(tenantId), payload))
    .data;

export const authorizeZaloOa = async (tenantId: string, id: string) =>
  (
    await apiClient.post<
      ApiBody<{ reconnected: boolean; authorization_url: string | null }>
    >(`${base(tenantId)}/${id}/authorize`)
  ).data;

export const deleteZaloOa = async (
  tenantId: string,
  id: string,
  deleteInbox: boolean,
) =>
  (
    await apiClient.delete<ApiBody<unknown>>(`${base(tenantId)}/${id}`, {
      params: { delete_inbox: deleteInbox },
    })
  ).data;
