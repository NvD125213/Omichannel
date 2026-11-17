import { tr, asText } from "@/lib/i18n/translate";
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { toast } from "sonner";
import {
  DASHBOARD_TODAY_KEY,
  WORK_TASKS_KEY,
} from "@/hooks/work-task/use-work-tasks";
import {
  type CareCustomerUpdate,
  type CareRuleCreate,
  type CareSettingsUpdate,
  type HealthRule,
  type ListCareCustomersParams,
  type ListOccasionsParams,
  type OccasionPayload,
  customerCareService,
} from "@/services/customer-care/service";

export const CUSTOMER_CARE_KEY = ["customer-care"] as const;

function errorText(error: unknown, fallback: string) {
  return error instanceof Error &&
    error.message &&
    !error.message.startsWith("Request failed")
    ? error.message
    : fallback;
}

export function useCareSettings(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: [...CUSTOMER_CARE_KEY, "settings"],
    queryFn: customerCareService.settings,
    staleTime: 5 * 60_000,
    enabled: options?.enabled,
  });
}

export function useCareRules() {
  return useQuery({
    queryKey: [...CUSTOMER_CARE_KEY, "rules"],
    queryFn: customerCareService.rules,
  });
}

export function useHealthRules(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: [...CUSTOMER_CARE_KEY, "health-rules"],
    queryFn: customerCareService.healthRules,
    enabled: options?.enabled,
  });
}

export function usePreviewHealthRules() {
  return useMutation({
    mutationFn: (rules: HealthRule[]) =>
      customerCareService.previewHealthRules(rules),
    onError: (error) =>
      toast.error(errorText(error, "Chưa xem thử được. Bạn thử lại nhé.")),
  });
}

export function useSaveHealthRules() {
  const invalidate = useInvalidateCare();
  return useMutation({
    mutationFn: (rules: HealthRule[]) =>
      customerCareService.saveHealthRules(rules),
    onSuccess: () => {
      toast.success(
        tr("Đã lưu quy tắc. Tình trạng khách được tính lại trong vài phút."),
      );
      invalidate();
    },
    onError: (error) =>
      toast.error(errorText(error, "Chưa lưu được quy tắc. Bạn thử lại nhé.")),
  });
}

export function useResetHealthRules() {
  const invalidate = useInvalidateCare();
  return useMutation({
    mutationFn: () => customerCareService.resetHealthRules(),
    onSuccess: () => {
      toast.success(tr("Đã quay về bộ quy tắc mặc định"));
      invalidate();
    },
    onError: (error) =>
      toast.error(errorText(error, "Chưa đặt lại được. Bạn thử lại nhé.")),
  });
}

export function useCareGroups(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: [...CUSTOMER_CARE_KEY, "groups"],
    queryFn: customerCareService.groups,
    staleTime: 60_000,
    enabled: options?.enabled,
  });
}

export function useCareCustomers(params: ListCareCustomersParams) {
  return useQuery({
    queryKey: [...CUSTOMER_CARE_KEY, "customers", params],
    queryFn: () => customerCareService.customers(params),
    placeholderData: keepPreviousData,
    // Mốc liên hệ đổi ở nền mỗi khi khách nhắn hoặc gọi
    refetchInterval: 60_000,
  });
}

export function useCareCard(customerId: string | undefined) {
  return useQuery({
    queryKey: [...CUSTOMER_CARE_KEY, "card", customerId],
    queryFn: () => customerCareService.card(customerId as string),
    enabled: Boolean(customerId),
  });
}

/** Mọi thay đổi ở đây đều có thể đổi hạn chăm sóc và việc của nhóm, nên làm mới cả hai phía. */
function useInvalidateCare() {
  const queryClient = useQueryClient();
  return () => {
    void queryClient.invalidateQueries({ queryKey: CUSTOMER_CARE_KEY });
    void queryClient.invalidateQueries({ queryKey: WORK_TASKS_KEY });
    void queryClient.invalidateQueries({ queryKey: DASHBOARD_TODAY_KEY });
  };
}

export function useUpdateCareSettings() {
  const invalidate = useInvalidateCare();
  return useMutation({
    mutationFn: (payload: CareSettingsUpdate) =>
      customerCareService.updateSettings(payload),
    onSuccess: () => {
      toast.success(tr("Đã lưu cài đặt"));
      invalidate();
    },
    onError: (error) =>
      toast.error(errorText(error, "Chưa lưu được cài đặt. Bạn thử lại nhé.")),
  });
}

function rescheduledText(count: number | undefined) {
  return count
    ? tr(" Đã tính lại hạn cho {count} khách.", { count: asText(count) })
    : "";
}

export function useCreateCareRule() {
  const invalidate = useInvalidateCare();
  return useMutation({
    mutationFn: (payload: CareRuleCreate) =>
      customerCareService.createRule(payload),
    onSuccess: (rule) => {
      toast.success(
        tr("Đã tạo quy tắc.{v0}", {
          v0: asText(rescheduledText(rule.customers_rescheduled)),
        }),
      );
      invalidate();
    },
    onError: (error) =>
      toast.error(errorText(error, "Chưa tạo được quy tắc. Bạn thử lại nhé.")),
  });
}

export function useUpdateCareRule() {
  const invalidate = useInvalidateCare();
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: Parameters<typeof customerCareService.updateRule>[1];
    }) => customerCareService.updateRule(id, payload),
    onSuccess: (rule) => {
      toast.success(
        tr("Đã lưu quy tắc.{v0}", {
          v0: asText(rescheduledText(rule.customers_rescheduled)),
        }),
      );
      invalidate();
    },
    onError: (error) =>
      toast.error(errorText(error, "Chưa lưu được quy tắc. Bạn thử lại nhé.")),
  });
}

export function useDeleteCareRule() {
  const invalidate = useInvalidateCare();
  return useMutation({
    mutationFn: (id: string) => customerCareService.deleteRule(id),
    onSuccess: (result) => {
      toast.success(
        tr("Đã xóa quy tắc.{v0}", {
          v0: asText(rescheduledText(result.customers_rescheduled)),
        }),
      );
      invalidate();
    },
    onError: (error) =>
      toast.error(errorText(error, "Chưa xóa được quy tắc. Bạn thử lại nhé.")),
  });
}

export function useUpdateCareGroup() {
  const invalidate = useInvalidateCare();
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: { leader_id?: string | null; deputy_id?: string | null };
    }) => customerCareService.updateGroup(id, payload),
    onSuccess: () => {
      toast.success(tr("Đã lưu nhóm"));
      invalidate();
    },
    onError: (error) =>
      toast.error(errorText(error, "Chưa lưu được nhóm. Bạn thử lại nhé.")),
  });
}

export function useUpdateCareCustomer() {
  const invalidate = useInvalidateCare();
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: CareCustomerUpdate;
    }) => customerCareService.updateCustomer(id, payload),
    onSuccess: () => invalidate(),
    onError: (error) =>
      toast.error(errorText(error, "Chưa lưu được. Bạn thử lại nhé.")),
  });
}

export function useCareOccasions(
  params: ListOccasionsParams,
  options?: { enabled?: boolean },
) {
  return useQuery({
    queryKey: [...CUSTOMER_CARE_KEY, "occasions", params],
    queryFn: () => customerCareService.occasions(params),
    placeholderData: keepPreviousData,
    staleTime: 60_000,
    enabled: options?.enabled,
  });
}

/** Thêm (không có `id`) hoặc sửa một dịp chăm sóc */
export function useSaveOccasion(customerId: string) {
  const invalidate = useInvalidateCare();
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id?: string;
      payload: OccasionPayload;
    }) => {
      if (!id) return customerCareService.createOccasion(customerId, payload);
      // Loại dịp không đổi được sau khi tạo
      const changes: Partial<OccasionPayload> = { ...payload };
      delete changes.kind;
      return customerCareService.updateOccasion(id, changes);
    },
    onSuccess: (_data, { id }) => {
      toast.success(id ? "Đã lưu dịp chăm sóc" : "Đã thêm dịp chăm sóc");
      invalidate();
    },
    onError: (error) =>
      toast.error(errorText(error, "Chưa lưu được dịp. Bạn thử lại nhé.")),
  });
}

export function useDeleteOccasion() {
  const invalidate = useInvalidateCare();
  return useMutation({
    mutationFn: (id: string) => customerCareService.deleteOccasion(id),
    onSuccess: () => {
      toast.success(tr("Đã xóa dịp chăm sóc"));
      invalidate();
    },
    onError: (error) =>
      toast.error(errorText(error, "Chưa xóa được dịp. Bạn thử lại nhé.")),
  });
}
