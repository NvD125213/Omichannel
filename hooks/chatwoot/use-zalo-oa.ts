import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  authorizeZaloOa,
  createZaloOa,
  deleteZaloOa,
  getZaloOaSetup,
  listZaloOa,
} from "@/services/chatwoot/zalo-oa";

const listKey = (tenantId: string) => ["zalo-oa", tenantId];

export const useZaloOaSetup = (tenantId: string) =>
  useQuery({
    queryKey: ["zalo-oa-setup", tenantId],
    queryFn: () => getZaloOaSetup(tenantId),
    enabled: !!tenantId,
    staleTime: 10 * 60 * 1000,
    select: (res) => res.data,
  });

export const useZaloOaList = (tenantId: string) =>
  useQuery({
    queryKey: listKey(tenantId),
    queryFn: () => listZaloOa(tenantId),
    enabled: !!tenantId,
    staleTime: 15 * 1000,
    select: (res) => ({
      items: res.data?.items ?? [],
      error: res.status_code >= 400 ? res.message : null,
    }),
  });

const useZaloMutation = <V>(
  tenantId: string,
  fn: (variables: V) => Promise<{ status_code: number; message: string }>,
  successMessage?: string,
) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: (res) => {
      if (res.status_code < 400) {
        if (successMessage) toast.success(successMessage);
        queryClient.invalidateQueries({ queryKey: listKey(tenantId) });
        queryClient.invalidateQueries({
          queryKey: ["omni-chatwoot", "tenant", tenantId],
        });
      } else {
        toast.error(res.message || "Thao tác thất bại");
      }
    },
    onError: (error: any) =>
      toast.error(error?.response?.data?.message || "Thao tác thất bại"),
  });
};

export const useCreateZaloOa = (tenantId: string) =>
  useZaloMutation(
    tenantId,
    (payload: { name: string; app_id: string; secret_key: string }) =>
      createZaloOa(tenantId, payload),
  );

export const useAuthorizeZaloOa = (tenantId: string) =>
  useZaloMutation(tenantId, (id: string) => authorizeZaloOa(tenantId, id));

export const useDeleteZaloOa = (tenantId: string) =>
  useZaloMutation(
    tenantId,
    ({ id, deleteInbox }: { id: string; deleteInbox: boolean }) =>
      deleteZaloOa(tenantId, id, deleteInbox),
    "Đã xóa kết nối Zalo OA",
  );
