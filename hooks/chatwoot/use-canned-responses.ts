import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { toastApiMutation } from "@/lib/toast-api-mutation";
import {
  createCannedResponse,
  deleteCannedResponse,
  listCannedResponses,
  updateCannedResponse,
  type CannedResponsePayload,
} from "@/services/chatwoot/canned-responses";

const queryKey = (tenantId: string) => ["canned-responses", tenantId];

export const useCannedResponses = (tenantId: string, enabled = true) =>
  useQuery({
    queryKey: queryKey(tenantId),
    queryFn: () => listCannedResponses(tenantId),
    enabled: !!tenantId && enabled,
    staleTime: 5 * 60 * 1000,
    select: (res) =>
      Array.isArray(res.data?.messaging) ? res.data.messaging : [],
  });

const useCannedMutation = <TVariables>(
  tenantId: string,
  mutationFn: (variables: TVariables) => Promise<{ status_code: number }>,
  messages: { success: string; error: string },
) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn,
    onSuccess: (response) => {
      toastApiMutation(response, messages.success, messages.error);
      queryClient.invalidateQueries({ queryKey: queryKey(tenantId) });
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || messages.error);
    },
  });
};

export const useCreateCannedResponse = (tenantId: string) =>
  useCannedMutation(
    tenantId,
    (payload: CannedResponsePayload) => createCannedResponse(tenantId, payload),
    {
      success: "Đã tạo câu trả lời mẫu",
      error: "Không tạo được câu trả lời mẫu",
    },
  );

export const useUpdateCannedResponse = (tenantId: string) =>
  useCannedMutation(
    tenantId,
    ({ id, payload }: { id: number; payload: CannedResponsePayload }) =>
      updateCannedResponse(tenantId, id, payload),
    {
      success: "Đã cập nhật câu trả lời mẫu",
      error: "Không cập nhật được câu trả lời mẫu",
    },
  );

export const useDeleteCannedResponse = (tenantId: string) =>
  useCannedMutation(
    tenantId,
    (id: number) => deleteCannedResponse(tenantId, id),
    {
      success: "Đã xóa câu trả lời mẫu",
      error: "Không xóa được câu trả lời mẫu",
    },
  );
