"use client";



import { asText } from "@/lib/i18n/translate";
import { useLocale } from "@/contexts/locale-context";
import {
  CalendarOff,
  CalendarPlus,
  LoaderCircle,
  Plus,
  Trash2,
  UserCheck,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Panel } from "@/features/analytics/components/kit/panel";
import {
  useAddOverride,
  useDeleteOverride,
  useDeleteShift,
  useRoster,
  useSaveShift,
} from "@/hooks/chat-queue/use-chat-shifts";
import { useTaskAssignees } from "@/hooks/work-task/use-work-tasks";
import { cn } from "@/lib/utils";
import type {
  ChatShift,
  ShiftOverride,
  ShiftRole,
} from "@/services/chat-queue/service";
import {
  SHIFT_COLORS,
  SHIFT_HOUR_PX,
  SHIFT_WEEKDAYS,
  dayString,
  placeSegments,
  shiftSegments,
  toMinutes,
  weekdayOf,
} from "./shift-layout";

const ALL_SHIFTS = "__all";

function colorOf(shift: ChatShift) {
  return shift.color || SHIFT_COLORS[0];
}

function useNow() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const timer = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(timer);
  }, []);
  return now;
}

// ─── Lưới tuần ─────────────────────────────────────────────────────────────────

function WeekGrid({
  shifts,
  onEdit,
}: {
  shifts: ChatShift[];
  onEdit: (shift: ChatShift) => void;
}) {
  const { tx: i18n } = useLocale();
  const now = useNow();
  const scroller = useRef<HTMLDivElement>(null);
  const today = now ? weekdayOf(now) : -1;
  const nowMinutes = now ? now.getHours() * 60 + now.getMinutes() : null;
  const byDay = useMemo(() => {
    const segments = shifts.flatMap(shiftSegments);
    return Array.from({ length: 7 }, (_, weekday) =>
      placeSegments(segments.filter((segment) => segment.weekday === weekday)),
    );
  }, [shifts]);

  useEffect(() => {
    if (scroller.current) scroller.current.scrollTop = 6 * SHIFT_HOUR_PX;
  }, []);

  return (
    <div
      ref={scroller}
      className="bg-card h-[min(36rem,70dvh)] overflow-auto rounded-xl border"
      role="grid"
      aria-label={i18n("Lịch ca trực theo tuần")}
    >
      <div className="min-w-[44rem]">
        <div
          role="row"
          className="bg-card sticky top-0 z-20 grid border-b"
          style={{ gridTemplateColumns: "3rem repeat(7, minmax(0, 1fr))" }}
        >
          <div />
          {SHIFT_WEEKDAYS.map((label, index) => (
            <div
              key={label}
              role="columnheader"
              className={cn(
                "border-l py-2 text-center text-xs font-medium",
                index === today ? "text-primary" : "text-muted-foreground",
                index === 6 &&
                  index !== today &&
                  "text-[color:var(--viz-bad-text)]",
              )}
            >
              {i18n(label)}
            </div>
          ))}
        </div>
        <div
          className="grid"
          style={{ gridTemplateColumns: "3rem repeat(7, minmax(0, 1fr))" }}
        >
          <div className="relative" style={{ height: 24 * SHIFT_HOUR_PX }}>
            {Array.from({ length: 23 }, (_, index) => (
              <span
                key={index}
                className="text-muted-foreground absolute right-1.5 -translate-y-1/2 text-[11px] tabular-nums"
                style={{ top: (index + 1) * SHIFT_HOUR_PX }}
              >
                {String(index + 1).padStart(2, "0")}:00
              </span>
            ))}
          </div>
          {byDay.map((segments, weekday) => (
            <div
              key={weekday}
              role="gridcell"
              className={cn(
                "relative border-l",
                weekday === today && "bg-primary/5",
              )}
              style={{
                height: 24 * SHIFT_HOUR_PX,
                backgroundImage: `repeating-linear-gradient(to bottom, transparent 0, transparent ${SHIFT_HOUR_PX - 1}px, var(--border) ${SHIFT_HOUR_PX - 1}px, var(--border) ${SHIFT_HOUR_PX}px)`,
              }}
            >
              {segments.map((segment) => {
                const color = colorOf(segment.shift);
                const primary = segment.shift.members.filter(
                  (member) => member.role === "primary",
                );
                return (
                  <button
                    key={`${segment.shift.id}:${segment.weekday}:${segment.continued}`}
                    type="button"
                    onClick={() => onEdit(segment.shift)}
                    title={`${segment.shift.name} ${segment.shift.start_time} – ${segment.shift.end_time}${segment.shift.is_active ? "" : i18n(" (tạm dừng)")}`}
                    className={cn(
                      "focus-visible:ring-ring/60 absolute overflow-hidden rounded-md border-l-[3px] px-1.5 py-1 text-left text-[11px] leading-tight outline-none focus-visible:ring-2",
                      !segment.shift.is_active && "opacity-50",
                    )}
                    style={{
                      top: (segment.start / 60) * SHIFT_HOUR_PX,
                      height: Math.max(
                        ((segment.end - segment.start) / 60) * SHIFT_HOUR_PX -
                          2,
                        18,
                      ),
                      left: `calc(${(segment.lane / segment.lanes) * 100}% + 2px)`,
                      width: `calc(${100 / segment.lanes}% - 4px)`,
                      borderLeftColor: color,
                      backgroundColor: `color-mix(in oklab, ${color} 16%, transparent)`,
                    }}
                  >
                    <span className="block truncate font-semibold">
                      {segment.continued ? "↳ " : ""}
                      {segment.shift.name}
                    </span>
                    <span className="text-muted-foreground block truncate tabular-nums">
                      {segment.shift.start_time} – {segment.shift.end_time}
                    </span>
                    {segment.end - segment.start >= 90 && (
                      <span className="text-muted-foreground block truncate">
                        {primary.length
                          ? primary.map((m) => m.name).join(", ")
                          : i18n("Chưa có người")}
                      </span>
                    )}
                  </button>
                );
              })}
              {weekday === today && nowMinutes !== null && (
                <div
                  className="pointer-events-none absolute inset-x-0 z-10 border-t-2"
                  style={{
                    top: (nowMinutes / 60) * SHIFT_HOUR_PX,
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
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Hộp thoại ca ──────────────────────────────────────────────────────────────

function ShiftDialog({
  shift,
  onClose,
}: {
  shift: ChatShift | null;
  onClose: () => void;
}) {
  const { tx: i18n } = useLocale();
  const { data: people = [] } = useTaskAssignees();
  const save = useSaveShift();
  const remove = useDeleteShift();
  const [name, setName] = useState(shift?.name ?? "");
  const [color, setColor] = useState(shift?.color ?? SHIFT_COLORS[0]);
  const [start, setStart] = useState(shift?.start_time ?? "08:00");
  const [end, setEnd] = useState(shift?.end_time ?? "17:00");
  const [days, setDays] = useState<number[]>(
    shift?.weekdays ?? [0, 1, 2, 3, 4],
  );
  const [active, setActive] = useState(shift?.is_active ?? true);
  const [members, setMembers] = useState<Record<string, ShiftRole>>(
    Object.fromEntries(
      (shift?.members ?? []).map((member) => [member.user_id, member.role]),
    ),
  );

  const overnight = !!start && !!end && toMinutes(end) < toMinutes(start);
  const invalid =
    !name.trim() || !start || !end || start === end || days.length === 0;
  const toggleDay = (day: number) =>
    setDays((prev) =>
      prev.includes(day)
        ? prev.filter((item) => item !== day)
        : [...prev, day].sort(),
    );

  const submit = () =>
    save.mutate(
      {
        id: shift?.id ?? null,
        payload: {
          name: name.trim(),
          color,
          start_time: start,
          end_time: end,
          weekdays: days,
          is_active: active,
          members: Object.entries(members).map(([user_id, role]) => ({
            user_id,
            role,
          })),
        },
      },
      { onSuccess: onClose },
    );

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{shift ? i18n("Sửa ca trực") : i18n("Thêm ca trực")}</DialogTitle>
          <DialogDescription>
            {i18n("Ca lặp lại hằng tuần, giờ theo múi giờ của doanh nghiệp.")}
          </DialogDescription>
        </DialogHeader>
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            if (!invalid) submit();
          }}
        >
          <div className="space-y-2">
            <Label htmlFor="shift-name">{i18n("Tên ca")}</Label>
            <Input
              id="shift-name"
              autoFocus
              value={name}
              maxLength={60}
              onChange={(event) => setName(event.target.value)}
              placeholder={i18n("Ví dụ: Ca sáng, Ca đêm")}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="shift-start">{i18n("Bắt đầu")}</Label>
              <Input
                id="shift-start"
                type="time"
                value={start}
                onChange={(event) => setStart(event.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="shift-end">{i18n("Kết thúc")}</Label>
              <Input
                id="shift-end"
                type="time"
                value={end}
                onChange={(event) => setEnd(event.target.value)}
              />
            </div>
          </div>
          {overnight && (
            <p className="text-muted-foreground text-xs">
              {i18n("Ca xuyên đêm: phần sau nửa đêm tính vào ca của ngày bắt đầu.")}
            </p>
          )}

          <div className="space-y-2">
            <Label>{i18n("Các ngày trong tuần")}</Label>
            <div
              className="flex flex-wrap gap-1.5"
              role="group"
              aria-label={i18n("Các ngày trong tuần")}
            >
              {SHIFT_WEEKDAYS.map((label, index) => (
                <button
                  key={label}
                  type="button"
                  aria-pressed={days.includes(index)}
                  onClick={() => toggleDay(index)}
                  className={cn(
                    "focus-visible:ring-ring/60 h-9 min-w-10 rounded-md border px-2 text-sm outline-none focus-visible:ring-2",
                    days.includes(index)
                      ? "bg-primary text-primary-foreground border-primary"
                      : "hover:bg-muted",
                  )}
                >
                  {i18n(label)}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <Label>{i18n("Màu hiển thị")}</Label>
            <div className="flex gap-2" role="radiogroup" aria-label={i18n("Màu ca")}>
              {SHIFT_COLORS.map((item) => (
                <button
                  key={item}
                  type="button"
                  role="radio"
                  aria-checked={color === item}
                  aria-label={i18n("Màu {item}", { item: asText(item) })}
                  onClick={() => setColor(item)}
                  className={cn(
                    "focus-visible:ring-ring/60 size-7 rounded-full border-2 outline-none focus-visible:ring-2",
                    color === item ? "border-foreground" : "border-transparent",
                  )}
                  style={{ backgroundColor: item }}
                />
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <Label>{i18n("Người trực")}</Label>
            <p className="text-muted-foreground text-xs">
              {i18n("Người chính nhận chat trước. Người dự phòng nhận khi không còn người chính rảnh.")}
            </p>
            <ul className="max-h-52 divide-y overflow-y-auto rounded-lg border">
              {people.length === 0 && (
                <li className="text-muted-foreground p-3 text-sm">
                  {i18n("Chưa có nhân viên.")}
                </li>
              )}
              {people.map((person) => {
                const role = members[person.id];
                return (
                  <li
                    key={person.id}
                    className="flex items-center gap-3 px-3 py-2"
                  >
                    <Checkbox
                      id={`m-${person.id}`}
                      checked={!!role}
                      onCheckedChange={(checked) =>
                        setMembers((prev) => {
                          const next = { ...prev };
                          if (checked) next[person.id] = "primary";
                          else delete next[person.id];
                          return next;
                        })
                      }
                    />
                    <Label
                      htmlFor={`m-${person.id}`}
                      className="min-w-0 flex-1 cursor-pointer truncate text-sm font-normal"
                    >
                      {person.name}
                    </Label>
                    {role && (
                      <Select
                        value={role}
                        onValueChange={(value) =>
                          setMembers((prev) => ({
                            ...prev,
                            [person.id]: value as ShiftRole,
                          }))
                        }
                      >
                        <SelectTrigger
                          className="h-8 w-32"
                          aria-label={i18n("Vai trò của {name}", { name: asText(person.name) })}
                        >
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="primary">{i18n("Chính")}</SelectItem>
                          <SelectItem value="backup">{i18n("Dự phòng")}</SelectItem>
                        </SelectContent>
                      </Select>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>

          <label className="flex cursor-pointer items-center justify-between gap-3 text-sm">
            <span>
              {i18n("Đang áp dụng")}
              <span className="text-muted-foreground block text-xs">
                {i18n("Tắt để tạm dừng ca mà không xóa.")}
              </span>
            </span>
            <Switch
              checked={active}
              onCheckedChange={setActive}
              aria-label={i18n("Đang áp dụng")}
            />
          </label>

          <DialogFooter className="gap-2 sm:justify-between">
            {shift ? (
              <Button
                type="button"
                variant="ghost"
                className="text-[color:var(--viz-bad-text)]"
                disabled={remove.isPending}
                onClick={() => remove.mutate(shift.id, { onSuccess: onClose })}
              >
                <Trash2 className="size-4" aria-hidden /> {i18n("Xóa ca")}
              </Button>
            ) : (
              <span />
            )}
            <div className="flex gap-2">
              <Button type="button" variant="outline" onClick={onClose}>
                {i18n("Hủy")}
              </Button>
              <Button type="submit" disabled={invalid || save.isPending}>
                {save.isPending && (
                  <LoaderCircle className="size-4 animate-spin" aria-hidden />
                )}
                {i18n("Lưu")}
              </Button>
            </div>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// ─── Ngoại lệ ──────────────────────────────────────────────────────────────────

function OverrideDialog({
  shifts,
  onClose,
}: {
  shifts: ChatShift[];
  onClose: () => void;
}) {
  const { tx: i18n } = useLocale();
  const { data: people = [] } = useTaskAssignees();
  const add = useAddOverride();
  const [user, setUser] = useState("");
  const [day, setDay] = useState(() => dayString(new Date()));
  const [kind, setKind] = useState<"leave" | "extra">("leave");
  const [shiftId, setShiftId] = useState(ALL_SHIFTS);
  const [note, setNote] = useState("");
  const invalid = !user || !day || (kind === "extra" && shiftId === ALL_SHIFTS);

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{i18n("Thêm ngoại lệ")}</DialogTitle>
          <DialogDescription>
            {i18n("Nghỉ phép bỏ người khỏi ca của ngày đó. Trực thêm thêm người vào một ca trong ngày đó.")}
          </DialogDescription>
        </DialogHeader>
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            if (invalid) return;
            add.mutate(
              {
                user_id: user,
                day,
                kind,
                shift_id: shiftId === ALL_SHIFTS ? null : shiftId,
                note: note.trim() || null,
              },
              { onSuccess: onClose },
            );
          }}
        >
          <ToggleGroup
            type="single"
            variant="outline"
            value={kind}
            onValueChange={(value) =>
              value && setKind(value as "leave" | "extra")
            }
            aria-label={i18n("Loại ngoại lệ")}
            className="w-full"
          >
            <ToggleGroupItem value="leave" className="flex-1 gap-1.5">
              <CalendarOff className="size-4" aria-hidden /> {i18n("Nghỉ phép")}
            </ToggleGroupItem>
            <ToggleGroupItem value="extra" className="flex-1 gap-1.5">
              <CalendarPlus className="size-4" aria-hidden /> {i18n("Trực thêm")}
            </ToggleGroupItem>
          </ToggleGroup>
          <div className="space-y-2">
            <Label>{i18n("Nhân viên")}</Label>
            <Select value={user} onValueChange={setUser}>
              <SelectTrigger className="w-full" aria-label={i18n("Nhân viên")}>
                <SelectValue placeholder={i18n("Chọn nhân viên")} />
              </SelectTrigger>
              <SelectContent>
                {people.map((person) => (
                  <SelectItem key={person.id} value={person.id}>
                    {person.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="override-day">{i18n("Ngày")}</Label>
              <Input
                id="override-day"
                type="date"
                value={day}
                onChange={(event) => setDay(event.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Ca</Label>
              <Select value={shiftId} onValueChange={setShiftId}>
                <SelectTrigger className="w-full" aria-label="Ca">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {kind === "leave" && (
                    <SelectItem value={ALL_SHIFTS}>
                      {i18n("Mọi ca trong ngày")}
                    </SelectItem>
                  )}
                  {shifts.map((shift) => (
                    <SelectItem key={shift.id} value={shift.id}>
                      {shift.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="override-note">{i18n("Ghi chú")}</Label>
            <Input
              id="override-note"
              value={note}
              maxLength={255}
              onChange={(event) => setNote(event.target.value)}
              placeholder={i18n("Không bắt buộc")}
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              {i18n("Hủy")}
            </Button>
            <Button type="submit" disabled={invalid || add.isPending}>
              {add.isPending && (
                <LoaderCircle className="size-4 animate-spin" aria-hidden />
              )}
              {i18n("Thêm")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function formatDay(value: string) {
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  return `${SHIFT_WEEKDAYS[weekdayOf(date)]} ${String(day).padStart(2, "0")}/${String(month).padStart(2, "0")}`;
}

// ─── Trang ─────────────────────────────────────────────────────────────────────

export function ChatShiftsSettings() {
  const { tx: i18n } = useLocale();
  const range = useMemo(() => {
    const from = new Date();
    const to = new Date();
    to.setDate(to.getDate() + 13);
    return { from: dayString(from), to: dayString(to) };
  }, []);
  const { data, isLoading, isError, refetch } = useRoster(range.from, range.to);
  const removeOverride = useDeleteOverride();
  const [editing, setEditing] = useState<ChatShift | null>(null);
  const [creating, setCreating] = useState(false);
  const [adding, setAdding] = useState(false);

  if (isLoading) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-24 rounded-xl" />
        <Skeleton className="h-96 rounded-xl" />
      </div>
    );
  }
  if (isError || !data) {
    return (
      <div className="flex flex-col items-center gap-3 py-12 text-center">
        <p className="text-muted-foreground text-sm">
          {i18n("Chưa tải được lịch trực.")}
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
    );
  }

  const { on_duty: duty } = data;
  const running = data.shifts.filter((shift) => duty.shifts.includes(shift.id));
  const shiftName = (id: string | null) =>
    id
      ? (data.shifts.find((shift) => shift.id === id)?.name ?? "Ca đã xóa")
      : "Mọi ca";

  return (
    <div className="space-y-5">
      <Panel
        title={
          <span className="flex items-center gap-2">
            <UserCheck className="size-4" aria-hidden /> {i18n("Đang trực bây giờ")}
          </span>
        }
        actions={
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="gap-1.5"
              onClick={() => setAdding(true)}
              disabled={data.shifts.length === 0}
            >
              <CalendarOff className="size-4" aria-hidden /> {i18n("Ngoại lệ")}
            </Button>
            <Button
              type="button"
              size="sm"
              className="gap-1.5"
              onClick={() => setCreating(true)}
            >
              <Plus className="size-4" aria-hidden /> {i18n("Thêm ca")}
            </Button>
          </div>
        }
      >
        {duty.shifts.length === 0 ? (
          <p className="text-sm" style={{ color: "var(--viz-warn-text)" }}>
            {i18n("Lúc này không có ca nào chạy. Kênh dùng chế độ Ca trực sẽ để mọi người tự nhận chat và báo quản trị viên.")}
          </p>
        ) : (
          <div className="space-y-2 text-sm">
            <p className="flex flex-wrap items-center gap-1.5">
              {running.map((shift) => (
                <Badge
                  key={shift.id}
                  variant="outline"
                  className="gap-1.5"
                  style={{ borderColor: colorOf(shift) }}
                >
                  <span
                    aria-hidden
                    className="size-2 rounded-full"
                    style={{ backgroundColor: colorOf(shift) }}
                  />
                  {shift.name} · {shift.start_time} – {shift.end_time}
                </Badge>
              ))}
            </p>
            <p>
              <span className="text-muted-foreground">{i18n("Chính:")} </span>
              {duty.primary.length ? (
                duty.primary.map((person) => person.name).join(", ")
              ) : (
                <span className="text-muted-foreground">
                  {i18n("chưa có ai (nghỉ phép hoặc chưa xếp)")}
                </span>
              )}
            </p>
            {duty.backup.length > 0 && (
              <p>
                <span className="text-muted-foreground">{i18n("Dự phòng:")} </span>
                {duty.backup.map((person) => person.name).join(", ")}
              </p>
            )}
          </div>
        )}
      </Panel>

      {data.shifts.length === 0 ? (
        <div className="bg-card flex flex-col items-center gap-3 rounded-xl border px-4 py-14 text-center">
          <p className="text-sm font-medium">{i18n("Chưa có ca trực nào")}</p>
          <p className="text-muted-foreground max-w-sm text-xs">
            {i18n("Thêm ca để chế độ Ca trực biết ai nhận chat vào giờ nào.")}
          </p>
          <Button type="button" size="sm" onClick={() => setCreating(true)}>
            <Plus className="size-4" aria-hidden /> {i18n("Thêm ca đầu tiên")}
          </Button>
        </div>
      ) : (
        <WeekGrid shifts={data.shifts} onEdit={setEditing} />
      )}

      <Panel
        title={i18n("Ngoại lệ 14 ngày tới")}
        description={i18n("Nghỉ phép và trực thêm theo ngày, không đổi lịch tuần.")}
      >
        {data.overrides.length === 0 ? (
          <p className="text-muted-foreground text-sm">{i18n("Chưa có ngoại lệ nào.")}</p>
        ) : (
          <ul className="divide-y">
            {data.overrides.map((item: ShiftOverride) => (
              <li
                key={item.id}
                className="flex items-center gap-3 py-2 text-sm"
              >
                <Badge
                  variant={item.kind === "leave" ? "secondary" : "outline"}
                  className="shrink-0"
                >
                  {item.kind === "leave" ? i18n("Nghỉ phép") : i18n("Trực thêm")}
                </Badge>
                <span className="min-w-0 flex-1 truncate">
                  <span className="font-medium">
                    {item.name ?? i18n("Nhân viên")}
                  </span>
                  <span className="text-muted-foreground">
                    {" "}
                    · {formatDay(item.day)} · {shiftName(item.shift_id)}
                  </span>
                  {item.note && (
                    <span className="text-muted-foreground">
                      {" "}
                      · {item.note}
                    </span>
                  )}
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="size-8 shrink-0"
                  aria-label={i18n("Xóa ngoại lệ")}
                  disabled={removeOverride.isPending}
                  onClick={() => removeOverride.mutate(item.id)}
                >
                  <Trash2 className="size-4" aria-hidden />
                </Button>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      {(creating || editing) && (
        <ShiftDialog
          key={editing?.id ?? "new"}
          shift={editing}
          onClose={() => (setEditing(null), setCreating(false))}
        />
      )}
      {adding && (
        <OverrideDialog shifts={data.shifts} onClose={() => setAdding(false)} />
      )}
    </div>
  );
}
