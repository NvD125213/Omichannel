import { tr, asText } from "@/lib/i18n/translate";
import {
  addDays,
  addMonths,
  endOfMonth,
  format,
  isValid,
  parse,
  startOfDay,
  startOfMonth,
  startOfWeek,
} from "date-fns";

export type CalendarMode = "month" | "week" | "day";

export const CALENDAR_MODES: { key: CalendarMode; label: string }[] = [
  { key: "month", label: "Tháng" },
  { key: "week", label: "Tuần" },
  { key: "day", label: "Ngày" },
];

/** Tuần bắt đầu từ thứ Hai, theo thói quen ở Việt Nam */
const WEEK_OPTIONS = { weekStartsOn: 1 as const };

export const WEEKDAY_SHORT = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];
const WEEKDAY_LONG = [
  "Chủ nhật",
  "Thứ hai",
  "Thứ ba",
  "Thứ tư",
  "Thứ năm",
  "Thứ sáu",
  "Thứ bảy",
];

/** Chiều cao một giờ trên lưới tuần/ngày (px) */
export const HOUR_PX = 56;
/** Lịch ngày chỉ có một cột nên rộng rãi hơn: mỗi giờ cao hơn để chip ba dòng (giờ, tên việc, khách) đọc đủ */
export const DAY_HOUR_PX = 72;
/** Việc có hạn là một thời điểm, nên chiếm một khoảng cố định để đọc được; hai việc gần nhau hơn mức này xếp cạnh nhau */
export const SLOT_MINUTES = 50;
const SNAP_MINUTES = 15;

export function weekdayLong(date: Date) {
  return WEEKDAY_LONG[date.getDay()];
}

export function toDateParam(date: Date) {
  return format(date, "yyyy-MM-dd");
}

/** "2026-11-12" → ngày đó lúc 00:00 giờ máy; sai dạng thì trả `fallback` */
export function parseDateParam(
  value: string | null | undefined,
  fallback: Date,
) {
  if (!value) return startOfDay(fallback);
  const parsed = parse(value, "yyyy-MM-dd", new Date(0));
  return isValid(parsed) ? parsed : startOfDay(fallback);
}

export function parseMode(value: string | null | undefined): CalendarMode {
  return value === "week" || value === "day" ? value : "month";
}

export interface VisibleRange {
  /** Ngày đầu, 00:00 */
  start: Date;
  /** Ngày sau ngày cuối, 00:00 (không bao gồm) */
  end: Date;
  days: Date[];
}

/** Các ngày hiện trên lưới. Tháng luôn tròn tuần (5 hoặc 6 hàng), nên có thể gồm ngày của tháng kề. */
export function visibleRange(mode: CalendarMode, cursor: Date): VisibleRange {
  const anchor = startOfDay(cursor);
  let first: Date;
  let count: number;
  if (mode === "day") {
    first = anchor;
    count = 1;
  } else if (mode === "week") {
    first = startOfWeek(anchor, WEEK_OPTIONS);
    count = 7;
  } else {
    first = startOfWeek(startOfMonth(anchor), WEEK_OPTIONS);
    const lastWeekStart = startOfWeek(endOfMonth(anchor), WEEK_OPTIONS);
    count =
      Math.round((lastWeekStart.getTime() - first.getTime()) / 86_400_000) + 7;
  }
  const days = Array.from({ length: count }, (_, index) =>
    addDays(first, index),
  );
  return { start: first, end: addDays(first, count), days };
}

export function shiftCursor(
  mode: CalendarMode,
  cursor: Date,
  direction: 1 | -1,
) {
  if (mode === "month") return addMonths(cursor, direction);
  return addDays(cursor, (mode === "week" ? 7 : 1) * direction);
}

export function rangeTitle(mode: CalendarMode, cursor: Date) {
  if (mode === "month")
    return tr("Tháng {v0}, {v1}", {
      v0: asText(cursor.getMonth() + 1),
      v1: asText(cursor.getFullYear()),
    });
  if (mode === "day") {
    return tr("{v0}, {v1} tháng {v2}, {v3}", {
      v0: asText(weekdayLong(cursor)),
      v1: asText(cursor.getDate()),
      v2: asText(cursor.getMonth() + 1),
      v3: asText(cursor.getFullYear()),
    });
  }
  const { days } = visibleRange("week", cursor);
  const first = days[0];
  const last = days[6];
  if (first.getMonth() === last.getMonth()) {
    return tr("{v0} – {v1} tháng {v2}, {v3}", {
      v0: asText(first.getDate()),
      v1: asText(last.getDate()),
      v2: asText(last.getMonth() + 1),
      v3: asText(last.getFullYear()),
    });
  }
  const year =
    first.getFullYear() === last.getFullYear()
      ? `${last.getFullYear()}`
      : `${first.getFullYear()} – ${last.getFullYear()}`;
  return `${first.getDate()}/${first.getMonth() + 1} – ${last.getDate()}/${last.getMonth() + 1}, ${year}`;
}

export interface Positioned<T> {
  item: T;
  /** px từ đầu ngày */
  top: number;
  height: number;
  /** Cột (0 là trái nhất) và tổng số cột trong cụm việc chồng nhau */
  lane: number;
  lanes: number;
  /** Có giá trị khi cụm việc dồn quá nhiều cột nên được gộp thành một khối; chứa mọi việc của cụm */
  group?: T[];
}

/** Số cột tối đa của một cụm việc chồng nhau trước khi gộp thành một khối "N việc" */
export const MAX_LANES_WEEK = 3;
export const MAX_LANES_DAY = 6;

/**
 * Xếp việc của MỘT ngày lên lưới giờ. Việc gần nhau (dưới SLOT_MINUTES) chia đôi, chia ba chiều rộng thay vì đè lên nhau.
 * Cụm dồn quá `maxLanes` cột thì mỗi cột quá hẹp để đọc, nên cả cụm gộp thành một khối (`group`) bấm vào để xem chi tiết.
 * `at` trả mốc giờ của việc; thứ tự đầu vào không quan trọng.
 */
export function layoutDay<T>(
  items: T[],
  at: (item: T) => Date,
  maxLanes = MAX_LANES_WEEK,
  hourPx = HOUR_PX,
): Positioned<T>[] {
  const sorted = items
    .map((item) => {
      const when = at(item);
      return { item, start: when.getHours() * 60 + when.getMinutes() };
    })
    .sort((a, b) => a.start - b.start);

  const result: Positioned<T>[] = [];
  let cluster: Positioned<T>[] = [];
  let laneEnds: number[] = [];
  let clusterEnd = -1;

  const flush = () => {
    if (cluster.length === 0) return;
    if (laneEnds.length > maxLanes) {
      const top = Math.min(...cluster.map((entry) => entry.top));
      const bottom = Math.max(
        ...cluster.map((entry) => entry.top + entry.height),
      );
      result.push({
        item: cluster[0].item,
        top,
        height: bottom - top,
        lane: 0,
        lanes: 1,
        group: cluster.map((entry) => entry.item),
      });
    } else {
      for (const entry of cluster) entry.lanes = laneEnds.length;
      result.push(...cluster);
    }
    cluster = [];
    laneEnds = [];
  };

  for (const { item, start } of sorted) {
    if (cluster.length > 0 && start >= clusterEnd) flush();
    let lane = laneEnds.findIndex((end) => end <= start);
    if (lane === -1) lane = laneEnds.length;
    laneEnds[lane] = start + SLOT_MINUTES;
    clusterEnd = Math.max(clusterEnd, start + SLOT_MINUTES);
    cluster.push({
      item,
      top: (start / 60) * hourPx,
      height: (SLOT_MINUTES / 60) * hourPx - 2,
      lane,
      lanes: 1,
    });
  }
  flush();
  return result;
}

/** Vị trí (px từ đầu cột ngày) → số phút trong ngày, làm tròn 15 phút và giữ trong ngày */
export function minutesFromOffset(offsetPx: number, hourPx = HOUR_PX) {
  const minutes =
    Math.round(((offsetPx / hourPx) * 60) / SNAP_MINUTES) * SNAP_MINUTES;
  return Math.min(Math.max(minutes, 0), 24 * 60 - SNAP_MINUTES);
}

export function withMinutes(day: Date, minutes: number) {
  const result = startOfDay(day);
  result.setHours(Math.floor(minutes / 60), minutes % 60, 0, 0);
  return result;
}

/** Ngày khác nhưng giữ nguyên giờ phút (thả việc sang ô ngày khác ở chế độ tháng) */
export function moveToDay(moment: Date, day: Date) {
  const result = startOfDay(day);
  result.setHours(moment.getHours(), moment.getMinutes(), 0, 0);
  return result;
}

/** Giờ mặc định khi bấm vào một ngày trên lịch: 09:00; hôm nay mà đã qua 09:00 thì giờ tròn kế tiếp */
export function defaultDueFor(day: Date, now: Date) {
  const sameDay = toDateParam(day) === toDateParam(now);
  const due = withMinutes(day, 9 * 60);
  if (sameDay && due.getTime() <= now.getTime()) {
    return withMinutes(day, Math.min((now.getHours() + 1) * 60, 23 * 60));
  }
  return due;
}
