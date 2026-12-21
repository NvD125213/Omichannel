"use client";



import { asText } from "@/lib/i18n/translate";
import { useLocale } from "@/contexts/locale-context";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  Plus,
} from "lucide-react";
import { type DragEvent, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { StringParam, useQueryParams, withDefault } from "use-query-params";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useIsMobile } from "@/hooks/use-mobile";
import {
  useTaskAssignees,
  useUpdateWorkTask,
  useWorkTaskCalendar,
} from "@/hooks/work-task/use-work-tasks";
import { TASK_TYPES, labelOf } from "@/features/crm/catalog";
import { cn } from "@/lib/utils";
import type { WorkTask } from "@/services/work-task/service";
import {
  CALENDAR_MODES,
  type CalendarMode,
  DAY_HOUR_PX,
  HOUR_PX,
  MAX_LANES_DAY,
  MAX_LANES_WEEK,
  WEEKDAY_SHORT,
  defaultDueFor,
  layoutDay,
  minutesFromOffset,
  moveToDay,
  parseDateParam,
  parseMode,
  rangeTitle,
  shiftCursor,
  toDateParam,
  visibleRange,
  weekdayLong,
  withMinutes,
} from "../lib/calendar-utils";
import { TaskFormDialog } from "./task-form-dialog";

const WHO_ALL = "all";
const MONTH_CHIPS = 3;
const FIRST_VISIBLE_HOUR = 7;

function clock(date: Date) {
  return `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
}

function dayLabel(date: Date) {
  return `${clock(date)} ${String(date.getDate()).padStart(2, "0")}/${String(date.getMonth() + 1).padStart(2, "0")}`;
}

/** Màu theo trạng thái, không theo loại việc: xanh = cần làm, cam đỏ = quá hạn, xanh ngọc = đã xong */
function tone(task: WorkTask) {
  if (task.status === "done")
    return { accent: "var(--viz-3)", state: "Đã xong" };
  if (task.overdue)
    return { accent: "var(--viz-status-critical)", state: "Quá hạn" };
  return { accent: "var(--viz-1)", state: "Cần làm" };
}

/** Chỉ render sau khi mount: giờ hiện tại và múi giờ máy khác máy chủ nên render sớm sẽ lệch hydration */
function useNow() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const timer = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(timer);
  }, []);
  return now;
}

interface ChipProps {
  task: WorkTask;
  variant: "month" | "slot" | "detail";
  draggable: boolean;
  onOpen: (task: WorkTask) => void;
  onDragStart: (task: WorkTask) => void;
  onDragEnd: () => void;
  style?: React.CSSProperties;
  className?: string;
}

function TaskChip({
  task,
  variant,
  draggable,
  onOpen,
  onDragStart,
  onDragEnd,
  style,
  className,
}: ChipProps) {
  const { tx: i18n } = useLocale();
  const due = new Date(task.due_at as string);
  const { accent, state } = tone(task);
  const done = task.status === "done";
  const contact = task.lead?.name || task.customer?.name;
  const phone = task.lead?.phone || task.customer?.phone;
  const summary = [
    `${clock(due)} ${task.title}`,
    labelOf(TASK_TYPES, task.task_type),
    state,
    task.priority === "high" ? "Gấp" : null,
    contact,
    task.assignee ? `Phụ trách: ${task.assignee.name}` : "Chưa giao",
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <button
      type="button"
      draggable={draggable}
      title={summary}
      aria-label={summary}
      onClick={(event) => {
        event.stopPropagation();
        onOpen(task);
      }}
      onDragStart={(event) => {
        event.dataTransfer.effectAllowed = "move";
        event.dataTransfer.setData("text/plain", task.id);
        onDragStart(task);
      }}
      onDragEnd={onDragEnd}
      style={{
        borderLeftColor: accent,
        backgroundColor: `color-mix(in oklab, ${accent} 14%, transparent)`,
        ...style,
      }}
      className={cn(
        "focus-visible:ring-ring/60 block w-full min-w-0 overflow-hidden rounded-md border-l-[3px] px-1.5 text-left text-xs leading-tight outline-none focus-visible:ring-2",
        draggable && "cursor-grab active:cursor-grabbing",
        variant === "month" ? "flex items-center gap-1 py-0.5" : "py-1",
        done && "text-muted-foreground",
        className,
      )}
    >
      {variant === "month" ? (
        <>
          {done ? (
            <Check className="size-3 shrink-0" aria-hidden />
          ) : task.overdue ? (
            <CircleAlert
              className="size-3 shrink-0"
              style={{ color: "var(--viz-bad-text)" }}
              aria-hidden
            />
          ) : null}
          <span className="shrink-0 tabular-nums">{clock(due)}</span>
          {task.priority === "high" && !done && (
            <span
              className="shrink-0 font-bold"
              style={{ color: "var(--viz-bad-text)" }}
              aria-hidden
            >
              !
            </span>
          )}
          <span className={cn("truncate", done && "line-through")}>
            {task.title}
          </span>
        </>
      ) : (
        <>
          <span className="flex items-center gap-1">
            {done ? (
              <Check className="size-3 shrink-0" aria-hidden />
            ) : task.overdue ? (
              <CircleAlert
                className="size-3 shrink-0"
                style={{ color: "var(--viz-bad-text)" }}
                aria-hidden
              />
            ) : null}
            <span className="tabular-nums">{clock(due)}</span>
            {task.priority === "high" && !done && (
              <span
                className="font-semibold"
                style={{ color: "var(--viz-bad-text)" }}
              >
                {i18n("Gấp")}
              </span>
            )}
            {variant === "detail" && (
              <span className="text-muted-foreground truncate">
                · {labelOf(TASK_TYPES, task.task_type)}
              </span>
            )}
          </span>
          <span
            className={cn("line-clamp-2 font-medium", done && "line-through")}
          >
            {task.title}
          </span>
          {variant === "detail" && (contact || phone) && (
            <span className="text-muted-foreground block truncate">
              {[contact, phone].filter(Boolean).join(" · ")}
            </span>
          )}
        </>
      )}
    </button>
  );
}

interface ViewProps {
  days: Date[];
  today: Date | null;
  byDay: Map<string, WorkTask[]>;
  canEdit: boolean;
  dropKey: string | null;
  onOpen: (task: WorkTask) => void;
  onCreate: (due: Date) => void;
  onDragStart: (task: WorkTask) => void;
  onDragEnd: () => void;
  onDropTask: (target: Date, key: string) => void;
  onDragOverKey: (key: string | null) => void;
}

function DayNumber({ day, today }: { day: Date; today: Date | null }) {
  const isToday = !!today && toDateParam(day) === toDateParam(today);
  return (
    <span
      className={cn(
        "inline-flex size-6 items-center justify-center rounded-full text-xs font-medium tabular-nums",
        isToday && "bg-primary text-primary-foreground",
      )}
    >
      {day.getDate()}
    </span>
  );
}

interface MonthProps extends ViewProps {
  cursor: Date;
  isMobile: boolean;
  selectedKey: string | null;
  onSelectDay: (key: string) => void;
  onOpenDay: (day: Date) => void;
}

function MonthView({
  days,
  today,
  byDay,
  canEdit,
  dropKey,
  cursor,
  isMobile,
  selectedKey,
  onSelectDay,
  onOpenDay,
  onOpen,
  onCreate,
  onDragStart,
  onDragEnd,
  onDropTask,
  onDragOverKey,
}: MonthProps) {
  const { tx: i18n } = useLocale();
  return (
    <div role="grid" aria-label={i18n("Lịch tháng")}>
      <div role="row" className="grid grid-cols-7 border-b">
        {WEEKDAY_SHORT.map((label, index) => (
          <div
            key={label}
            role="columnheader"
            className={cn(
              "text-muted-foreground px-2 py-2 text-xs font-medium",
              index === 6 && "text-[color:var(--viz-bad-text)]",
            )}
          >
            {i18n(label)}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7">
        {days.map((day, index) => {
          const key = toDateParam(day);
          const tasks = byDay.get(key) ?? [];
          const inMonth = day.getMonth() === cursor.getMonth();
          const shown = isMobile ? [] : tasks.slice(0, MONTH_CHIPS);
          const rest = tasks.length - shown.length;
          const selected = isMobile && selectedKey === key;
          return (
            <div
              key={key}
              role="gridcell"
              aria-label={i18n("{v0} {v1}/{v2}, {length} việc", { v0: asText(weekdayLong(day)), v1: asText(day.getDate()), v2: asText(day.getMonth() + 1), length: asText(tasks.length) })}
              onClick={() => {
                if (isMobile) onSelectDay(key);
                else if (canEdit)
                  onCreate(defaultDueFor(day, today ?? new Date()));
              }}
              onDragOver={(event: DragEvent) => {
                event.preventDefault();
                onDragOverKey(key);
              }}
              onDrop={(event) => {
                event.preventDefault();
                onDropTask(day, key);
              }}
              className={cn(
                "group relative min-h-[5.5rem] border-b border-r p-1 transition-colors sm:min-h-[7.5rem]",
                index % 7 === 6 && "border-r-0",
                !inMonth && "bg-muted/40",
                canEdit && !isMobile && "hover:bg-muted/50 cursor-pointer",
                isMobile && "cursor-pointer",
                selected && "bg-primary/5 ring-primary/40 ring-1 ring-inset",
                dropKey === key &&
                  "bg-primary/10 ring-primary ring-2 ring-inset",
              )}
            >
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  className={cn(
                    "hover:bg-muted rounded-full",
                    !inMonth && "text-muted-foreground",
                  )}
                  onClick={(event) => {
                    event.stopPropagation();
                    onOpenDay(day);
                  }}
                  aria-label={i18n("Xem ngày {v0}/{v1}", { v0: asText(day.getDate()), v1: asText(day.getMonth() + 1) })}
                >
                  <DayNumber day={day} today={today} />
                </button>
                {canEdit && !isMobile && (
                  <Plus
                    className="text-muted-foreground size-3.5 opacity-0 transition-opacity group-hover:opacity-100"
                    aria-hidden
                  />
                )}
              </div>
              <div className="mt-1 space-y-0.5">
                {shown.map((task) => (
                  <TaskChip
                    key={task.id}
                    task={task}
                    variant="month"
                    draggable={canEdit && task.status === "open"}
                    onOpen={onOpen}
                    onDragStart={onDragStart}
                    onDragEnd={onDragEnd}
                  />
                ))}
                {!isMobile && rest > 0 && (
                  <button
                    type="button"
                    className="text-muted-foreground hover:text-foreground px-1 text-xs"
                    onClick={(event) => {
                      event.stopPropagation();
                      onOpenDay(day);
                    }}
                  >
                    +{rest} {i18n("việc nữa")}
                  </button>
                )}
              </div>
              {/* Điện thoại: ô quá hẹp cho chữ, chỉ hiện chấm theo trạng thái và danh sách nằm dưới lưới */}
              {isMobile && tasks.length > 0 && (
                <div
                  className="mt-1 flex flex-wrap items-center gap-0.5 px-0.5"
                  aria-hidden
                >
                  {tasks.slice(0, 4).map((task) => (
                    <span
                      key={task.id}
                      className="size-1.5 rounded-full"
                      style={{ backgroundColor: tone(task).accent }}
                    />
                  ))}
                  {tasks.length > 4 && (
                    <span className="text-muted-foreground text-[10px] leading-none">
                      +{tasks.length - 4}
                    </span>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** Cụm việc dồn quá nhiều để chia cột: một khối ghi số việc và khoảng giờ, bấm để xem chi tiết theo ngày */
function GroupChip({
  tasks,
  top,
  height,
  onOpen,
}: {
  tasks: WorkTask[];
  top: number;
  height: number;
  onOpen: () => void;
}) {
  const { tx: i18n } = useLocale();
  const times = tasks
    .map((task) => new Date(task.due_at as string).getTime())
    .sort((a, b) => a - b);
  const range = `${clock(new Date(times[0]))} – ${clock(new Date(times[times.length - 1]))}`;
  const open = tasks.filter((task) => task.status === "open");
  const overdue = open.some((task) => task.overdue);
  const accent = overdue
    ? "var(--viz-status-critical)"
    : open.length === 0
      ? "var(--viz-3)"
      : "var(--viz-1)";
  const label = `${tasks.length} việc từ ${range}${overdue ? ", có việc quá hạn" : ""}. Bấm để xem theo ngày`;
  return (
    <button
      type="button"
      title={i18n(label)}
      aria-label={i18n(label)}
      onClick={(event) => {
        event.stopPropagation();
        onOpen();
      }}
      className="focus-visible:ring-ring/60 absolute right-0.5 left-0.5 z-[1] flex flex-col justify-center overflow-hidden rounded-md border-l-[3px] px-1.5 text-left text-xs leading-tight outline-none focus-visible:ring-2"
      style={{
        top,
        height,
        borderLeftColor: accent,
        backgroundColor: `color-mix(in oklab, ${accent} 20%, transparent)`,
      }}
    >
      <span className="flex items-center gap-1 font-semibold">
        {overdue && (
          <CircleAlert
            className="size-3 shrink-0"
            style={{ color: "var(--viz-bad-text)" }}
            aria-hidden
          />
        )}
        {tasks.length} {i18n("việc")}
      </span>
      <span className="text-muted-foreground tabular-nums">{range}</span>
    </button>
  );
}

interface GridProps extends ViewProps {
  mode: "week" | "day";
  onOpenDay: (day: Date) => void;
}

function TimeGridView({
  mode,
  onOpenDay,
  days,
  today,
  byDay,
  canEdit,
  dropKey,
  onOpen,
  onCreate,
  onDragStart,
  onDragEnd,
  onDropTask,
  onDragOverKey,
}: GridProps) {
  const { tx: i18n } = useLocale();
  const hourPx = mode === "day" ? DAY_HOUR_PX : HOUR_PX;
  const scroller = useRef<HTMLDivElement>(null);
  const firstKey = toDateParam(days[0]);
  const nowMinutes = today ? today.getHours() * 60 + today.getMinutes() : null;

  // Mở lưới ở đầu giờ làm việc (hoặc trước việc sớm nhất) thay vì nửa đêm
  useEffect(() => {
    const earliest = days
      .flatMap((day) => byDay.get(toDateParam(day)) ?? [])
      .map((task) => new Date(task.due_at as string).getHours())
      .reduce((lowest, hour) => Math.min(lowest, hour), FIRST_VISIBLE_HOUR);
    if (scroller.current)
      scroller.current.scrollTop = Math.max(0, earliest - 1) * hourPx;
    // Chỉ cuộn lại khi đổi tuần hoặc ngày đang xem, không cuộn lại mỗi lần dữ liệu làm mới
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [firstKey, mode]);

  const columns = `3.25rem repeat(${days.length}, minmax(0, 1fr))`;
  const minWidth = mode === "week" ? "44rem" : undefined;

  return (
    <div
      ref={scroller}
      className="h-[min(42rem,calc(100dvh-20rem))] min-h-[24rem] overflow-auto"
      role="grid"
      aria-label={mode === "week" ? i18n("Lịch tuần") : i18n("Lịch ngày")}
    >
      <div style={{ minWidth }}>
        <div
          role="row"
          className="bg-card sticky top-0 z-20 grid border-b"
          style={{ gridTemplateColumns: columns }}
        >
          <div />
          {days.map((day) => {
            const isToday = !!today && toDateParam(day) === toDateParam(today);
            return (
              <div
                key={toDateParam(day)}
                role="columnheader"
                className="flex flex-col items-center gap-0.5 border-l py-1.5"
              >
                <span className="text-muted-foreground text-xs">
                  {WEEKDAY_SHORT[(day.getDay() + 6) % 7]}
                </span>
                <span
                  className={cn(
                    "inline-flex size-7 items-center justify-center rounded-full text-sm font-medium tabular-nums",
                    isToday && "bg-primary text-primary-foreground",
                  )}
                >
                  {day.getDate()}
                </span>
              </div>
            );
          })}
        </div>

        <div className="grid" style={{ gridTemplateColumns: columns }}>
          <div className="relative" style={{ height: 24 * hourPx }}>
            {Array.from({ length: 24 }, (_, hour) => (
              <span
                key={hour}
                className="text-muted-foreground absolute right-1.5 -translate-y-1/2 text-[11px] tabular-nums"
                style={{
                  top: hour * hourPx,
                  display: hour === 0 ? "none" : undefined,
                }}
              >
                {String(hour).padStart(2, "0")}:00
              </span>
            ))}
          </div>
          {days.map((day) => {
            const key = toDateParam(day);
            const positioned = layoutDay(
              byDay.get(key) ?? [],
              (task) => new Date(task.due_at as string),
              mode === "day" ? MAX_LANES_DAY : MAX_LANES_WEEK,
              hourPx,
            );
            const isToday = !!today && key === toDateParam(today);
            return (
              <div
                key={key}
                role="gridcell"
                aria-label={`${weekdayLong(day)} ${day.getDate()}/${day.getMonth() + 1}`}
                className={cn(
                  "relative border-l",
                  dropKey === key && "bg-primary/10",
                  canEdit && "cursor-pointer",
                )}
                style={{
                  height: 24 * hourPx,
                  backgroundImage: `repeating-linear-gradient(to bottom, transparent 0, transparent ${hourPx - 1}px, var(--border) ${hourPx - 1}px, var(--border) ${hourPx}px)`,
                }}
                onClick={(event) => {
                  if (!canEdit) return;
                  const rect = event.currentTarget.getBoundingClientRect();
                  onCreate(
                    withMinutes(
                      day,
                      minutesFromOffset(event.clientY - rect.top, hourPx),
                    ),
                  );
                }}
                onDragOver={(event: DragEvent) => {
                  event.preventDefault();
                  onDragOverKey(key);
                }}
                onDrop={(event) => {
                  event.preventDefault();
                  const rect = event.currentTarget.getBoundingClientRect();
                  onDropTask(
                    withMinutes(
                      day,
                      minutesFromOffset(event.clientY - rect.top, hourPx),
                    ),
                    key,
                  );
                }}
              >
                {positioned.map(({ item, top, height, lane, lanes, group }) =>
                  group ? (
                    <GroupChip
                      key={`group:${item.id}`}
                      tasks={group}
                      top={top}
                      height={height}
                      onOpen={() => onOpenDay(day)}
                    />
                  ) : (
                    <TaskChip
                      key={item.id}
                      task={item}
                      variant={mode === "day" ? "detail" : "slot"}
                      draggable={canEdit && item.status === "open"}
                      onOpen={onOpen}
                      onDragStart={onDragStart}
                      onDragEnd={onDragEnd}
                      className="absolute"
                      style={{
                        top,
                        height,
                        left: `calc(${(lane / lanes) * 100}% + 2px)`,
                        width: `calc(${100 / lanes}% - 4px)`,
                      }}
                    />
                  ),
                )}
                {isToday && nowMinutes !== null && (
                  <div
                    className="pointer-events-none absolute inset-x-0 z-10 border-t-2"
                    style={{
                      top: (nowMinutes / 60) * hourPx,
                      borderColor: "var(--viz-status-critical)",
                    }}
                    aria-hidden
                  >
                    <span
                      className="absolute -top-[5px] -left-1 size-2 rounded-full"
                      style={{ backgroundColor: "var(--viz-status-critical)" }}
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function LegendItem({ accent, label }: { accent: string; label: string }) {
  const { tx: i18n } = useLocale();
  return (
    <li className="flex items-center gap-1.5">
      <span
        aria-hidden
        className="h-3 w-1 rounded-full"
        style={{ backgroundColor: accent }}
      />
      {i18n(label)}
    </li>
  );
}

export function TaskCalendar({
  canEdit,
  onShowList,
}: {
  canEdit: boolean;
  /** Chuyển về danh sách (để xem việc chưa đặt hạn) */
  onShowList: () => void;
}) {
  const { tx: i18n } = useLocale();
  const [query, setQuery] = useQueryParams({
    cal: withDefault(StringParam, "month"),
    date: StringParam,
    who: withDefault(StringParam, "me"),
  });
  const now = useNow();
  const isMobile = useIsMobile();
  const mode: CalendarMode = parseMode(query.cal);
  const cursor = useMemo(
    () => parseDateParam(query.date, new Date()),
    [query.date],
  );
  const range = useMemo(() => visibleRange(mode, cursor), [mode, cursor]);
  const [showDone, setShowDone] = useState(true);
  const [creating, setCreating] = useState<Date | null>(null);
  const [editing, setEditing] = useState<WorkTask | null>(null);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [dropKey, setDropKey] = useState<string | null>(null);
  const dragging = useRef<WorkTask | null>(null);
  const update = useUpdateWorkTask();
  const { data: people = [] } = useTaskAssignees();

  const { data, isLoading, isError, isFetching, refetch } = useWorkTaskCalendar(
    {
      start: range.start.toISOString(),
      end: range.end.toISOString(),
      assignee: query.who === WHO_ALL ? undefined : query.who,
      include_done: showDone,
    },
  );

  const byDay = useMemo(() => {
    const map = new Map<string, WorkTask[]>();
    for (const task of data?.items ?? []) {
      if (!task.due_at) continue;
      const key = toDateParam(new Date(task.due_at));
      map.set(key, [...(map.get(key) ?? []), task]);
    }
    return map;
  }, [data]);

  const setCursor = (date: Date) => setQuery({ date: toDateParam(date) });
  const title = rangeTitle(mode, cursor);
  const todayKey = now ? toDateParam(now) : null;
  const selectedDay = selectedKey ?? todayKey;
  const selectedTasks = selectedDay ? (byDay.get(selectedDay) ?? []) : [];

  /** Kéo việc sang ô khác: đổi hạn, cho phép hoàn tác. Server tự reset mốc nhắc theo hạn mới. */
  const reschedule = (target: Date) => {
    const task = dragging.current;
    dragging.current = null;
    setDropKey(null);
    if (!task || !task.due_at) return;
    const previous = new Date(task.due_at);
    const next = mode === "month" ? moveToDay(previous, target) : target;
    if (next.getTime() === previous.getTime()) return;
    update.mutate(
      { id: task.id, payload: { due_at: next.toISOString() } },
      {
        onSuccess: () =>
          toast.success(i18n("Đã chuyển hạn sang {v0}", { v0: asText(dayLabel(next)) }), {
            action: {
              label: i18n("Hoàn tác"),
              onClick: () =>
                update.mutate({
                  id: task.id,
                  payload: { due_at: previous.toISOString() },
                }),
            },
          }),
      },
    );
  };

  const viewProps: ViewProps = {
    days: range.days,
    today: now,
    byDay,
    canEdit,
    dropKey,
    onOpen: setEditing,
    onCreate: setCreating,
    onDragStart: (task) => {
      dragging.current = task;
    },
    onDragEnd: () => {
      dragging.current = null;
      setDropKey(null);
    },
    onDropTask: (target) => reschedule(target),
    onDragOverKey: setDropKey,
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setCursor(new Date())}
          >
            {i18n("Hôm nay")}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-8"
            aria-label={i18n("Trước")}
            onClick={() => setCursor(shiftCursor(mode, cursor, -1))}
          >
            <ChevronLeft className="size-4" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-8"
            aria-label="Sau"
            onClick={() => setCursor(shiftCursor(mode, cursor, 1))}
          >
            <ChevronRight className="size-4" />
          </Button>
        </div>
        <h2
          className="min-w-0 flex-1 text-base font-semibold tracking-tight sm:text-lg"
          aria-live="polite"
        >
          {title}
        </h2>
        <Select
          value={query.who}
          onValueChange={(value) => setQuery({ who: value })}
        >
          <SelectTrigger className="w-40" aria-label={i18n("Người phụ trách")}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="me">{i18n("Của tôi")}</SelectItem>
            <SelectItem value={WHO_ALL}>{i18n("Mọi người")}</SelectItem>
            <SelectItem value="none">{i18n("Chưa giao")}</SelectItem>
            {people.length > 0 && <SelectSeparator />}
            {people.map((person) => (
              <SelectItem key={person.id} value={person.id}>
                {person.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <ToggleGroup
          type="single"
          variant="outline"
          size="sm"
          value={mode}
          onValueChange={(value) => value && setQuery({ cal: value })}
          aria-label={i18n("Kiểu xem lịch")}
        >
          {CALENDAR_MODES.map((item) => (
            <ToggleGroupItem key={item.key} value={item.key} className="px-3">
              {i18n(item.label)}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </div>

      <div className="text-muted-foreground flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-xs">
        <ul
          className="flex flex-wrap items-center gap-x-4 gap-y-1"
          aria-label={i18n("Chú thích")}
        >
          <LegendItem accent="var(--viz-1)" label={i18n("Cần làm")} />
          <LegendItem accent="var(--viz-status-critical)" label={i18n("Quá hạn")} />
          <LegendItem accent="var(--viz-3)" label={i18n("Đã xong")} />
        </ul>
        <label className="flex cursor-pointer items-center gap-2">
          <Switch
            checked={showDone}
            onCheckedChange={setShowDone}
            aria-label={i18n("Hiện việc đã xong")}
          />
          {i18n("Hiện việc đã xong")}
        </label>
      </div>

      {(data?.no_due_open ?? 0) > 0 && (
        <p className="bg-muted/50 text-muted-foreground rounded-lg px-3 py-2 text-xs">
          {data?.no_due_open} {i18n("việc đang mở chưa đặt hạn nên không hiện trên lịch.")}{" "}
          <button
            type="button"
            className="text-primary font-medium hover:underline"
            onClick={onShowList}
          >
            {i18n("Xem trong danh sách")}
          </button>
        </p>
      )}
      {data?.truncated && (
        <p
          className="rounded-lg px-3 py-2 text-xs"
          style={{
            backgroundColor:
              "color-mix(in oklab, var(--viz-4) 14%, transparent)",
          }}
        >
          {i18n("Khoảng này có quá nhiều việc nên chỉ hiện")} {data.items.length} {i18n("việc đầu tiên. Chọn một người phụ trách hoặc xem theo tuần.")}
        </p>
      )}

      <div
        className="bg-card overflow-hidden rounded-xl border shadow-xs transition-opacity"
        style={{ opacity: isFetching && !isLoading ? 0.7 : 1 }}
      >
        {!now || isLoading ? (
          <div className="space-y-2 p-4">
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-64 w-full" />
          </div>
        ) : isError ? (
          <div className="flex flex-col items-center gap-3 py-14 text-center">
            <p className="text-muted-foreground text-sm">
              {i18n("Chưa tải được lịch công việc.")}
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void refetch()}
            >
              {i18n("Thử lại")}
            </Button>
          </div>
        ) : mode === "month" ? (
          <MonthView
            {...viewProps}
            cursor={cursor}
            isMobile={isMobile}
            selectedKey={selectedDay}
            onSelectDay={setSelectedKey}
            onOpenDay={(day) =>
              setQuery({ cal: "day", date: toDateParam(day) })
            }
          />
        ) : (
          <TimeGridView
            {...viewProps}
            mode={mode}
            onOpenDay={(day) =>
              setQuery({ cal: "day", date: toDateParam(day) })
            }
          />
        )}
      </div>

      {isMobile && mode === "month" && selectedDay && now && (
        <section
          className="bg-card space-y-2 rounded-xl border p-3 shadow-xs"
          aria-label={i18n("Việc trong ngày đã chọn")}
        >
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold">
              {weekdayLong(parseDateParam(selectedDay, now))},{" "}
              {parseDateParam(selectedDay, now).getDate()}/
              {parseDateParam(selectedDay, now).getMonth() + 1}
            </h3>
            {canEdit && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() =>
                  setCreating(
                    defaultDueFor(parseDateParam(selectedDay, now), now),
                  )
                }
              >
                <Plus className="size-4" /> {i18n("Thêm việc")}
              </Button>
            )}
          </div>
          {selectedTasks.length === 0 ? (
            <p className="text-muted-foreground py-3 text-center text-sm">
              {i18n("Ngày này chưa có việc nào.")}
            </p>
          ) : (
            <ul className="space-y-1.5">
              {selectedTasks.map((task) => (
                <li key={task.id}>
                  <TaskChip
                    task={task}
                    variant="detail"
                    draggable={false}
                    onOpen={setEditing}
                    onDragStart={() => undefined}
                    onDragEnd={() => undefined}
                  />
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {creating && (
        <TaskFormDialog
          prefill={{
            due_at: creating.toISOString(),
            context: `Việc mới lúc ${dayLabel(creating)}`,
          }}
          onClose={() => setCreating(null)}
        />
      )}
      {editing && (
        <TaskFormDialog task={editing} onClose={() => setEditing(null)} />
      )}
    </div>
  );
}
