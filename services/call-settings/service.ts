import apiClient from "@/lib/api-client";

export interface CallConfig {
  ws_server: string;
  sip_domain: string;
  sip_proxy: string;
  domain_uuid: string;
  ice_servers: string[];
  hotlines: string[];
  enable_widget: boolean;
  has_api_key: boolean;
}

export interface CallUser {
  id: string;
  name: string;
  username: string;
  extension: string;
  has_password: boolean;
  enabled: boolean;
  duplicate: boolean;
}

interface ApiBody<T> {
  status_code: number;
  message: string;
  data: T | null;
}

export const callSettingsService = {
  get: async () => {
    const response =
      await apiClient.get<ApiBody<{ config: CallConfig; users: CallUser[] }>>(
        "/call-settings",
      );
    return response.data;
  },
  updateConfig: async (
    data: Partial<Omit<CallConfig, "has_api_key">> & { api_key?: string },
  ) => {
    const response = await apiClient.put<ApiBody<CallConfig>>(
      "/call-settings",
      data,
    );
    return response.data;
  },
  setUserExtension: async (
    userId: string,
    data: { extension: string; password?: string; enabled: boolean },
  ) => {
    const response = await apiClient.put<ApiBody<null>>(
      `/call-settings/users/${userId}`,
      data,
    );
    return response.data;
  },
};
