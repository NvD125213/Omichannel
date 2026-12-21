import { tr, asText } from "@/lib/i18n/translate";
import type { Metric, ScorecardUnit } from "@/services/analytics/service";

/** Hiển thị khi chưa có số liệu (chưa có mẫu số, hoặc kỳ chưa có dữ liệu). */
export const NA = "—";

const integer = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 0 });
const decimals = (digits: number) =>
  new Intl.NumberFormat("vi-VN", {
    minimumFractionDigits: 0,
    maximumFractionDigits: digits,
  });

export function formatNumber(
  value: number | null | undefined,
  digits = 0,
): string {
  if (value === null || value === undefined || Number.isNaN(value)) return NA;
  return digits === 0 ? integer.format(value) : decimals(digits).format(value);
}

/** 1.284 / 12,9K / 4,2M: gọn cho số lớn, đủ chữ số cho số nhỏ. */
export function formatCompact(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return NA;
  const abs = Math.abs(value);
  if (abs >= 1_000_000_000) return `${decimals(1).format(value / 1e9)}B`;
  if (abs >= 1_000_000) return `${decimals(1).format(value / 1e6)}M`;
  if (abs >= 10_000) return `${decimals(1).format(value / 1e3)}K`;
  return integer.format(value);
}

export function formatPercent(
  value: number | null | undefined,
  digits = 1,
): string {
  if (value === null || value === undefined || Number.isNaN(value)) return NA;
  return `${decimals(digits).format(value)}%`;
}

/** Số phút sang chữ: 45 phút, 1 giờ 5 phút, 2 ngày 3 giờ. */
export function formatMinutes(minutes: number | null | undefined): string {
  if (minutes === null || minutes === undefined || Number.isNaN(minutes)) {
    return NA;
  }
  if (minutes < 1)
    return tr("{v0} giây", { v0: asText(Math.round(minutes * 60)) });
  const total = Math.round(minutes);
  if (total < 60) return tr("{total} phút", { total: asText(total) });
  if (total < 1440) {
    const hours = Math.floor(total / 60);
    const rest = total % 60;
    return rest
      ? tr("{hours} giờ {rest} phút", {
          hours: asText(hours),
          rest: asText(rest),
        })
      : tr("{hours} giờ", { hours: asText(hours) });
  }
  const days = Math.floor(total / 1440);
  const hours = Math.floor((total % 1440) / 60);
  return hours
    ? tr("{days} ngày {hours} giờ", {
        days: asText(days),
        hours: asText(hours),
      })
    : tr("{days} ngày", { days: asText(days) });
}

export function formatSeconds(seconds: number | null | undefined): string {
  if (seconds === null || seconds === undefined || Number.isNaN(seconds)) {
    return NA;
  }
  const total = Math.round(seconds);
  if (total < 60) return tr("{total} giây", { total: asText(total) });
  if (total < 3600) {
    const minutes = Math.floor(total / 60);
    const rest = total % 60;
    return rest
      ? tr("{minutes} phút {rest} giây", {
          minutes: asText(minutes),
          rest: asText(rest),
        })
      : tr("{minutes} phút", { minutes: asText(minutes) });
  }
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  return minutes
    ? tr("{hours} giờ {minutes} phút", {
        hours: asText(hours),
        minutes: asText(minutes),
      })
    : tr("{hours} giờ", { hours: asText(hours) });
}

/** Gọn cho ô bảng: 3h 44p, 50p, 2 ngày 3h. */
export function formatMinutesShort(minutes: number | null | undefined): string {
  if (minutes === null || minutes === undefined || Number.isNaN(minutes))
    return NA;
  const total = Math.round(minutes);
  if (total < 1) return `${Math.round(minutes * 60)}s`;
  if (total < 60) return `${total}p`;
  if (total < 1440) {
    const rest = total % 60;
    return rest
      ? `${Math.floor(total / 60)}h ${rest}p`
      : `${Math.floor(total / 60)}h`;
  }
  const hours = Math.floor((total % 1440) / 60);
  return hours
    ? tr("{v0} ngày {hours}h", {
        v0: asText(Math.floor(total / 1440)),
        hours: asText(hours),
      })
    : tr("{v0} ngày", { v0: asText(Math.floor(total / 1440)) });
}

/** Gọn cho ô bảng: 45s, 2p 42s, 3h 4p. */
export function formatSecondsShort(seconds: number | null | undefined): string {
  if (seconds === null || seconds === undefined || Number.isNaN(seconds))
    return NA;
  const total = Math.round(seconds);
  if (total < 60) return `${total}s`;
  if (total < 3600) {
    const rest = total % 60;
    return rest
      ? `${Math.floor(total / 60)}p ${rest}s`
      : `${Math.floor(total / 60)}p`;
  }
  const minutes = Math.floor((total % 3600) / 60);
  return minutes
    ? `${Math.floor(total / 3600)}h ${minutes}p`
    : `${Math.floor(total / 3600)}h`;
}

export function formatHours(hours: number | null | undefined): string {
  return formatMinutes(
    hours === null || hours === undefined ? hours : hours * 60,
  );
}

/** "2026-11-05" -> "05/11" */
export function formatDay(value: string): string {
  const [, month, day] = value.split("-");
  return day && month ? `${day}/${month}` : value;
}

const WEEKDAYS = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];

/** "2026-11-05" -> "T5, 05/11/2026" */
export function formatDayLong(value: string): string {
  const [year, month, day] = value.split("-");
  if (!year || !month || !day) return value;
  const weekday =
    WEEKDAYS[new Date(Number(year), Number(month) - 1, Number(day)).getDay()];
  return `${weekday}, ${day}/${month}/${year}`;
}

export function formatDateTime(value: string | null | undefined): string {
  if (!value) return NA;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return NA;
  const pad = (number: number) => String(number).padStart(2, "0");
  return `${pad(date.getDate())}/${pad(date.getMonth() + 1)} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export type Tone = "good" | "bad" | "neutral";

export interface DeltaInfo {
  /** Có dấu: +12,5% / -3,2 điểm / Không đổi */
  text: string;
  tone: Tone;
  direction: "up" | "down" | "flat";
}

/**
 * Mức thay đổi so với kỳ trước. Màu theo hướng nhân với việc tăng là tốt hay xấu:
 * giảm thời gian xử lý là tốt, giảm số cuộc gọi nhỡ cũng là tốt.
 * Tỷ lệ tính bằng điểm phần trăm, các số khác tính theo % thay đổi.
 */
export function describeDelta(
  metric: Pick<Metric, "change" | "change_pct" | "lower_is_better">,
  unit: ScorecardUnit = null,
): DeltaInfo | null {
  const {
    change,
    change_pct: percent,
    lower_is_better: lowerIsBetter,
  } = metric;
  if (change === null || change === undefined) return null;
  if (change === 0)
    return { text: tr("Không đổi"), tone: "neutral", direction: "flat" };

  const direction = change > 0 ? "up" : "down";
  const improved = lowerIsBetter ? change < 0 : change > 0;
  const sign = change > 0 ? "+" : "−";
  const size = Math.abs(change);

  let text: string;
  if (unit === "%") text = `${sign}${formatNumber(size, 1)} ${tr("điểm")}`;
  else if (unit === "stars")
    text = `${sign}${formatNumber(size, 2)} ${tr("sao")}`;
  else if (percent !== null && percent !== undefined) {
    text = `${sign}${formatNumber(Math.abs(percent), 1)}%`;
  } else text = `${sign}${formatNumber(size, unit === null ? 0 : 1)}`;

  return { text, tone: improved ? "good" : "bad", direction };
}

/** Định dạng một giá trị theo đơn vị của thẻ chỉ số. */
export function formatByUnit(
  value: number | null | undefined,
  unit: ScorecardUnit,
): string {
  switch (unit) {
    case "%":
      return formatPercent(value);
    case "min":
      return formatMinutes(value);
    case "sec":
      return formatSeconds(value);
    case "stars":
      return value === null || value === undefined
        ? NA
        : `${formatNumber(value, 2)}/5`;
    default:
      return formatNumber(value);
  }
}

/** Kỳ trước có cùng độ dài, kết thúc ngay khi kỳ hiện tại bắt đầu (giây epoch). */
export function previousRange(since: number, until: number) {
  return { since: since - (until - since), until: since };
}

export function formatRange(since: number, until: number): string {
  const pad = (value: number) => String(value).padStart(2, "0");
  const day = (seconds: number) => {
    const date = new Date(seconds * 1000);
    return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}`;
  };
  return `${day(since)} – ${day(until)}`;
}
