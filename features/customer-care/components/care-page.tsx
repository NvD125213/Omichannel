"use client";

import { Building2, HeartHandshake, Settings2, UserRound } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import {
  NumberParam,
  StringParam,
  useQueryParams,
  withDefault,
} from "use-query-params";
import { EmptyData } from "@/components/empty-data";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PERMISSIONS } from "@/constants/permission";
import { useAuth } from "@/contexts/auth-context";
import {
  useCareCustomers,
  useCareGroups,
  useCareSettings,
  useUpdateCareCustomer,
} from "@/hooks/customer-care/use-customer-care";
import { cn } from "@/lib/utils";
import type {
  CareGroup,
  CareUnit,
  ListCareCustomersParams,
} from "@/services/customer-care/service";
import {
  HealthBadge,
  HealthReasons,
  LastContactText,
  NextCareText,
} from "./care-kit";

type View = "mine" | "issues" | "overdue" | "no_group" | "all";

const VIEWS: {
  key: View;
  label: string;
  count: "mine" | "issues" | "overdue" | "no_group" | "all";
}[] = [
  { key: "mine", label: "Nhóm tôi", count: "mine" },
  { key: "issues", label: "Cần chú ý", count: "issues" },
  { key: "overdue", label: "Quá hạn chăm sóc", count: "overdue" },
  { key: "no_group", label: "Chưa có nhóm", count: "no_group" },
  { key: "all", label: "Tất cả", count: "all" },
];

const NONE = "__none";
const ALL = "__all";
const PAGE_SIZE = 20;
const GRID =
  "md:grid-cols-[minmax(0,1.5fr)_11rem_9rem_9rem_minmax(0,1fr)]";

function viewParams(view: View): ListCareCustomersParams {
  switch (view) {
    case "mine":
      return { group: "mine" };
    case "issues":
      return { health: "issues" };
    case "overdue":
      return { state: "overdue" };
    case "no_group":
      return { group: "none" };
    default:
      return {};
  }
}

function CareRow({
  unit,
  groups,
  canEdit,
}: {
  unit: CareUnit;
  groups: CareGroup[];
  canEdit: boolean;
}) {
  const update = useUpdateCareCustomer();
  const company = unit.kind === "company";
  return (
    <li
      className={cn(
        "grid grid-cols-2 items-center gap-3 px-4 py-3 [&>*:first-child]:col-span-2 [&>*:last-child]:col-span-2 [&>*:nth-child(2)]:col-span-2 md:[&>*]:!col-span-1",
        GRID,
      )}
    >
      <div className="min-w-0">
        <Link
          href={`/customers/${unit.id}`}
          className="flex items-center gap-2 text-sm font-medium hover:underline"
        >
          {company ? (
            <Building2 className="text-muted-foreground size-4 shrink-0" />
          ) : (
            <UserRound className="text-muted-foreground size-4 shrink-0" />
          )}
          <span className="truncate">{unit.name}</span>
        </Link>
        {(unit.health_status === "risk" || unit.health_status === "attention") && (
          <div className="pl-6">
            <div className="mt-1">
              <HealthBadge level={unit.health_status} />
            </div>
            <HealthReasons reasons={unit.health_reasons} />
          </div>
        )}
        <div className="text-muted-foreground mt-0.5 flex flex-wrap items-center gap-x-2 pl-6 text-xs">
          {company ? (
            <span>
              {unit.contact_count > 0
                ? `${unit.contact_count} đầu mối`
                : "Chưa có đầu mối"}
            </span>
          ) : (
            unit.phone && <span>{unit.phone}</span>
          )}
        </div>
      </div>

      <div>
        {canEdit ? (
          <Select
            value={unit.owner_group_id ?? NONE}
            disabled={update.isPending}
            onValueChange={(value) =>
              update.mutate(
                {
                  id: unit.id,
                  payload: { owner_group_id: value === NONE ? null : value },
                },
                { onSuccess: () => toast.success("Đã đổi nhóm phụ trách") },
              )
            }
          >
            <SelectTrigger
              className="h-8 w-full text-xs"
              aria-label={`Nhóm phụ trách của ${unit.name}`}
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={NONE}>Chưa có nhóm</SelectItem>
              {groups.map((group) => (
                <SelectItem key={group.id} value={group.id}>
                  {group.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        ) : (
          <span className="text-sm">
            {unit.owner_group?.name ?? (
              <span className="text-muted-foreground text-xs">
                Chưa có nhóm
              </span>
            )}
          </span>
        )}
      </div>

      <div>
        <div className="text-muted-foreground mb-0.5 text-[11px] md:hidden">
          Liên hệ gần nhất
        </div>
        <LastContactText
          at={unit.last_contact_at}
          channel={unit.last_channel_label}
        />
      </div>
      <div>
        <div className="text-muted-foreground mb-0.5 text-[11px] md:hidden">
          Hạn chăm sóc
        </div>
        <NextCareText unit={unit} />
      </div>

      <div className="min-w-0 text-sm">
        {unit.care_task ? (
          <Link
            href={
              unit.care_task.assignee ? "/tasks?view=open" : "/tasks?view=group"
            }
            className="hover:underline"
          >
            {unit.care_task.assignee ? (
              <span>{unit.care_task.assignee.name} đang xử lý</span>
            ) : (
              <Badge
                variant="outline"
                className="border-amber-500/30 bg-amber-500/10 text-[11px] text-amber-700 dark:text-amber-400"
              >
                Việc chờ nhóm nhận
              </Badge>
            )}
          </Link>
        ) : (
          <span className="text-muted-foreground text-xs">
            Không có việc đang mở
          </span>
        )}
      </div>
    </li>
  );
}

export function CarePage() {
  const { hasPermission } = useAuth();
  const canEdit = hasPermission(PERMISSIONS.EDIT_CUSTOMER);
  const canManage = hasPermission(PERMISSIONS.MANAGE_CUSTOMER_CARE);
  const [query, setQuery] = useQueryParams({
    view: withDefault(StringParam, "mine"),
    search: StringParam,
    group: StringParam,
    page: withDefault(NumberParam, 1),
  });
  const view = (
    VIEWS.some((item) => item.key === query.view) ? query.view : "mine"
  ) as View;
  const [searchText, setSearchText] = useState(query.search ?? "");
  const { data: settings } = useCareSettings();
  const { data: groups = [] } = useCareGroups();
  const inAnyGroup = groups.some((group) => group.is_mine);

  const params = useMemo<ListCareCustomersParams>(
    () => ({
      ...viewParams(view),
      // Bộ lọc nhóm chỉ có nghĩa ở các tab không tự chọn nhóm
      ...(query.group && (view === "overdue" || view === "issues" || view === "all")
        ? { group: query.group }
        : {}),
      search: query.search || undefined,
      page: query.page,
      page_size: PAGE_SIZE,
    }),
    [view, query.group, query.search, query.page],
  );
  const { data, isLoading, isError } = useCareCustomers(params);
  const items = data?.items ?? [];
  const counts = data?.counts;
  const totalPages = data?.pagination.total_pages ?? 1;
  const b2b = settings?.customer_mode === "b2b";
  const count = (key: (typeof VIEWS)[number]["count"]) =>
    key === "issues"
      ? (counts?.risk ?? 0) + (counts?.attention ?? 0)
      : (counts?.[key] ?? 0);

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">
            Chăm sóc khách hàng
          </h1>
          <p className="text-muted-foreground text-sm">
            {b2b ? "Công ty và khách lẻ" : "Khách"} xếp theo hạn liên hệ gần
            nhất. Khách quá hạn tự thành việc trong hàng chờ của nhóm phụ
            trách.
          </p>
        </div>
        {canManage && (
          <Button asChild variant="outline">
            <Link href="/settings/customer-care">
              <Settings2 className="size-4" /> Quy tắc chăm sóc
            </Link>
          </Button>
        )}
      </div>

      {/* Màn hình hẹp: dải tab cuộn ngang thay vì xuống dòng và đè lên ô tìm kiếm */}
      <Tabs
        value={view}
        onValueChange={(value) => setQuery({ view: value, page: 1 })}
        className="-mx-1 overflow-x-auto px-1 pb-1"
      >
        <TabsList className="w-max">
          {VIEWS.map((item) => (
            <TabsTrigger key={item.key} value={item.key} className="gap-1.5">
              {item.label}
              {count(item.count) > 0 && (
                <span
                  className={cn(
                    "rounded-full px-1.5 text-[11px] tabular-nums",
                    item.key === "overdue" || item.key === "issues"
                      ? "bg-red-500/15 text-red-600"
                      : "bg-muted-foreground/15",
                  )}
                >
                  {count(item.count)}
                </span>
              )}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      <div className="flex flex-wrap items-center gap-2">
        <form
          className="min-w-[12rem] flex-1"
          onSubmit={(event) => {
            event.preventDefault();
            setQuery({ search: searchText.trim() || undefined, page: 1 });
          }}
        >
          <Input
            value={searchText}
            onChange={(event) => setSearchText(event.target.value)}
            onBlur={() =>
              setQuery({ search: searchText.trim() || undefined, page: 1 })
            }
            placeholder="Tìm theo tên, SĐT hoặc email"
          />
        </form>
        {(view === "overdue" || view === "issues" || view === "all") && (
          <Select
            value={query.group || ALL}
            onValueChange={(value) =>
              setQuery({ group: value === ALL ? undefined : value, page: 1 })
            }
          >
            <SelectTrigger className="w-48">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>Mọi nhóm</SelectItem>
              {groups.map((group) => (
                <SelectItem key={group.id} value={group.id}>
                  {group.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </div>

      <div className="bg-card overflow-hidden rounded-xl border">
        <div
          className={cn(
            "text-muted-foreground hidden gap-3 border-b px-4 py-2 text-xs font-medium md:grid",
            GRID,
          )}
        >
          <span>Khách</span>
          <span>Nhóm phụ trách</span>
          <span>Liên hệ gần nhất</span>
          <span>Hạn chăm sóc</span>
          <span>Việc chăm sóc</span>
        </div>
        {isLoading ? (
          <div className="space-y-3 p-4">
            {Array.from({ length: 5 }).map((_, index) => (
              <Skeleton key={index} className="h-12 w-full" />
            ))}
          </div>
        ) : isError ? (
          <p className="text-muted-foreground py-12 text-center text-sm">
            Chưa tải được danh sách khách.
          </p>
        ) : items.length === 0 ? (
          <div className="py-10">
            <EmptyData
              icon={HeartHandshake}
              title={
                view === "mine" && !inAnyGroup
                  ? "Bạn chưa thuộc nhóm nào"
                  : view === "issues"
                    ? "Không có khách nào cần chú ý"
                    : view === "overdue"
                    ? "Không có khách nào quá hạn chăm sóc"
                    : "Không có khách nào ở đây"
              }
              description={
                view === "mine" && !inAnyGroup
                  ? "Nhờ quản trị viên thêm bạn vào một nhóm để thấy khách của nhóm."
                  : view === "mine"
                    ? "Khách sẽ về nhóm khi một thành viên xử lý chat hoặc cuộc gọi của họ."
                    : "Thử đổi tab hoặc bộ lọc."
              }
              showButton={false}
              buttonText=""
              onButtonClick={() => null}
            />
          </div>
        ) : (
          <ul className="divide-y">
            {items.map((unit) => (
              <CareRow
                key={unit.id}
                unit={unit}
                groups={groups}
                canEdit={canEdit}
              />
            ))}
          </ul>
        )}
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-end gap-2 text-sm">
          <span className="text-muted-foreground">
            Trang {query.page} / {totalPages}
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={query.page <= 1}
            onClick={() => setQuery({ page: query.page - 1 })}
          >
            Trước
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={query.page >= totalPages}
            onClick={() => setQuery({ page: query.page + 1 })}
          >
            Sau
          </Button>
        </div>
      )}
    </div>
  );
}
