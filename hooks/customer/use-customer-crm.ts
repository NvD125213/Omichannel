import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { toastApiMutation } from "@/lib/toast-api-mutation";
import {
  customerCrmService,
  type ConvertLeadRequest,
  type CustomerLinkResult,
  type ExportCustomersParams,
  type GetCustomerProfileParams,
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

export const useAddCustomerNote = (id: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (content: string) => customerCrmService.addNote(id, content),
    onSuccess: (res) => {
      toastApiMutation(res, "Đã thêm ghi chú", "Không thêm được ghi chú");
      queryClient.invalidateQueries({ queryKey: ["customer-profile", id] });
    },
    onError: (error) =>
      toast.error(errorMessage(error, "Không thêm được ghi chú")),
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
