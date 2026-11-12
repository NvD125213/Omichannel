import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  createConfigItem,
  deleteConfigItem,
  extractItems,
  listConfigItems,
  updateConfigItem,
  type ConfigResource,
} from "@/services/chatwoot/config-resources";

const key = (tenantId: string, resource: ConfigResource, params?: object) => [
  "config-resource",
  tenantId,
  resource,
  params ?? null,
];

export const useConfigItems = <T = Record<string, any>>(
  tenantId: string,
  resource: ConfigResource,
  params?: Record<string, string | number>,
) =>
  useQuery({
    queryKey: key(tenantId, resource, params),
    queryFn: () => listConfigItems(tenantId, resource, params),
    enabled: !!tenantId,
    staleTime: 30 * 1000,
    select: (res) => ({
      items: extractItems<T>(res),
      error: res.status_code >= 400 ? res.message : null,
    }),
  });

type Saved = { status_code: number; message?: string };

const useConfigMutation = <V>(
  tenantId: string,
  resource: ConfigResource,
  fn: (variables: V) => Promise<Saved>,
  success: string,
) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: (res) => {
      if (res.status_code < 400) {
        toast.success(success);
        queryClient.invalidateQueries({
          queryKey: ["config-resource", tenantId, resource],
        });
      } else {
        toast.error(res.message || "Thao tác thất bại");
      }
    },
    onError: (error: any) =>
      toast.error(error?.response?.data?.message || "Thao tác thất bại"),
  });
};

export const useCreateConfigItem = (
  tenantId: string,
  resource: ConfigResource,
) =>
  useConfigMutation(
    tenantId,
    resource,
    (payload: Record<string, unknown>) =>
      createConfigItem(tenantId, resource, payload),
    "Đã lưu",
  );

export const useUpdateConfigItem = (
  tenantId: string,
  resource: ConfigResource,
) =>
  useConfigMutation(
    tenantId,
    resource,
    ({
      id,
      payload,
    }: {
      id: number | string;
      payload: Record<string, unknown>;
    }) => updateConfigItem(tenantId, resource, id, payload),
    "Đã cập nhật",
  );

export const useDeleteConfigItem = (
  tenantId: string,
  resource: ConfigResource,
) =>
  useConfigMutation(
    tenantId,
    resource,
    (id: number | string) => deleteConfigItem(tenantId, resource, id),
    "Đã xóa",
  );
