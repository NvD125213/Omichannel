"use client";



import { tr, asText } from "@/lib/i18n/translate";
import { useLocale } from "@/contexts/locale-context";
import {
  Bell,
  CalendarDays,
  Check,
  Circle,
  CalendarHeart,
  EllipsisVertical,
  HeartHandshake,
  MessageSquare,
  Pencil,
  List,
  Phone,
  Plus,
  RotateCcw,
  Sparkles,
  ThumbsDown,
  UsersRound,
  X,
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { PERMISSIONS } from "@/constants/permission";
import { useAuth } from "@/contexts/auth-context";
import { LEAD_CHANNELS, TASK_TYPES, labelOf } from "@/features/crm/catalog";
import {
  useClaimWorkTask,
  useUpdateWorkTask,
  useWorkTasks,
} from "@/hooks/work-task/use-work-tasks";
import { useMe } from "@/hooks/user/use-me";
import { cn } from "@/lib/utils";
import type {
  ListWorkTasksParams,
  TaskType,
  WorkTask,
} from "@/services/work-task/service";
import { IconChecklist } from "@tabler/icons-react";
import { TaskCalendar } from "./task-calendar";
import { TaskFormDialog, remindLabel } from "./task-form-dialog";
import { ZccCallButton, ZccScope } from "@/features/zalo-zbs/components/zcc-call-button";

type View = "mine" | "group" | "unassigned" | "overdue" | "open" | "done";

const VIEWS: {
  key: View;
  label: string;
  count?: "mine" | "group_queue" | "unassigned" | "overdue" | "open";
}[] = [
  { key: "mine", label: "Của tôi", count: "mine" },
  { key: "group", label: "Chờ nhóm nhận", count: "group_queue" },
  { key: "unassigned", label: "Chưa giao", count: "unassigned" },
  { key: "overdue", label: "Quá hạn", count: "overdue" },
  { key: "open", label: "Đang mở", count: "open" },
  { key: "done", label: "Đã xong" },
];

const ALL = "__all";
const PAGE_SIZE = 20;

function viewParams(view: View): ListWorkTasksParams {
  switch (view) {
    case "mine":
      return { status: "open", assignee: "me" };
    case "group":
      return { status: "open", group: "mine", assignee: "none" };
    case "unassigned":
      return { status: "open", assignee: "none" };
    case "overdue":
      return { status: "open", overdue: true };
    case "done":
      return { status: "done" };
    default:
      return { status: "open" };
  }
}

/** "10:46 11/11" theo giờ máy người dùng */
function formatDue(iso: string) {
  const date = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(date.getHours())}:${pad(date.getMinutes())} ${pad(date.getDate())}/${pad(date.getMonth() + 1)}`;
}

/** "còn 2 giờ", "quá 30 phút", "còn 3 ngày" */
function relative(iso: string) {
  const diff = new Date(iso).getTime() - Date.now();
  const minutes = Math.round(Math.abs(diff) / 60_000);
  const text =
    minutes < 60
      ? `${minutes} phút`
      : minutes < 60 * 24
        ? `${Math.round(minutes / 60)} giờ`
        : `${Math.round(minutes / (60 * 24))} ngày`;
  return diff >= 0 ? tr("còn {text}", { text: asText(text) }) : tr("quá {text}", { text: asText(text) });
}

function DueCell({ task }: { task: WorkTask }) {
  const { tx: i18n } = useLocale();
  if (!task.due_at)
    return <span className="text-muted-foreground text-xs">{i18n("Không đặt hạn")}</span>;
  const open = task.status === "open";
  return (
    <div className="text-sm leading-tight">
      <div
        className={cn(
          task.overdue && "font-medium text-[var(--viz-bad-text,#dc2626)]",
        )}
      >
        {formatDue(task.due_at)}
      </div>
      {open && (
        <div
          className={cn(
            "text-xs",
            task.overdue
              ? "text-[var(--viz-bad-text,#dc2626)]"
              : "text-muted-foreground",
          )}
        >
          {relative(task.due_at)}
        </div>
      )}
      {open && !task.overdue && task.remind_before_minutes > 0 && (
        <div
          className="text-muted-foreground mt-0.5 flex items-center gap-1 text-[11px]"
          title={i18n("Thông báo nhắc trước hạn {v0}", { v0: asText(remindLabel(task.remind_before_minutes)) })}
        >
          <Bell className="size-3" aria-hidden />
          {i18n("Nhắc trước")} {remindLabel(task.remind_before_minutes)}
        </div>
      )}
    </div>
  );
}

function ContactCell({ task }: { task: WorkTask }) {
  const { tx: i18n } = useLocale();
  const name = task.lead?.name || task.customer?.name;
  const phone = task.lead?.phone || task.customer?.phone;
  const channel = task.lead?.channel ?? task.source_detail?.channel;
  return (
    <div className="min-w-0 space-y-0.5 text-sm">
      <div className="truncate font-medium">{name || i18n("Chưa có tên")}</div>
      <div className="text-muted-foreground flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
        {phone && (
          <a
            href={`tel:${phone}`}
            className="text-primary inline-flex items-center gap-1 hover:underline"
          >
            <Phone className="size-3" aria-hidden />
            {phone}
          </a>
        )}
        {phone && (
          <ZccCallButton
            phone={phone}
            customerId={task.customer?.id ?? null}
            displayName={name}
            size="icon"
            className="size-6 [&_svg]:size-3"
          />
        )}
        {channel && <span>{labelOf(LEAD_CHANNELS, channel)}</span>}
        {task.conversation_id && (
          <Link
            href={`/chats?conversation_id=${task.conversation_id}`}
            className="text-primary inline-flex items-center gap-1 hover:underline"
          >
            <MessageSquare className="size-3" aria-hidden />#
            {task.conversation_id}
          </Link>
        )}
      </div>
    </div>
  );
}

function TaskRow({
  task,
  canEdit,
  meId,
  onEdit,
}: {
  task: WorkTask;
  canEdit: boolean;
  meId: string | undefined;
  onEdit: (task: WorkTask) => void;
}) {
  const { tx: i18n } = useLocale();
  const update = useUpdateWorkTask();
  const claim = useClaimWorkTask();
  const setStatus = (status: WorkTask["status"]) =>
    update.mutate(
      { id: task.id, payload: { status } },
      {
        onSuccess: () => {
          if (status === "done") {
            toast.success(i18n("Đã xong việc"), {
              action: {
                label: i18n("Hoàn tác"),
                onClick: () =>
                  update.mutate({ id: task.id, payload: { status: "open" } }),
              },
            });
          }
        },
      },
    );
  const done = task.status === "done";

  return (
    <li className="flex items-start gap-3 px-4 py-3">
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="mt-0.5 size-7 shrink-0 rounded-full"
        disabled={!canEdit || task.status === "cancelled" || update.isPending}
        onClick={() => setStatus(done ? "open" : "done")}
        aria-label={done ? i18n("Mở lại việc") : i18n("Đánh dấu đã xong")}
        title={done ? i18n("Mở lại") : i18n("Đánh dấu đã xong")}
      >
        {done ? (
          <Check className="size-4 text-emerald-600" />
        ) : (
          <Circle className="text-muted-foreground size-4" />
        )}
      </Button>

      <div className="grid min-w-0 flex-1 gap-3 md:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_8rem_9rem]">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className={cn(
                "text-sm font-medium",
                done && "text-muted-foreground line-through",
              )}
            >
              {task.title}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant="secondary" className="text-[11px]">
              {labelOf(TASK_TYPES, task.task_type)}
            </Badge>
            {task.priority === "high" && (
              <Badge variant="destructive" className="text-[11px]">
                {i18n("Gấp")}
              </Badge>
            )}
            {task.source === "ai_agent" && (
              <Badge variant="outline" className="gap-1 text-[11px]">
                <Sparkles className="size-3" aria-hidden /> {i18n("AI tạo")}
              </Badge>
            )}
            {task.source === "care_rule" && (
              <Badge variant="outline" className="gap-1 text-[11px]">
                <HeartHandshake className="size-3" aria-hidden /> {i18n("Chăm sóc định kỳ")}
              </Badge>
            )}
            {task.source === "care_occasion" && (
              <Badge variant="outline" className="gap-1 text-[11px]">
                <CalendarHeart className="size-3" aria-hidden /> {i18n("Dịp chăm sóc")}
              </Badge>
            )}
            {task.source === "csat_low" && (
              <Badge variant="outline" className="gap-1 text-[11px]">
                <ThumbsDown className="size-3" aria-hidden /> {i18n("Đánh giá thấp")}
              </Badge>
            )}
            {task.status === "cancelled" && (
              <Badge variant="outline" className="text-[11px]">
                {i18n("Đã hủy")}
              </Badge>
            )}
          </div>
          {task.note && (
            <p className="text-muted-foreground line-clamp-2 text-xs">
              {task.note}
            </p>
          )}
        </div>
        <ContactCell task={task} />
        <DueCell task={task} />
        <div className="text-sm">
          {task.assignee ? (
            <span className="text-sm">
              {task.assignee.id === meId ? i18n("Tôi") : task.assignee.name}
            </span>
          ) : canEdit && meId && task.status === "open" ? (
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="h-7"
              disabled={claim.isPending}
              onClick={() => claim.mutate(task.id)}
            >
              {i18n("Nhận việc")}
            </Button>
          ) : (
            <span className="text-muted-foreground text-xs">{i18n("Chưa giao")}</span>
          )}
          {task.group && (
            <div
              className="text-muted-foreground mt-1 flex items-center gap-1 text-[11px]"
              title={i18n("Việc thuộc hàng chờ của nhóm này")}
            >
              <UsersRound className="size-3 shrink-0" aria-hidden />
              <span className="truncate">{task.group.name}</span>
            </div>
          )}
        </div>
      </div>

      {canEdit && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-7 shrink-0"
              aria-label={i18n("Thao tác")}
            >
              <EllipsisVertical className="size-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => onEdit(task)}>
              <Pencil className="size-4" /> {i18n("Sửa")}
            </DropdownMenuItem>
            {task.status === "open" ? (
              <DropdownMenuItem onClick={() => setStatus("cancelled")}>
                <X className="size-4" /> {i18n("Hủy việc")}
              </DropdownMenuItem>
            ) : (
              <DropdownMenuItem onClick={() => setStatus("open")}>
                <RotateCcw className="size-4" /> {i18n("Mở lại")}
              </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </li>
  );
}

export function TasksPage() {
  const { tx: i18n } = useLocale();
  const { hasPermission } = useAuth();
  const canEdit = hasPermission(PERMISSIONS.MANAGE_TASKS);
  const { data: me } = useMe();
  const [query, setQuery] = useQueryParams({
    view: withDefault(StringParam, "mine"),
    search: StringParam,
    type: StringParam,
    source: StringParam,
    page: withDefault(NumberParam, 1),
    layout: withDefault(StringParam, "list"),
  });
  const calendar = query.layout === "calendar";
  const view = (
    VIEWS.some((item) => item.key === query.view) ? query.view : "mine"
  ) as View;
  const [searchText, setSearchText] = useState(query.search ?? "");
  const [editing, setEditing] = useState<WorkTask | null>(null);
  const [creating, setCreating] = useState(false);

  const params = useMemo<ListWorkTasksParams>(
    () => ({
      ...viewParams(view),
      search: query.search || undefined,
      task_type: (query.type || undefined) as TaskType | undefined,
      source: (query.source || undefined) as ListWorkTasksParams["source"],
      page: query.page,
      page_size: PAGE_SIZE,
    }),
    [view, query.search, query.type, query.source, query.page],
  );
  const { data, isLoading, isError } = useWorkTasks(params);
  const tasks = data?.items ?? [];
  const counts = data?.counts;
  const totalPages = data?.pagination.total_pages ?? 1;
  const meId = (me as { id?: string } | undefined)?.id;

  return (
    <div
      className={cn(
        "mx-auto flex w-full flex-col gap-4",
        calendar ? "max-w-7xl" : "max-w-6xl",
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">{i18n("Công việc")}</h1>
          <p className="text-muted-foreground text-sm">
            {i18n("Việc cần làm với khách: gọi lại, gửi báo giá, hẹn lịch. AI agent tự tạo việc khi khách yêu cầu trong chat.")}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ToggleGroup
            type="single"
            variant="outline"
            value={calendar ? "calendar" : "list"}
            onValueChange={(value) =>
              value &&
              setQuery({
                layout: value === "calendar" ? "calendar" : undefined,
              })
            }
            aria-label={i18n("Cách hiển thị công việc")}
          >
            <ToggleGroupItem value="list" className="gap-1.5 px-3">
              <List className="size-4" aria-hidden /> {i18n("Danh sách")}
            </ToggleGroupItem>
            <ToggleGroupItem value="calendar" className="gap-1.5 px-3">
              <CalendarDays className="size-4" aria-hidden /> {i18n("Lịch")}
            </ToggleGroupItem>
          </ToggleGroup>
          {canEdit && (
            <Button type="button" onClick={() => setCreating(true)}>
              <Plus className="size-4" /> {i18n("Tạo công việc")}
            </Button>
          )}
        </div>
      </div>

      {calendar && (
        <TaskCalendar
          canEdit={canEdit}
          onShowList={() => setQuery({ layout: undefined, view: "open" })}
        />
      )}

      {!calendar && (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <Tabs
              value={view}
              onValueChange={(value) => setQuery({ view: value, page: 1 })}
            >
              <TabsList className="h-auto flex-wrap">
                {VIEWS.map((item) => (
                  <TabsTrigger
                    key={item.key}
                    value={item.key}
                    className="gap-1.5"
                  >
                    {i18n(item.label)}
                    {item.count && counts && counts[item.count] > 0 && (
                      <span
                        className={cn(
                          "rounded-full px-1.5 text-[11px] tabular-nums",
                          item.key === "overdue"
                            ? "bg-red-500/15 text-red-600"
                            : "bg-muted-foreground/15",
                        )}
                      >
                        {counts[item.count]}
                      </span>
                    )}
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>
          </div>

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
                placeholder={i18n("Tìm theo việc, tên hoặc SĐT khách")}
              />
            </form>
            <Select
              value={query.type || ALL}
              onValueChange={(value) =>
                setQuery({ type: value === ALL ? undefined : value, page: 1 })
              }
            >
              <SelectTrigger className="w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>{i18n("Mọi loại việc")}</SelectItem>
                {Object.entries(TASK_TYPES).map(([key, label]) => (
                  <SelectItem key={key} value={key}>
                    {i18n(label)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select
              value={query.source || ALL}
              onValueChange={(value) =>
                setQuery({ source: value === ALL ? undefined : value, page: 1 })
              }
            >
              <SelectTrigger className="w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>{i18n("Mọi nguồn")}</SelectItem>
                <SelectItem value="ai_agent">{i18n("AI tạo")}</SelectItem>
                <SelectItem value="staff">{i18n("Nhân viên tạo")}</SelectItem>
                <SelectItem value="care_rule">{i18n("Chăm sóc định kỳ")}</SelectItem>
                <SelectItem value="care_occasion">{i18n("Dịp chăm sóc")}</SelectItem>
                <SelectItem value="csat_low">{i18n("Đánh giá thấp")}</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="bg-card overflow-hidden rounded-xl border">
            <div className="text-muted-foreground hidden gap-3 border-b px-4 py-2 pl-14 pr-14 text-xs font-medium md:grid md:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_8rem_9rem]">
              <span>{i18n("Việc")}</span>
              <span>{i18n("Khách")}</span>
              <span>{i18n("Hạn")}</span>
              <span>{i18n("Người phụ trách")}</span>
            </div>
            {isLoading ? (
              <div className="space-y-3 p-4">
                {Array.from({ length: 5 }).map((_, index) => (
                  <Skeleton key={index} className="h-12 w-full" />
                ))}
              </div>
            ) : isError ? (
              <p className="text-muted-foreground py-12 text-center text-sm">
                {i18n("Chưa tải được danh sách công việc.")}
              </p>
            ) : tasks.length === 0 ? (
              <div className="py-10">
                <EmptyData
                  icon={IconChecklist}
                  title={
                    view === "mine"
                      ? i18n("Bạn chưa có việc nào cần làm")
                      : view === "group"
                        ? i18n("Nhóm bạn không có việc nào đang chờ nhận")
                        : i18n("Không có công việc nào")
                  }
                  description={
                    view === "mine"
                      ? i18n("Xem tab Chờ nhóm nhận hoặc Chưa giao để nhận việc mới.")
                      : view === "group"
                        ? i18n("Khách của nhóm đến hạn chăm sóc sẽ hiện ở đây.")
                        : i18n("Thử đổi bộ lọc hoặc tạo công việc mới.")
                  }
                  showButton={false}
                  buttonText=""
                  onButtonClick={() => null}
                />
              </div>
            ) : (
              <ZccScope phones={tasks.map((task) => task.lead?.phone || task.customer?.phone)}>
              <ul className="divide-y">
                {tasks.map((task) => (
                  <TaskRow
                    key={task.id}
                    task={task}
                    canEdit={canEdit}
                    meId={meId}
                    onEdit={setEditing}
                  />
                ))}
              </ul>
              </ZccScope>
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

      {creating && <TaskFormDialog onClose={() => setCreating(false)} />}
      {editing && (
        <TaskFormDialog task={editing} onClose={() => setEditing(null)} />
      )}
    </div>
  );
}
