"use client";



import { asText } from "@/lib/i18n/translate";
import { useLocale } from "@/contexts/locale-context";
import {
  Building2,
  CalendarHeart,
  HeartHandshake,
  Settings2,
  UserRound,
} from "lucide-react";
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
  useCareOccasions,
  useCareGroups,
  useCareSettings,
  useUpdateCareCustomer,
} from "@/hooks/customer-care/use-customer-care";
import { cn } from "@/lib/utils";
import type {
  CareGroup,
  CareUnit,
  ListCareCustomersParams,
  UpcomingOccasion,
} from "@/services/customer-care/service";
import {
  HealthBadge,
  HealthReasons,
  LastContactText,
  NextCareText,
} from "./care-kit";
import {
  OccasionChip,
  OccasionIcon,
  daysLeftText,
  nextOnText,
} from "./care-occasions";

type View = "mine" | "occasions" | "issues" | "overdue" | "no_group" | "all";

const VIEWS: {
  key: View;
  label: string;
  count: "mine" | "occasions" | "issues" | "overdue" | "no_group" | "all";
}[] = [
  { key: "mine", label: "Nhóm tôi", count: "mine" },
  { key: "occasions", label: "Dịp sắp tới", count: "occasions" },
  { key: "issues", label: "Cần chú ý", count: "issues" },
  { key: "overdue", label: "Quá hạn chăm sóc", count: "overdue" },
  { key: "no_group", label: "Chưa có nhóm", count: "no_group" },
  { key: "all", label: "Tất cả", count: "all" },
];

const NONE = "__none";
const ALL = "__all";
const PAGE_SIZE = 20;
const OCCASION_RANGES = [7, 30, 90];
const OCCASION_GRID =
  "md:grid-cols-[minmax(0,1.3fr)_minmax(0,1.3fr)_10rem_minmax(0,1fr)]";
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
  const { tx: i18n } = useLocale();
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
        {unit.next_occasion && (
          <div className="mt-1 pl-6">
            <OccasionChip
              kind={unit.next_occasion.kind}
              name={unit.next_occasion.name}
              daysLeft={unit.next_occasion.days_left}
              person={unit.next_occasion.person?.name}
            />
          </div>
        )}
        <div className="text-muted-foreground mt-0.5 flex flex-wrap items-center gap-x-2 pl-6 text-xs">
          {company ? (
            <span>
              {unit.contact_count > 0
                ? i18n("{contact_count} đầu mối", { contact_count: asText(unit.contact_count) })
                : i18n("Chưa có đầu mối")}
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
                { onSuccess: () => toast.success(i18n("Đã đổi nhóm phụ trách")) },
              )
            }
          >
            <SelectTrigger
              className="h-8 w-full text-xs"
              aria-label={i18n("Nhóm phụ trách của {name}", { name: asText(unit.name) })}
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={NONE}>{i18n("Chưa có nhóm")}</SelectItem>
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
                {i18n("Chưa có nhóm")}
              </span>
            )}
          </span>
        )}
      </div>

      <div>
        <div className="text-muted-foreground mb-0.5 text-[11px] md:hidden">
          {i18n("Liên hệ gần nhất")}
        </div>
        <LastContactText
          at={unit.last_contact_at}
          channel={unit.last_channel_label}
        />
      </div>
      <div>
        <div className="text-muted-foreground mb-0.5 text-[11px] md:hidden">
          {i18n("Hạn chăm sóc")}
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
              <span>{unit.care_task.assignee.name} {i18n("đang xử lý")}</span>
            ) : (
              <Badge
                variant="outline"
                className="border-amber-500/30 bg-amber-500/10 text-[11px] text-amber-700 dark:text-amber-400"
              >
                {i18n("Việc chờ nhóm nhận")}
              </Badge>
            )}
          </Link>
        ) : (
          <span className="text-muted-foreground text-xs">
            {i18n("Không có việc đang mở")}
          </span>
        )}
      </div>
    </li>
  );
}

function OccasionRow({ item }: { item: UpcomingOccasion }) {
  const { tx: i18n } = useLocale();
  const ofContact = item.unit.id !== item.customer_id;
  return (
    <li
      className={cn(
        "grid grid-cols-1 items-center gap-x-3 gap-y-1.5 px-4 py-3",
        OCCASION_GRID,
      )}
    >
      <div className="flex min-w-0 items-start gap-2">
        <OccasionIcon
          kind={item.kind}
          className={cn(
            "mt-0.5 size-4 shrink-0",
            item.days_left <= 3
              ? "text-pink-600 dark:text-pink-300"
              : "text-muted-foreground",
          )}
        />
        <div className="min-w-0">
          <div className="truncate text-sm font-medium">{item.name}</div>
          <div className="text-muted-foreground text-xs">
            {[item.milestone, item.note].filter(Boolean).join(" · ") ||
              (item.recurs_yearly ? i18n("Hằng năm") : i18n("Một lần"))}
          </div>
        </div>
      </div>
      <div className="min-w-0">
        <Link
          href={`/customers/${item.customer_id}`}
          className="block truncate text-sm font-medium hover:underline"
        >
          {item.person?.name}
        </Link>
        <div className="text-muted-foreground truncate text-xs">
          {[
            ofContact ? item.unit.name : item.phone,
            item.owner_group?.name ?? "Chưa có nhóm",
          ]
            .filter(Boolean)
            .join(" · ")}
        </div>
      </div>
      <div className="text-sm leading-tight">
        <div
          className={cn(
            item.days_left <= 3 &&
              "font-medium text-pink-700 dark:text-pink-300",
          )}
        >
          {daysLeftText(item.days_left)}
        </div>
        <div className="text-muted-foreground text-xs tabular-nums">
          {nextOnText(item.next_on)}
        </div>
      </div>
      <div className="min-w-0 text-sm">
        {item.task ? (
          item.task.status === "done" ? (
            <Badge
              variant="outline"
              className="border-emerald-500/30 bg-emerald-500/10 text-[11px] text-emerald-700 dark:text-emerald-400"
            >
              {i18n("Đã chăm sóc")}
            </Badge>
          ) : item.task.status === "cancelled" ? (
            <span className="text-muted-foreground text-xs">{i18n("Việc đã hủy")}</span>
          ) : (
            <Link
              href={item.task.assignee ? "/tasks?view=open" : "/tasks?view=group"}
              className="hover:underline"
            >
              {item.task.assignee ? (
                <span>{item.task.assignee.name} {i18n("đang xử lý")}</span>
              ) : (
                <Badge
                  variant="outline"
                  className="border-amber-500/30 bg-amber-500/10 text-[11px] text-amber-700 dark:text-amber-400"
                >
                  {i18n("Việc chờ nhóm nhận")}
                </Badge>
              )}
            </Link>
          )
        ) : (
          <span className="text-muted-foreground text-xs">
            {i18n("Tạo việc trước")} {item.effective_remind_days} {i18n("ngày")}
          </span>
        )}
      </div>
    </li>
  );
}

function OccasionsPanel({
  days,
  group,
  page,
  onPage,
}: {
  days: number;
  group: string | undefined;
  page: number;
  onPage: (page: number) => void;
}) {
  const { tx: i18n } = useLocale();
  const { data, isLoading, isError } = useCareOccasions({
    days,
    group,
    page,
    page_size: PAGE_SIZE,
  });
  const items = data?.items ?? [];
  const totalPages = data?.pagination.total_pages ?? 1;
  return (
    <>
      <div className="bg-card overflow-hidden rounded-xl border">
        <div
          className={cn(
            "text-muted-foreground hidden gap-3 border-b px-4 py-2 text-xs font-medium md:grid",
            OCCASION_GRID,
          )}
        >
          <span>{i18n("Dịp")}</span>
          <span>{i18n("Khách")}</span>
          <span>{i18n("Khi nào")}</span>
          <span>{i18n("Việc chăm sóc")}</span>
        </div>
        {isLoading ? (
          <div className="space-y-3 p-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <Skeleton key={index} className="h-12 w-full" />
            ))}
          </div>
        ) : isError ? (
          <p className="text-muted-foreground py-12 text-center text-sm">
            {i18n("Chưa tải được danh sách dịp.")}
          </p>
        ) : items.length === 0 ? (
          <div className="py-10">
            <EmptyData
              icon={CalendarHeart}
              title={i18n("Không có dịp nào trong {days} ngày tới", { days: asText(days) })}
              description={i18n("Thêm sinh nhật, ngày thành lập hoặc ngày hết hạn hợp đồng ở mục Dịp chăm sóc trong hồ sơ khách. Tới gần ngày, hệ thống tạo việc cho nhóm phụ trách.")}
              showButton={false}
              buttonText=""
              onButtonClick={() => null}
            />
          </div>
        ) : (
          <ul className="divide-y">
            {items.map((item) => (
              <OccasionRow key={item.id} item={item} />
            ))}
          </ul>
        )}
      </div>
      {totalPages > 1 && (
        <div className="flex items-center justify-end gap-2 text-sm">
          <span className="text-muted-foreground">
            Trang {page} / {totalPages}
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={page <= 1}
            onClick={() => onPage(page - 1)}
          >
            {i18n("Trước")}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={page >= totalPages}
            onClick={() => onPage(page + 1)}
          >
            Sau
          </Button>
        </div>
      )}
    </>
  );
}

export function CarePage() {
  const { tx: i18n } = useLocale();
  const { hasPermission } = useAuth();
  const canEdit = hasPermission(PERMISSIONS.EDIT_CUSTOMER);
  const canManage = hasPermission(PERMISSIONS.MANAGE_CUSTOMER_CARE);
  const [query, setQuery] = useQueryParams({
    view: withDefault(StringParam, "mine"),
    search: StringParam,
    group: StringParam,
    days: withDefault(NumberParam, 30),
    page: withDefault(NumberParam, 1),
  });
  const days = OCCASION_RANGES.includes(query.days) ? query.days : 30;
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
  const onOccasions = view === "occasions";
  const { data, isLoading, isError } = useCareCustomers(
    onOccasions ? { page: 1, page_size: 1 } : params,
  );
  // Số trên tab: dịp trong 7 ngày tới, là phần cần để ý ngay
  const { data: soon } = useCareOccasions({ days: 7, page_size: 1 });
  const items = data?.items ?? [];
  const counts = data?.counts;
  const totalPages = data?.pagination.total_pages ?? 1;
  const b2b = settings?.customer_mode === "b2b";
  const count = (key: (typeof VIEWS)[number]["count"]) =>
    key === "issues"
      ? (counts?.risk ?? 0) + (counts?.attention ?? 0)
      : key === "occasions"
        ? (soon?.pagination.total ?? 0)
        : (counts?.[key] ?? 0);

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">
            {i18n("Chăm sóc khách hàng")}
          </h1>
          <p className="text-muted-foreground text-sm">
            {b2b ? i18n("Công ty và khách lẻ") : i18n("Khách")} {i18n("xếp theo hạn liên hệ gần nhất. Khách quá hạn tự thành việc trong hàng chờ của nhóm phụ trách.")}
          </p>
        </div>
        {canManage && (
          <Button asChild variant="outline">
            <Link href="/settings/customer-care">
              <Settings2 className="size-4" /> {i18n("Quy tắc chăm sóc")}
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
              {i18n(item.label)}
              {count(item.count) > 0 && (
                <span
                  className={cn(
                    "rounded-full px-1.5 text-[11px] tabular-nums",
                    item.key === "overdue" || item.key === "issues"
                      ? "bg-red-500/15 text-red-600"
                      : item.key === "occasions"
                        ? "bg-pink-500/15 text-pink-700 dark:text-pink-300"
                        : "bg-muted-foreground/15",
                  )}
                  title={
                    item.key === "occasions" ? i18n("Dịp trong 7 ngày tới") : undefined
                  }
                >
                  {count(item.count)}
                </span>
              )}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {onOccasions ? (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-muted-foreground min-w-[14rem] flex-1 text-sm">
              {i18n("Dịp để liên hệ có lý do. Tới gần ngày, việc được tạo cho nhóm phụ trách và việc chăm sóc định kỳ tự nhường.")}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <Select
                value={String(days)}
                onValueChange={(value) =>
                  setQuery({ days: Number(value), page: 1 })
                }
              >
                <SelectTrigger className="w-40" aria-label={i18n("Khoảng thời gian")}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {OCCASION_RANGES.map((range) => (
                    <SelectItem key={range} value={String(range)}>
                      {range} {i18n("ngày tới")}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select
                value={query.group || ALL}
                onValueChange={(value) =>
                  setQuery({
                    group: value === ALL ? undefined : value,
                    page: 1,
                  })
                }
              >
                <SelectTrigger className="w-48" aria-label={i18n("Nhóm phụ trách")}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL}>{i18n("Mọi nhóm")}</SelectItem>
                  {inAnyGroup && <SelectItem value="mine">{i18n("Nhóm tôi")}</SelectItem>}
                  {groups.map((group) => (
                    <SelectItem key={group.id} value={group.id}>
                      {group.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <OccasionsPanel
            days={days}
            group={query.group || undefined}
            page={query.page}
            onPage={(page) => setQuery({ page })}
          />
        </>
      ) : (
        <>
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
              placeholder={i18n("Tìm theo tên, SĐT hoặc email")}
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
                <SelectItem value={ALL}>{i18n("Mọi nhóm")}</SelectItem>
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
            <span>{i18n("Khách")}</span>
            <span>{i18n("Nhóm phụ trách")}</span>
            <span>{i18n("Liên hệ gần nhất")}</span>
            <span>{i18n("Hạn chăm sóc")}</span>
            <span>{i18n("Việc chăm sóc")}</span>
          </div>
          {isLoading ? (
            <div className="space-y-3 p-4">
              {Array.from({ length: 5 }).map((_, index) => (
                <Skeleton key={index} className="h-12 w-full" />
              ))}
            </div>
          ) : isError ? (
            <p className="text-muted-foreground py-12 text-center text-sm">
              {i18n("Chưa tải được danh sách khách.")}
            </p>
          ) : items.length === 0 ? (
            <div className="py-10">
              <EmptyData
                icon={HeartHandshake}
                title={
                  view === "mine" && !inAnyGroup
                    ? i18n("Bạn chưa thuộc nhóm nào")
                    : view === "issues"
                      ? i18n("Không có khách nào cần chú ý")
                      : view === "overdue"
                      ? i18n("Không có khách nào quá hạn chăm sóc")
                      : i18n("Không có khách nào ở đây")
                }
                description={
                  view === "mine" && !inAnyGroup
                    ? i18n("Nhờ quản trị viên thêm bạn vào một nhóm để thấy khách của nhóm.")
                    : view === "mine"
                      ? i18n("Khách sẽ về nhóm khi một thành viên xử lý chat hoặc cuộc gọi của họ.")
                      : i18n("Thử đổi tab hoặc bộ lọc.")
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
              {i18n("Trước")}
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
        </>
      )}
    </div>
  );
}
