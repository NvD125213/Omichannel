/** Kiểm tra bố cục lưới ca trực: `npx tsx e2e/shift-layout.check.ts` */
import type { ChatShift } from "../services/chat-queue/service";
import {
  dayString,
  placeSegments,
  shiftSegments,
  weekdayOf,
} from "../features/settings/chat-shifts/shift-layout";

let failed = 0;
function check(name: string, ok: boolean, detail?: unknown) {
  console.log(
    `${ok ? "ok  " : "FAIL"} ${name}${ok ? "" : ` -> ${JSON.stringify(detail)}`}`,
  );
  if (!ok) failed += 1;
}
const shift = (
  start: string,
  end: string,
  weekdays: number[],
  id = start + end,
): ChatShift => ({
  id,
  name: "Ca",
  color: null,
  start_time: start,
  end_time: end,
  overnight: end < start,
  weekdays,
  is_active: true,
  members: [],
});

const day = shiftSegments(shift("08:00", "17:00", [0, 1]));
check(
  "ca ngày: mỗi ngày một đoạn",
  day.length === 2 &&
    day[0].start === 480 &&
    day[0].end === 1020 &&
    !day[0].continued,
  day,
);

const night = shiftSegments(shift("22:00", "06:00", [2]));
check("ca xuyên đêm tách đôi", night.length === 2, night.length);
check(
  "phần tối ở ngày bắt đầu đến hết ngày",
  night[0].weekday === 2 &&
    night[0].start === 1320 &&
    night[0].end === 1440 &&
    !night[0].continued,
  night[0],
);
check(
  "phần sáng ở ngày kế, đánh dấu tiếp nối",
  night[1].weekday === 3 &&
    night[1].start === 0 &&
    night[1].end === 360 &&
    night[1].continued,
  night[1],
);
const sundayNight = shiftSegments(shift("22:00", "06:00", [6]));
check(
  "ca tối Chủ nhật tiếp sang thứ Hai (tuần quay vòng)",
  sundayNight[1].weekday === 0 && sundayNight[1].continued,
  sundayNight[1],
);
check(
  "ca kết thúc đúng nửa đêm không sinh đoạn rỗng",
  shiftSegments(shift("22:00", "00:00", [1])).length === 1,
);
check(
  "ca độ dài 0 bị bỏ",
  shiftSegments(shift("08:00", "08:00", [1])).length === 0,
);

const placed = placeSegments([
  ...shiftSegments(shift("08:00", "12:00", [0], "a")),
  ...shiftSegments(shift("10:00", "14:00", [0], "b")),
  ...shiftSegments(shift("15:00", "17:00", [0], "c")),
]);
const by = Object.fromEntries(placed.map((p) => [p.shift.id, p]));
check(
  "hai ca chồng giờ chia đôi bề ngang",
  by.a.lanes === 2 && by.b.lanes === 2 && by.a.lane !== by.b.lane,
  placed.map((p) => [p.shift.id, p.lane, p.lanes]),
);
check(
  "ca không chồng giờ chiếm cả bề ngang",
  by.c.lanes === 1 && by.c.lane === 0,
);
check(
  "ca nối đuôi nhau không bị coi là chồng",
  placeSegments([
    ...shiftSegments(shift("08:00", "12:00", [0], "x")),
    ...shiftSegments(shift("12:00", "16:00", [0], "y")),
  ]).every((p) => p.lanes === 1),
);

check(
  "thứ trong tuần kiểu backend",
  weekdayOf(new Date(2026, 10, 12)) === 3 &&
    weekdayOf(new Date(2026, 10, 15)) === 6 &&
    weekdayOf(new Date(2026, 10, 9)) === 0,
);
check(
  "chuỗi ngày theo giờ máy",
  dayString(new Date(2026, 0, 5)) === "2026-01-05",
);

if (failed > 0) {
  console.error(`\n${failed} kiểm tra sai`);
  process.exit(1);
}
console.log("\nTất cả kiểm tra đều đúng");
