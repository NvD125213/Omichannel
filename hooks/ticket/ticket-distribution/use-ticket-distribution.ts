import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { toastApiMutation } from "@/lib/toast-api-mutation";
import {
  getTicketDistribution,
  updateTicketDistribution,
} from "@/services/ticket/ticket-distribution/services";

const QUERY_KEY = ["ticket-distribution"];

export const useTicketDistribution = () =>
  useQuery({
    queryKey: QUERY_KEY,
    queryFn: getTicketDistribution,
    select: (res) => res.data,
  });

export const useUpdateTicketDistribution = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: updateTicketDistribution,
    onSuccess: (response) => {
      toastApiMutation(
        response,
        "Đã lưu cấu hình",
        "Không lưu được cấu hình phân phối",
      );
      queryClient.invalidateQueries({ queryKey: QUERY_KEY });
    },
    onError: (error: any) => {
      toast.error(
        error?.response?.data?.message || "Không lưu được cấu hình phân phối",
      );
    },
  });
};
