"use client";

import { useLocale } from "@/contexts/locale-context";
import { Fragment, type ReactNode } from "react";
import { formatByUnit, NA } from "@/features/analytics/lib/format";
import type { ScorecardUnit } from "@/services/analytics/service";

const MINUTE = 60;
const HOUR = 3600;
const DAY = 86400;

export function durationParts(totalSeconds: number): { amount: number; unit: string }[] {
  const total = Math.max(0, Math.round(totalSeconds));
  if (total < MINUTE) return [{ amount: total, unit: "giây" }];
  if (total < HOUR) {
    const rest = total % MINUTE;
    const parts = [{ amount: Math.floor(total / MINUTE), unit: "phút" }];
    return rest ? [...parts, { amount: rest, unit: "giây" }] : parts;
  }
  if (total < DAY) {
    const minutes = Math.floor((total % HOUR) / MINUTE);
    const parts = [{ amount: Math.floor(total / HOUR), unit: "giờ" }];
    return minutes ? [...parts, { amount: minutes, unit: "phút" }] : parts;
  }
  const hours = Math.floor((total % DAY) / HOUR);
  const parts = [{ amount: Math.floor(total / DAY), unit: "ngày" }];
  return hours ? [...parts, { amount: hours, unit: "giờ" }] : parts;
}

/** Thời lượng cho giá trị lớn của thẻ: con số to, đơn vị nhỏ và nhạt để không tràn thẻ. */
export function Duration({ seconds }: { seconds: number | null | undefined }) {
  const { tx: i18n } = useLocale();
  if (seconds === null || seconds === undefined || Number.isNaN(seconds)) {
    return <>{NA}</>;
  }
  const parts = durationParts(seconds);
  return (
    <>
      {parts.map((part, index) => (
        <Fragment key={part.unit}>
          <span>{part.amount}</span>
          <span
            className={
              "text-muted-foreground ml-1 text-sm font-medium" +
              (index < parts.length - 1 ? " mr-2" : "")
            }
          >
            {i18n(part.unit)}
          </span>
        </Fragment>
      ))}
    </>
  );
}

/** Giá trị hiển thị trên thẻ theo đơn vị: thời gian dùng Duration, còn lại là chữ. */
export function valueNode(
  value: number | null | undefined,
  unit: ScorecardUnit,
): ReactNode {
  if (unit === "min") {
    return <Duration seconds={value === null || value === undefined ? null : Math.round(value) * 60} />;
  }
  if (unit === "sec") return <Duration seconds={value} />;
  return formatByUnit(value, unit);
}
