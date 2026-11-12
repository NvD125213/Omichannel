"use client";

import { RefreshCw, TriangleAlert } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { PERMISSIONS } from "@/constants/permission";
import { useAuth } from "@/contexts/auth-context";
import { useDashboardToday } from "@/hooks/dashboard/use-dashboard-today";
import type { TodaySource, TodayTier } from "@/services/dashboard/service";
import { TodayQueue } from "./today-queue";
import {
  AgendaPanel,
  ProgressPanel,
  UnassignedPanel,
  WeekPanel,
  WorkloadPanel,
} from "./today-side";
import { TodayTiles } from "./today-tiles";
import { clock, formatTodayLong, givenName, summarize } from "./today-meta";

const SOURCE_NAMES: Record<TodaySource, string> = {
  tasks: "công việc",
  tickets: "ticket",
  calls: "cuộc gọi",
  conversations: "hội thoại",
  leads: "lead",
};

function LoadingState() {
  return (
    <div
      className="space-y-4"
      aria-busy="true"
      aria-label="Đang tải việc hôm nay"
    >
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <Skeleton key={index} className="h-28 rounded-xl" />
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <Skeleton className="h-96 rounded-xl" />
        <div className="space-y-4">
          <Skeleton className="h-32 rounded-xl" />
          <Skeleton className="h-48 rounded-xl" />
        </div>
      </div>
    </div>
  );
}

/** "Hôm nay" của một nhân viên: biết ngay việc nào gấp, việc nào làm trước. Quản trị viên chuyển được sang cả đội. */
export function TodayDashboard() {
  const { hasPermission } = useAuth();
  const canEditTasks = hasPermission(PERMISSIONS.EDIT_CUSTOMER);
  const [scope, setScope] = useState<"mine" | "team">("mine");
  const [tier, setTier] = useState<TodayTier | null>(null);
  const { data, isLoading, isError, isFetching, refetch, dataUpdatedAt } =
    useDashboardToday(scope);

  if (isLoading) return <LoadingState />;
  if (isError || !data) {
    return (
      <div className="flex flex-col items-center gap-3 py-20 text-center">
        <TriangleAlert className="text-muted-foreground size-8" aria-hidden />
        <p className="text-sm font-medium">Chưa tải được việc hôm nay</p>
        <p className="text-muted-foreground max-w-sm text-xs">
          Kiểm tra kết nối rồi thử lại. Dữ liệu vẫn an toàn.
        </p>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => void refetch()}
        >
          Thử lại
        </Button>
      </div>
    );
  }

  const failed = (Object.keys(data.sources) as TodaySource[]).filter(
    (key) => data.sources[key] === "error",
  );
  const summary = summarize(data.tiers);
  const team = data.scope === "team";
  const name = givenName(data.user.name);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-muted-foreground text-sm">
            {formatTodayLong(data.today)}
          </p>
          <h2 className="text-xl font-semibold tracking-tight sm:text-2xl">
            {team
              ? "Cả đội hôm nay"
              : name
                ? `Xin chào ${name}, hôm nay bạn cần làm`
                : "Hôm nay bạn cần làm"}
          </h2>
          <p
            className="text-muted-foreground mt-0.5 text-sm"
            aria-live="polite"
          >
            {team ? summary.text.replace("Có", "Cả đội có") : summary.text}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {data.can_view_team && (
            <ToggleGroup
              type="single"
              variant="outline"
              size="sm"
              value={scope}
              onValueChange={(value) => {
                if (value === "mine" || value === "team") {
                  setScope(value);
                  setTier(null);
                }
              }}
              aria-label="Phạm vi xem"
            >
              <ToggleGroupItem value="mine" className="px-3">
                Của tôi
              </ToggleGroupItem>
              <ToggleGroupItem value="team" className="px-3">
                Cả đội
              </ToggleGroupItem>
            </ToggleGroup>
          )}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="text-muted-foreground gap-1.5"
            onClick={() => void refetch()}
            title="Làm mới ngay"
          >
            <RefreshCw
              className={isFetching ? "size-3.5 animate-spin" : "size-3.5"}
              aria-hidden
            />
            <span className="tabular-nums">
              Cập nhật {clock(new Date(dataUpdatedAt || data.generated_at))}
            </span>
          </Button>
        </div>
      </div>

      {failed.length > 0 && (
        <div
          className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg px-3 py-2 text-sm"
          style={{
            backgroundColor:
              "color-mix(in oklab, var(--viz-4) 14%, transparent)",
          }}
          role="status"
        >
          <TriangleAlert className="size-4 shrink-0" aria-hidden />
          <span>
            Chưa tải được {failed.map((key) => SOURCE_NAMES[key]).join(", ")},
            số liệu bên dưới có thể thiếu.
          </span>
          <button
            type="button"
            className="text-primary font-medium hover:underline"
            onClick={() => void refetch()}
          >
            Thử lại
          </button>
        </div>
      )}

      <TodayTiles data={data} selected={tier} onSelect={setTier} />

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <TodayQueue
          data={data}
          tier={tier}
          onClearTier={() => setTier(null)}
          canEdit={canEditTasks}
        />
        <aside className="space-y-4" aria-label="Tổng hợp trong ngày">
          <ProgressPanel progress={data.progress} />
          {team && data.workload && <WorkloadPanel rows={data.workload} />}
          {data.unassigned && <UnassignedPanel unassigned={data.unassigned} />}
          {data.agenda && <AgendaPanel agenda={data.agenda} />}
          {data.week && <WeekPanel week={data.week} />}
        </aside>
      </div>
    </div>
  );
}
