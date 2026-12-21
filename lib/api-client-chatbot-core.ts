import type { AxiosRequestConfig } from "axios";
import apiClient from "./api-client";

/** KG Core chỉ gọi qua proxy backend, khóa API nằm ở server. */
export const KG_PROXY_PATH = "/kg";

const KG_TIMEOUT_MS = 120000;

function kgConfig(data?: unknown, config?: AxiosRequestConfig) {
  const merged: AxiosRequestConfig = { timeout: KG_TIMEOUT_MS, ...config };
  if (data instanceof FormData) {
    merged.headers = {
      ...merged.headers,
      "Content-Type": "multipart/form-data",
    };
  }
  return merged;
}

const apiChatbotCoreConfig = {
  get: <T = unknown>(url: string, config?: AxiosRequestConfig) =>
    apiClient.get<T>(`${KG_PROXY_PATH}${url}`, kgConfig(undefined, config)),
  delete: <T = unknown>(url: string, config?: AxiosRequestConfig) =>
    apiClient.delete<T>(`${KG_PROXY_PATH}${url}`, kgConfig(undefined, config)),
  post: <T = unknown>(
    url: string,
    data?: unknown,
    config?: AxiosRequestConfig,
  ) =>
    apiClient.post<T>(`${KG_PROXY_PATH}${url}`, data, kgConfig(data, config)),
  put: <T = unknown>(
    url: string,
    data?: unknown,
    config?: AxiosRequestConfig,
  ) => apiClient.put<T>(`${KG_PROXY_PATH}${url}`, data, kgConfig(data, config)),
  patch: <T = unknown>(
    url: string,
    data?: unknown,
    config?: AxiosRequestConfig,
  ) =>
    apiClient.patch<T>(`${KG_PROXY_PATH}${url}`, data, kgConfig(data, config)),
};

export default apiChatbotCoreConfig;
