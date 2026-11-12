/**
 * Kiểm tra logic thuần của lịch công việc: `npx tsx e2e/task-calendar.check.ts`
 * (không cần trình duyệt). Thoát khác 0 nếu có kiểm tra sai.
 */
import {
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
  withMinutes,
  HOUR_PX,
} from "../features/tasks/lib/calendar-utils";

let failed = 0;
function check(name: string, ok: boolean, detail?: unknown) {
  console.log(
    `${ok ? "ok  " : "FAIL"} ${name}${ok ? "" : ` -> ${JSON.stringify(detail)}`}`,
  );
  if (!ok) failed += 1;
}

const d = (s: string) => parseDateParam(s, new Date(0));

// Tháng 11/2026: 01/11 là Chủ nhật, 30/11 là thứ Hai -> lưới từ thứ Hai 26/10 tới Chủ nhật 06/12 = 6 tuần
const nov = visibleRange("month", d("2026-11-12"));
check("tháng 11/2026 có 6 hàng", nov.days.length === 42, nov.days.length);
check(
  "lưới tháng bắt đầu thứ Hai 26/10",
  toDateParam(nov.days[0]) === "2026-10-26",
  toDateParam(nov.days[0]),
);
check(
  "end là ngày sau ô cuối",
  toDateParam(nov.end) === "2026-12-07",
  toDateParam(nov.end),
);
check("mọi hàng đủ 7 ngày", nov.days.length % 7 === 0);

// Tháng 2/2027 bắt đầu thứ Hai, dài 28 ngày -> đúng 4 hàng
check(
  "tháng 2/2027 chỉ 4 hàng",
  visibleRange("month", d("2027-02-10")).days.length === 28,
);
// Tháng 12/2026: 01/12 thứ Ba, 31/12 thứ Năm -> 5 hàng
check(
  "tháng 12/2026 có 5 hàng",
  visibleRange("month", d("2026-12-15")).days.length === 35,
);

const week = visibleRange("week", d("2026-11-12"));
check(
  "tuần chứa 12/11 chạy 09/11 đến 15/11",
  toDateParam(week.days[0]) === "2026-11-09" &&
    toDateParam(week.days[6]) === "2026-11-15",
);
const sunday = visibleRange("week", d("2026-11-15"));
check(
  "Chủ nhật vẫn thuộc tuần bắt đầu thứ Hai",
  toDateParam(sunday.days[0]) === "2026-11-09",
);
const day = visibleRange("day", d("2026-11-12"));
check(
  "ngày chỉ có một ô",
  day.days.length === 1 && toDateParam(day.end) === "2026-11-13",
);

check(
  "khoảng xem không vượt 62 ngày",
  nov.end.getTime() - nov.start.getTime() <= 62 * 86_400_000,
);

check(
  "tháng sau",
  toDateParam(shiftCursor("month", d("2026-01-31"), 1)) === "2026-02-28",
  toDateParam(shiftCursor("month", d("2026-01-31"), 1)),
);
check(
  "tuần trước",
  toDateParam(shiftCursor("week", d("2026-11-12"), -1)) === "2026-11-05",
);
check(
  "ngày sau",
  toDateParam(shiftCursor("day", d("2026-11-30"), 1)) === "2026-12-01",
);

check(
  "tiêu đề tháng",
  rangeTitle("month", d("2026-11-12")) === "Tháng 11, 2026",
);
check(
  "tiêu đề tuần cùng tháng",
  rangeTitle("week", d("2026-11-12")) === "9 – 15 tháng 11, 2026",
  rangeTitle("week", d("2026-11-12")),
);
check(
  "tiêu đề tuần qua tháng",
  rangeTitle("week", d("2026-11-30")) === "30/11 – 6/12, 2026",
  rangeTitle("week", d("2026-11-30")),
);
check(
  "tiêu đề tuần qua năm",
  rangeTitle("week", d("2026-12-31")) === "28/12 – 3/1, 2026 – 2027",
  rangeTitle("week", d("2026-12-31")),
);
check(
  "tiêu đề ngày",
  rangeTitle("day", d("2026-11-12")) === "Thứ năm, 12 tháng 11, 2026",
  rangeTitle("day", d("2026-11-12")),
);

check(
  "tham số sai rơi về mặc định",
  toDateParam(parseDateParam("hôm nay", d("2026-03-04"))) === "2026-03-04",
);
check(
  "ngày không có thật bị loại",
  toDateParam(parseDateParam("2026-02-31", d("2026-03-04"))) === "2026-03-04",
);
check(
  "chế độ lạ về tháng",
  parseMode("lịch") === "month" &&
    parseMode("week") === "week" &&
    parseMode(null) === "month",
);

// Xếp việc trong ngày
const at = (h: number, m = 0) => withMinutes(d("2026-11-12"), h * 60 + m);
const laid = layoutDay(
  [
    { id: "c", t: at(9, 20) },
    { id: "a", t: at(9) },
    { id: "b", t: at(9, 10) },
    { id: "z", t: at(14) },
  ],
  (x) => x.t,
);
const byId = Object.fromEntries(laid.map((p) => [p.item.id, p]));
check(
  "ba việc dồn trong 50 phút chia ba cột",
  byId.a.lanes === 3 && byId.b.lanes === 3 && byId.c.lanes === 3,
  laid.map((p) => [p.item.id, p.lane, p.lanes]),
);
check(
  "ba việc nằm ba cột khác nhau",
  new Set([byId.a.lane, byId.b.lane, byId.c.lane]).size === 3,
);
check(
  "việc cách xa chiếm cả bề ngang",
  byId.z.lanes === 1 && byId.z.lane === 0,
);
check(
  "vị trí theo giờ",
  byId.z.top === 14 * HOUR_PX && byId.a.top === 9 * HOUR_PX,
);
const tail = layoutDay(
  [
    { id: "a", t: at(9) },
    { id: "b", t: at(9, 50) },
  ],
  (x) => x.t,
);
check(
  "việc cách đúng 50 phút không chồng nhau",
  tail.every((p) => p.lanes === 1),
  tail.map((p) => [p.item.id, p.lane, p.lanes]),
);
const crowd = layoutDay(
  [0, 10, 20, 30, 40]
    .map((m) => ({ id: `m${m}`, t: at(9, m) }))
    .concat([{ id: "late", t: at(15) }]),
  (x) => x.t,
);
const group = crowd.find((p) => p.group);
check(
  "5 việc dồn 40 phút gộp thành một khối",
  !!group && group.group!.length === 5 && group.lanes === 1 && group.lane === 0,
  crowd.map((p) => [p.item.id, p.lanes, p.group?.length]),
);
check(
  "khối gộp phủ từ việc đầu tới hết việc cuối",
  !!group && group.top === 9 * HOUR_PX && group.height > (40 / 60) * HOUR_PX,
  group && [group.top, group.height],
);
check(
  "việc lẻ ở xa vẫn là chip thường",
  crowd.filter((p) => !p.group).length === 1 &&
    crowd.find((p) => p.item.id === "late")!.lanes === 1,
);
check(
  "khung ngày rộng hơn thì chưa gộp",
  layoutDay(
    [0, 10, 20, 30, 40].map((m) => ({ id: `m${m}`, t: at(9, m) })),
    (x) => x.t,
    6,
  ).every((p) => !p.group),
);
check(
  "đúng ngưỡng 3 cột thì chưa gộp",
  layoutDay(
    [0, 10, 20].map((m) => ({ id: `m${m}`, t: at(9, m) })),
    (x) => x.t,
  ).every((p) => !p.group),
);
check("danh sách rỗng", layoutDay([], () => new Date()).length === 0);

// Bấm / thả trên lưới giờ
check(
  "làm tròn 15 phút",
  minutesFromOffset(HOUR_PX * 9 + 5) === 9 * 60 &&
    minutesFromOffset(HOUR_PX * 9 + HOUR_PX / 2 - 3) === 9 * 60 + 30,
);
check(
  "không vượt khỏi ngày",
  minutesFromOffset(HOUR_PX * 30) === 24 * 60 - 15 &&
    minutesFromOffset(-40) === 0,
);
const moved = moveToDay(at(14, 35), d("2026-11-20"));
check(
  "thả sang ngày khác giữ nguyên giờ",
  toDateParam(moved) === "2026-11-20" &&
    moved.getHours() === 14 &&
    moved.getMinutes() === 35,
);

// Giờ mặc định khi bấm vào ô ngày
const nowMorning = withMinutes(d("2026-11-12"), 7 * 60 + 40);
const nowAfternoon = withMinutes(d("2026-11-12"), 15 * 60 + 20);
check(
  "hôm nay còn trước 9h thì 09:00",
  defaultDueFor(d("2026-11-12"), nowMorning).getHours() === 9,
);
check(
  "hôm nay qua 9h thì giờ tròn kế tiếp",
  defaultDueFor(d("2026-11-12"), nowAfternoon).getHours() === 16,
);
check(
  "ngày khác luôn 09:00",
  defaultDueFor(d("2026-11-13"), nowAfternoon).getHours() === 9,
);
check(
  "muộn 23h không sang ngày mai",
  toDateParam(
    defaultDueFor(d("2026-11-12"), withMinutes(d("2026-11-12"), 23 * 60 + 30)),
  ) === "2026-11-12",
);

if (failed > 0) {
  console.error(`\n${failed} kiểm tra sai`);
  process.exit(1);
}
console.log("\nTất cả kiểm tra đều đúng");
