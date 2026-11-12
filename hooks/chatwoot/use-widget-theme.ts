import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  getWidgetTheme,
  resetWidgetTheme,
  saveWidgetTheme,
  type WidgetTheme,
} from "@/services/chatwoot/widget-theme";

const key = (tenantId: string, inboxId: string) => [
  "widget-theme",
  tenantId,
  inboxId,
];

export const useWidgetTheme = (tenantId: string, inboxId: string) =>
  useQuery({
    queryKey: key(tenantId, inboxId),
    queryFn: () => getWidgetTheme(tenantId, inboxId),
    enabled: !!tenantId && !!inboxId,
    staleTime: 0,
  });

const useThemeMutation = <V>(
  tenantId: string,
  inboxId: string,
  fn: (
    variables: V,
  ) => Promise<{ status_code: number; message: string; data: unknown }>,
  success: string,
) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: (res) => {
      if (res.status_code < 400) {
        toast.success(success);
        queryClient.invalidateQueries({ queryKey: key(tenantId, inboxId) });
      } else {
        toast.error(res.message || "Không lưu được giao diện");
      }
    },
    onError: (error: any) => {
      const detail = error?.response?.data?.detail;
      const first = Array.isArray(detail) ? detail[0]?.msg : null;
      toast.error(
        first || error?.response?.data?.message || "Không lưu được giao diện",
      );
    },
  });
};

export const useSaveWidgetTheme = (tenantId: string, inboxId: string) =>
  useThemeMutation(
    tenantId,
    inboxId,
    (theme: WidgetTheme) => saveWidgetTheme(tenantId, inboxId, theme),
    "Đã lưu. Các website đã nhúng sẽ cập nhật trong vòng 1 phút.",
  );

export const useResetWidgetTheme = (tenantId: string, inboxId: string) =>
  useThemeMutation(
    tenantId,
    inboxId,
    () => resetWidgetTheme(tenantId, inboxId),
    "Đã khôi phục giao diện mặc định",
  );
