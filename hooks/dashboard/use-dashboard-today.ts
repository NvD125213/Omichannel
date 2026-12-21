import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { DASHBOARD_TODAY_KEY } from "@/hooks/work-task/use-work-tasks";
import { dashboardService } from "@/services/dashboard/service";

export function useDashboardToday(scope: "mine" | "team") {
  return useQuery({
    queryKey: [...DASHBOARD_TODAY_KEY, scope],
    queryFn: () => dashboardService.today(scope),
    placeholderData: keepPreviousData,
    // Khách chờ và việc đến hạn thay đổi liên tục: tự làm mới, và làm mới ngay khi có thông báo qua socket
    refetchInterval: 60_000,
    staleTime: 15_000,
    retry: 1,
  });
}
