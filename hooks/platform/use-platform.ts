import { tr } from "@/lib/i18n/translate";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { toastApiMutation } from "@/lib/toast-api-mutation";
import { enterTenantView } from "@/lib/tenant-view";
import {
  platformService,
  type PlatformTenantSettings,
} from "@/services/platform/service";

const QUERY_KEY = "platform-tenants";

export const usePlatformTenants = () =>
  useQuery({
    queryKey: [QUERY_KEY],
    queryFn: platformService.listTenants,
    select: (res) => res.data,
  });

export const usePlatformTenant = (tenantId: string) =>
  useQuery({
    queryKey: [QUERY_KEY, tenantId],
    queryFn: () => platformService.getTenant(tenantId),
    enabled: !!tenantId,
    select: (res) => res.data,
  });

function usePlatformMutation<TVariables>(
  mutationFn: (variables: TVariables) => Promise<unknown>,
  error: string,
) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn,
    onSuccess: (response) => {
      toastApiMutation(response, "Đã cập nhật", error);
      queryClient.invalidateQueries({ queryKey: [QUERY_KEY] });
    },
    onError: (failure: { response?: { data?: { message?: string } } }) => {
      toast.error(failure?.response?.data?.message || error);
    },
  });
}

export const useUpdateTenantSettings = (tenantId: string) =>
  usePlatformMutation(
    (data: PlatformTenantSettings) =>
      platformService.updateSettings(tenantId, data),
    "Không lưu được cấu hình",
  );

export const useUpdateTenantStatus = (tenantId: string) =>
  usePlatformMutation(
    (isActive: boolean) => platformService.updateStatus(tenantId, isActive),
    "Không đổi được trạng thái tenant",
  );

export const useConnectTenantWebhook = (tenantId: string) =>
  usePlatformMutation(
    () => platformService.connectWebhook(tenantId),
    "Không kết nối được webhook",
  );

export const useCreateTenantAdmin = (tenantId: string) =>
  usePlatformMutation(
    (data: {
      username: string;
      email: string;
      password: string;
      fullname?: string;
    }) => platformService.createTenantAdmin(tenantId, data),
    "Không tạo được tài khoản quản trị",
  );

export const useEnterTenantView = () =>
  useMutation({
    mutationFn: async (tenant: { id: string; name: string }) => {
      await platformService.startView(tenant.id);
      return tenant;
    },
    onSuccess: enterTenantView,
    onError: () => {
      toast.error(tr("Không chuyển được sang tenant này"));
    },
  });
