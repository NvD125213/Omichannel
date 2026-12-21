import { useMutation, useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  exportOperationsReport,
  getOperationsReport,
  type OperationsReportParams,
} from "@/services/ticket/ticket-reports/services";

export const useOperationsReport = (
  params: OperationsReportParams,
  enabled: boolean,
) =>
  useQuery({
    queryKey: ["operations-report", params],
    queryFn: () => getOperationsReport(params),
    enabled,
  });

export const useExportOperationsReport = () =>
  useMutation({
    mutationFn: exportOperationsReport,
    onSuccess: (blob) => {
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "bao-cao-van-hanh.xlsx";
      link.click();
      URL.revokeObjectURL(url);
    },
    onError: (error: Error) => {
      toast.error(error.message || "Không xuất được báo cáo");
    },
  });
