import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  createZaloPersonal,
  deleteZaloPersonal,
  listZaloPersonal,
  reconnectZaloPersonal,
} from "@/services/chatwoot/zalo-personal";

export const zaloPersonalListKey = (tenantId: string) => [
  "zalo-personal",
  tenantId,
];

export const useZaloPersonalList = (tenantId: string, enabled: boolean) =>
  useQuery({
    queryKey: zaloPersonalListKey(tenantId),
    queryFn: () => listZaloPersonal(tenantId),
    enabled: !!tenantId && enabled,
    staleTime: 10 * 1000,
    // Trạng thái phiên đổi ở phía Zalo, không có sự kiện đẩy về trang này
    refetchInterval: 30 * 1000,
    select: (res) => ({
      items: Array.isArray(res.data) ? res.data : [],
      error: res.status_code >= 400 ? res.message : null,
    }),
  });

const useZaloPersonalMutation = <
  V,
  R extends { status_code: number; message: string },
>(
  tenantId: string,
  fn: (variables: V) => Promise<R>,
  showSuccess = true,
) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: (res) => {
      if (res.status_code < 400) {
        if (showSuccess) toast.success(res.message);
        queryClient.invalidateQueries({
          queryKey: zaloPersonalListKey(tenantId),
        });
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

export const useCreateZaloPersonal = (tenantId: string) =>
  useZaloPersonalMutation(
    tenantId,
    (name: string) => createZaloPersonal(tenantId, name),
    false,
  );

export const useReconnectZaloPersonal = (tenantId: string) =>
  useZaloPersonalMutation(tenantId, (id: string) =>
    reconnectZaloPersonal(tenantId, id),
  );

export const useDeleteZaloPersonal = (tenantId: string) =>
  useZaloPersonalMutation(
    tenantId,
    ({ id, deleteInbox }: { id: string; deleteInbox: boolean }) =>
      deleteZaloPersonal(tenantId, id, deleteInbox),
  );
