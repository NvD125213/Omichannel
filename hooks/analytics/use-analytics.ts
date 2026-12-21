import {
  keepPreviousData,
  useMutation,
  useQuery,
  type UseQueryResult,
} from "@tanstack/react-query";
import { toast } from "sonner";
import {
  exportAnalyticsReport,
  getAnalyticsReport,
  type AnalyticsKind,
  type AnalyticsRange,
  type AnalyticsReportMap,
} from "@/services/analytics/service";

const FILE_NAMES: Record<AnalyticsKind, string> = {
  executive: "tong-quan-dieu-hanh",
  tickets: "bao-cao-ticket",
  calls: "bao-cao-cuoc-goi",
  customers: "bao-cao-khach-hang",
  agents: "bang-diem-nhan-vien",
  ai: "bao-cao-ai-chatbot",
  chat_queue: "bao-cao-chia-chat",
  zalo: "bao-cao-zbs-zcc",
};

/** Giữ số liệu cũ trên màn hình khi đổi khoảng ngày để khung không nhảy. */
export const useAnalyticsReport = <K extends AnalyticsKind>(
  kind: K,
  range: AnalyticsRange,
  enabled = true,
) =>
  useQuery({
    queryKey: ["analytics", kind, range],
    queryFn: () => getAnalyticsReport(kind, range),
    enabled,
    placeholderData: keepPreviousData,
    staleTime: 30_000,
    retry: false,
    // Trang báo cáo tự hiển thị lỗi kèm nút thử lại, không cần thông báo chung
    meta: { silent: true },
  }) as UseQueryResult<AnalyticsReportMap[K], Error>;

export const useExportAnalytics = (kind: AnalyticsKind) =>
  useMutation({
    mutationFn: (range: AnalyticsRange) => exportAnalyticsReport(kind, range),
    onSuccess: (blob) => {
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${FILE_NAMES[kind]}.xlsx`;
      link.click();
      URL.revokeObjectURL(url);
    },
    onError: (error: Error) => {
      toast.error(error.message || "Không xuất được báo cáo");
    },
  });
