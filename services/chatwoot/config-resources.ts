import apiClient from "@/lib/api-client";

export type ConfigResource =
  | "automation-rules"
  | "macros"
  | "custom-attributes"
  | "webhooks";

interface ApiBody<T> {
  status: string;
  status_code: number;
  message: string;
  data: T;
}

const basePath = (tenantId: string, resource: ConfigResource) =>
  `/messaging/tenants/${tenantId}/config/${resource}`;

/** Chatwoot trả list trần, `payload` hoặc `payload.webhooks`; gom về một mảng. */
export function extractItems<T = Record<string, any>>(
  body: ApiBody<{ messaging?: unknown }> | undefined,
): T[] {
  const find = (value: unknown, depth = 0): T[] | null => {
    if (Array.isArray(value)) return value as T[];
    if (value && typeof value === "object" && depth < 3) {
      for (const key of ["payload", "webhooks"]) {
        const inner = (value as Record<string, unknown>)[key];
        const found = inner === undefined ? null : find(inner, depth + 1);
        if (found) return found;
      }
    }
    return null;
  };
  return find(body?.data?.messaging) ?? [];
}

export const listConfigItems = async (
  tenantId: string,
  resource: ConfigResource,
  params?: Record<string, string | number>,
) => {
  const res = await apiClient.get<ApiBody<{ messaging?: unknown }>>(
    basePath(tenantId, resource),
    { params },
  );
  return res.data;
};

export const createConfigItem = async (
  tenantId: string,
  resource: ConfigResource,
  payload: Record<string, unknown>,
) => {
  const res = await apiClient.post<ApiBody<unknown>>(
    basePath(tenantId, resource),
    payload,
  );
  return res.data;
};

export const updateConfigItem = async (
  tenantId: string,
  resource: ConfigResource,
  id: number | string,
  payload: Record<string, unknown>,
) => {
  const res = await apiClient.patch<ApiBody<unknown>>(
    `${basePath(tenantId, resource)}/${id}`,
    payload,
  );
  return res.data;
};

export const deleteConfigItem = async (
  tenantId: string,
  resource: ConfigResource,
  id: number | string,
) => {
  const res = await apiClient.delete<ApiBody<unknown>>(
    `${basePath(tenantId, resource)}/${id}`,
  );
  return res.data;
};
