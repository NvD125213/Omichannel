import type { ChatShift } from "@/services/chat-queue/service";

/** Chiều cao một giờ trên lưới tuần (px) */
export const SHIFT_HOUR_PX = 30;
export const SHIFT_WEEKDAYS = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];
export const SHIFT_COLORS = [
  "#2a78d6",
  "#1baf7a",
  "#eb6834",
  "#eda100",
  "#e87ba4",
];

export function toMinutes(clock: string) {
  const [hour, minute] = clock.split(":").map(Number);
  return hour * 60 + minute;
}

export interface ShiftSegment {
  shift: ChatShift;
  /** 0 = thứ Hai ... 6 = Chủ nhật */
  weekday: number;
  start: number;
  end: number;
  /** Phần sau nửa đêm của ca xuyên đêm, thuộc ca bắt đầu từ hôm trước */
  continued: boolean;
}

/** Một ca thành các đoạn trên lưới tuần. Ca xuyên đêm tách đôi: phần tối ở ngày bắt đầu, phần sáng ở ngày kế (tuần quay vòng). */
export function shiftSegments(shift: ChatShift): ShiftSegment[] {
  const start = toMinutes(shift.start_time);
  const end = toMinutes(shift.end_time);
  const segments: ShiftSegment[] = [];
  for (const weekday of shift.weekdays) {
    if (end > start) {
      segments.push({ shift, weekday, start, end, continued: false });
    } else if (end < start) {
      segments.push({ shift, weekday, start, end: 24 * 60, continued: false });
      if (end > 0)
        segments.push({
          shift,
          weekday: (weekday + 1) % 7,
          start: 0,
          end,
          continued: true,
        });
    }
  }
  return segments;
}

export interface PlacedSegment extends ShiftSegment {
  lane: number;
  lanes: number;
}

/** Xếp các đoạn của MỘT ngày vào cột: đoạn chồng giờ nhau chia ngang bề rộng, không đè lên nhau. */
export function placeSegments(segments: ShiftSegment[]): PlacedSegment[] {
  const sorted = [...segments].sort(
    (a, b) => a.start - b.start || b.end - a.end,
  );
  const result: PlacedSegment[] = [];
  let cluster: PlacedSegment[] = [];
  let laneEnds: number[] = [];
  let clusterEnd = -1;
  const flush = () => {
    for (const item of cluster) item.lanes = laneEnds.length;
    result.push(...cluster);
    cluster = [];
    laneEnds = [];
  };
  for (const segment of sorted) {
    if (cluster.length > 0 && segment.start >= clusterEnd) flush();
    let lane = laneEnds.findIndex((end) => end <= segment.start);
    if (lane === -1) lane = laneEnds.length;
    laneEnds[lane] = segment.end;
    clusterEnd = Math.max(clusterEnd, segment.end);
    cluster.push({ ...segment, lane, lanes: 1 });
  }
  flush();
  return result;
}

/** Thứ trong tuần theo kiểu của backend: 0 = thứ Hai ... 6 = Chủ nhật */
export function weekdayOf(date: Date) {
  return (date.getDay() + 6) % 7;
}

/** "YYYY-MM-DD" theo giờ máy */
export function dayString(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}
