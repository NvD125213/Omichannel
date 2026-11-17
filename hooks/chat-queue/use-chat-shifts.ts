import { tr } from "@/lib/i18n/translate";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  type ShiftPayload,
  chatQueueService,
} from "@/services/chat-queue/service";

export const SHIFTS_KEY = ["chat-shifts"] as const;

/** Lịch trực trong khoảng ngày (YYYY-MM-DD), kèm ngoại lệ và người đang trực lúc này. Làm mới mỗi phút để "đang trực" luôn đúng. */
export function useRoster(from: string, to: string) {
  return useQuery({
    queryKey: [...SHIFTS_KEY, from, to],
    queryFn: () => chatQueueService.roster(from, to),
    staleTime: 20_000,
    refetchInterval: 60_000,
    retry: false,
  });
}

function errorText(error: unknown, fallback: string) {
  return error instanceof Error &&
    error.message &&
    !error.message.startsWith("Request failed")
    ? error.message
    : fallback;
}

function useRefresh() {
  const queryClient = useQueryClient();
  return () => {
    void queryClient.invalidateQueries({ queryKey: SHIFTS_KEY });
    void queryClient.invalidateQueries({ queryKey: ["chat-presence"] });
  };
}

export function useSaveShift() {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string | null;
      payload: ShiftPayload;
    }) =>
      id
        ? chatQueueService.updateShift(id, payload)
        : chatQueueService.createShift(payload),
    onSuccess: () => {
      toast.success(tr("Đã lưu ca trực"));
      refresh();
    },
    onError: (error) =>
      toast.error(errorText(error, "Chưa lưu được ca trực. Bạn thử lại nhé.")),
  });
}

export function useDeleteShift() {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: (id: string) => chatQueueService.deleteShift(id),
    onSuccess: () => {
      toast.success(tr("Đã xóa ca trực"));
      refresh();
    },
    onError: (error) => toast.error(errorText(error, "Chưa xóa được ca trực.")),
  });
}

export function useAddOverride() {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: chatQueueService.addOverride,
    onSuccess: () => {
      toast.success(tr("Đã thêm ngoại lệ"));
      refresh();
    },
    onError: (error) =>
      toast.error(errorText(error, "Chưa thêm được ngoại lệ.")),
  });
}

export function useDeleteOverride() {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: (id: string) => chatQueueService.deleteOverride(id),
    onSuccess: refresh,
    onError: (error) =>
      toast.error(errorText(error, "Chưa xóa được ngoại lệ.")),
  });
}
