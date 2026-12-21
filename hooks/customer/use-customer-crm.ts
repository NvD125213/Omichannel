import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { toastApiMutation } from "@/lib/toast-api-mutation";
import {
  customerCrmService,
  type ConvertLeadRequest,
  type CustomerLinkResult,
  type ExportCustomersParams,
  type GetCustomerProfileParams,
  type NewCustomerNote,
  type UpdateConversationMemoryRequest,
} from "@/services/customer/crm-service";
import type { ApiResponse } from "@/services/customer/service";

function errorMessage(error: unknown, fallback: string) {
  const response = (error as { response?: { data?: { message?: string } } })
    ?.response;
  return response?.data?.message || (error as Error)?.message || fallback;
}

/** Có `candidates` thì giao diện mở hộp chọn khách, không báo lỗi. */
export function needsCustomerChoice(res: ApiResponse<CustomerLinkResult>) {
  return res.status_code === 409 && !!res.data?.candidates?.length;
}

export const useCustomerProfile = (
  id: string,
  params: GetCustomerProfileParams,
) =>
  useQuery({
    queryKey: ["customer-profile", id, params],
    queryFn: () => customerCrmService.getProfile(id, params),
    enabled: !!id,
    placeholderData: (previousData) => previousData,
  });

export const useCustomerTimeline = (
  id: string,
  params: GetCustomerProfileParams,
  enabled = true,
) =>
  useQuery({
    queryKey: ["customer-timeline", id, params],
    queryFn: () => customerCrmService.getTimeline(id, params),
    enabled: enabled && !!id,
    placeholderData: (previousData) => previousData,
  });

/** Ghi chú xuất hiện ở hồ sơ, danh sách ghi chú, thông tin nhanh và popup cuộc gọi. */
function invalidateCustomerNotes(
  queryClient: ReturnType<typeof useQueryClient>,
  id: string,
) {
  for (const key of [
    "customer-profile",
    "customer-timeline",
    "customer-notes",
    "customer-snapshot",
  ]) {
    queryClient.invalidateQueries({ queryKey: [key, id] });
  }
  queryClient.invalidateQueries({ queryKey: ["call-context"] });
}

export const useCustomerSnapshot = (
  id: string | null | undefined,
  enabled = true,
) =>
  useQuery({
    queryKey: ["customer-snapshot", id],
    queryFn: () => customerCrmService.getSnapshot(id ?? ""),
    enabled: enabled && !!id,
    select: (res) => (res.status_code < 400 ? res.data : null),
  });

export const useCustomerNotes = (
  id: string,
  params: { page?: number; page_size?: number; search?: string },
) =>
  useQuery({
    queryKey: ["customer-notes", id, params],
    queryFn: () => customerCrmService.getNotes(id, params),
    enabled: !!id,
    placeholderData: (previousData) => previousData,
  });

/** Nhận chuỗi nội dung hoặc đối tượng kèm cuộc gọi/ticket đang xử lý. */
export const useAddCustomerNote = (id: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: string | NewCustomerNote) =>
      customerCrmService.addNote(
        id,
        typeof input === "string" ? { content: input } : input,
      ),
    onSuccess: (res) => {
      toastApiMutation(res, "Đã thêm ghi chú", "Không thêm được ghi chú");
      invalidateCustomerNotes(queryClient, id);
    },
    onError: (error) =>
      toast.error(errorMessage(error, "Không thêm được ghi chú")),
  });
};

export const useUpdateCustomerNote = (id: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      noteId,
      ...data
    }: {
      noteId: string;
      content?: string;
      is_pinned?: boolean;
    }) => customerCrmService.updateNote(id, noteId, data),
    onSuccess: (res) => {
      toastApiMutation(
        res,
        "Đã cập nhật ghi chú",
        "Không cập nhật được ghi chú",
      );
      invalidateCustomerNotes(queryClient, id);
    },
    onError: (error) =>
      toast.error(errorMessage(error, "Không cập nhật được ghi chú")),
  });
};

export const useDeleteCustomerNote = (id: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (noteId: string) => customerCrmService.deleteNote(id, noteId),
    onSuccess: (res) => {
      toastApiMutation(res, "Đã xóa ghi chú", "Không xóa được ghi chú");
      invalidateCustomerNotes(queryClient, id);
    },
    onError: (error) =>
      toast.error(errorMessage(error, "Không xóa được ghi chú")),
  });
};

export const useConversationCustomer = (
  conversationId: number | null,
  tenantId: string | undefined,
  enabled: boolean,
) =>
  useQuery({
    queryKey: ["conversation-customer", conversationId, tenantId],
    queryFn: () =>
      customerCrmService.getConversationCustomer(conversationId ?? 0, tenantId),
    enabled: enabled && conversationId !== null,
  });

export const useConversationMemory = (
  conversationId: number | null,
  tenantId: string | undefined,
  enabled: boolean,
) =>
  useQuery({
    queryKey: ["conversation-memory", conversationId, tenantId],
    queryFn: () =>
      customerCrmService.getConversationMemory(conversationId ?? 0, tenantId),
    enabled: enabled && conversationId !== null,
  });

export const useUpdateConversationMemory = (
  conversationId: number,
  tenantId: string | undefined,
) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (
      data: Omit<
        UpdateConversationMemoryRequest,
        "conversation_id" | "tenant_id"
      >,
    ) =>
      customerCrmService.updateConversationMemory({
        conversation_id: conversationId,
        tenant_id: tenantId,
        ...data,
      }),
    onSuccess: (res) => {
      if (
        toastApiMutation(
          res,
          "Đã cập nhật trí nhớ về khách",
          "Không cập nhật được trí nhớ",
        )
      ) {
        queryClient.setQueryData(
          ["conversation-memory", conversationId, tenantId],
          res,
        );
      }
    },
    onError: (error) =>
      toast.error(errorMessage(error, "Không cập nhật được trí nhớ")),
  });
};

export const useClearConversationMemory = (
  conversationId: number,
  tenantId: string | undefined,
) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () =>
      customerCrmService.clearConversationMemory(conversationId, tenantId),
    onSuccess: (res) => {
      if (
        toastApiMutation(
          res,
          "Đã xóa trí nhớ về khách",
          "Không xóa được trí nhớ",
        )
      ) {
        queryClient.invalidateQueries({
          queryKey: ["conversation-memory", conversationId, tenantId],
        });
      }
    },
    onError: (error) =>
      toast.error(errorMessage(error, "Không xóa được trí nhớ")),
  });
};

export const useCreateCustomerFromConversation = (conversationId: number) => {
  const queryClient = useQueryClient();
  const fallback = "Không tạo được khách hàng";
  return useMutation({
    mutationFn: (data: { customer_id?: string; tenant_id?: string }) =>
      customerCrmService.createFromConversation({
        conversation_id: conversationId,
        ...data,
      }),
    onSuccess: (res) => {
      if (!needsCustomerChoice(res)) {
        toastApiMutation(res, "Đã gắn khách hàng", fallback);
      }
      queryClient.invalidateQueries({
        queryKey: ["conversation-customer", conversationId],
      });
      queryClient.invalidateQueries({ queryKey: ["customers"] });
    },
    onError: (error) => toast.error(errorMessage(error, fallback)),
  });
};

export const useConvertLead = () => {
  const queryClient = useQueryClient();
  const fallback = "Không chuyển được lead";
  return useMutation({
    mutationFn: (data: ConvertLeadRequest) =>
      customerCrmService.convertLead(data),
    onSuccess: (res) => {
      if (!needsCustomerChoice(res)) {
        toastApiMutation(res, "Đã chuyển lead thành khách hàng", fallback);
      }
      queryClient.invalidateQueries({ queryKey: ["customers"] });
      queryClient.invalidateQueries({ queryKey: ["customer-provided-info"] });
    },
    onError: (error) => toast.error(errorMessage(error, fallback)),
  });
};

export const useCustomerDuplicates = (
  params: { page?: number; page_size?: number },
  enabled: boolean,
) =>
  useQuery({
    queryKey: ["customer-duplicates", params],
    queryFn: () => customerCrmService.getDuplicates(params),
    enabled,
  });

export const useMergePreview = (targetId: string, sourceIds: string[]) =>
  useQuery({
    queryKey: ["customer-merge-preview", targetId, sourceIds],
    queryFn: () => customerCrmService.previewMerge(targetId, sourceIds),
    enabled: !!targetId && sourceIds.length > 0,
  });

export const useMergeCustomers = () => {
  const queryClient = useQueryClient();
  const fallback = "Không gộp được khách hàng";
  return useMutation({
    mutationFn: ({
      targetId,
      sourceIds,
    }: {
      targetId: string;
      sourceIds: string[];
    }) => customerCrmService.merge(targetId, sourceIds),
    onSuccess: (res) => {
      toastApiMutation(res, "Đã gộp khách hàng", fallback);
      queryClient.invalidateQueries({ queryKey: ["customers"] });
      queryClient.invalidateQueries({ queryKey: ["customer-duplicates"] });
      queryClient.invalidateQueries({ queryKey: ["customer-profile"] });
    },
    onError: (error) => toast.error(errorMessage(error, fallback)),
  });
};

export const useImportCustomers = () => {
  const queryClient = useQueryClient();
  const fallback = "Không nhập được file";
  return useMutation({
    mutationFn: (file: File) => customerCrmService.importCustomers(file),
    onSuccess: (res) => {
      toastApiMutation(res, "Đã nhập khách hàng", fallback);
      queryClient.invalidateQueries({ queryKey: ["customers"] });
    },
    onError: (error) => toast.error(errorMessage(error, fallback)),
  });
};

export const useExportCustomers = () =>
  useMutation({
    mutationFn: (params: ExportCustomersParams) =>
      customerCrmService.exportCustomers(params),
    onError: (error) =>
      toast.error(errorMessage(error, "Không xuất được file")),
  });

export const useDownloadCustomerTemplate = () =>
  useMutation({
    mutationFn: () => customerCrmService.downloadTemplate(),
    onError: (error) =>
      toast.error(errorMessage(error, "Không tải được file mẫu")),
  });
