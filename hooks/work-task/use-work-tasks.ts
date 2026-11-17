import { tr } from "@/lib/i18n/translate";
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { toast } from "sonner";
import {
  type ListWorkTasksParams,
  type WorkTaskCalendarParams,
  type WorkTaskCreate,
  type WorkTaskUpdate,
  workTaskService,
} from "@/services/work-task/service";

export const WORK_TASKS_KEY = ["work-tasks"] as const;
/** Màn hình "Hôm nay" cũng đếm công việc, nên đổi việc thì làm mới nó */
export const DASHBOARD_TODAY_KEY = ["dashboard-today"] as const;

export function useWorkTasks(
  params: ListWorkTasksParams,
  options?: { enabled?: boolean },
) {
  return useQuery({
    queryKey: [...WORK_TASKS_KEY, params],
    queryFn: () => workTaskService.list(params),
    placeholderData: keepPreviousData,
    // Bot tạo việc ở nền: tự làm mới để nhân viên thấy việc mới mà không phải tải lại trang
    refetchInterval: 60_000,
    enabled: options?.enabled,
  });
}

export function useWorkTaskCalendar(params: WorkTaskCalendarParams) {
  return useQuery({
    queryKey: [...WORK_TASKS_KEY, "calendar", params],
    queryFn: () => workTaskService.calendar(params),
    placeholderData: keepPreviousData,
    refetchInterval: 60_000,
  });
}

export function useTaskAssignees() {
  return useQuery({
    queryKey: ["work-tasks", "assignees"],
    queryFn: workTaskService.assignees,
    staleTime: 5 * 60_000,
  });
}

function errorText(error: unknown, fallback: string) {
  return error instanceof Error &&
    error.message &&
    !error.message.startsWith("Request failed")
    ? error.message
    : fallback;
}

export function useCreateWorkTask() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: WorkTaskCreate) => workTaskService.create(payload),
    onSuccess: () => {
      toast.success(tr("Đã tạo công việc"));
      void queryClient.invalidateQueries({ queryKey: WORK_TASKS_KEY });
      void queryClient.invalidateQueries({ queryKey: DASHBOARD_TODAY_KEY });
    },
    onError: (error) =>
      toast.error(
        errorText(error, "Chưa tạo được công việc. Bạn thử lại nhé."),
      ),
  });
}

export function useUpdateWorkTask() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: WorkTaskUpdate }) =>
      workTaskService.update(id, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: WORK_TASKS_KEY });
      void queryClient.invalidateQueries({ queryKey: DASHBOARD_TODAY_KEY });
    },
    onError: (error) =>
      toast.error(
        errorText(error, "Chưa lưu được công việc. Bạn thử lại nhé."),
      ),
  });
}

export function useClaimWorkTask() {
  const queryClient = useQueryClient();
  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: WORK_TASKS_KEY });
    void queryClient.invalidateQueries({ queryKey: DASHBOARD_TODAY_KEY });
  };
  return useMutation({
    mutationFn: (id: string) => workTaskService.claim(id),
    onSuccess: () => {
      toast.success(tr("Bạn đã nhận việc này"));
      refresh();
    },
    onError: (error) => {
      toast.error(errorText(error, "Chưa nhận được việc. Bạn thử lại nhé."));
      // Thường là người khác vừa nhận: tải lại để danh sách đúng với thực tế
      refresh();
    },
  });
}
