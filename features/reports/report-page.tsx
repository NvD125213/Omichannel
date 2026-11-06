"use client";

import { useMemo, useState, type ReactNode } from "react";
import {
  getDefaultLast7DaysRange,
  StartAndEndDateTimePicker,
  toStartEndDateTimeFormats,
  type StartEndDateTimeValue,
} from "@/components/start-and-end-datetime-picker";
import { ProtectedRoute } from "@/components/protected-route";
import { PERMISSIONS } from "@/constants/permission";

interface ReportPageProps {
  title: string;
  description: string;
  /** Không truyền `children` dạng hàm thì trang không có bộ chọn ngày. */
  children:
    | ReactNode
    | ((range: { since: number; until: number }) => ReactNode);
}

function ReportContent({ title, description, children }: ReportPageProps) {
  const [value, setValue] = useState<StartEndDateTimeValue>(
    getDefaultLast7DaysRange,
  );
  const range = useMemo(() => {
    const formats = toStartEndDateTimeFormats(value);
    return { since: formats.since ?? 0, until: formats.until ?? 0 };
  }, [value]);
  const usesRange = typeof children === "function";
  const isValid =
    range.since > 0 && range.until > 0 && range.since <= range.until;

  return (
    <div className="space-y-6 px-4 py-4 pb-24 lg:px-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
          <p className="text-muted-foreground text-sm">{description}</p>
        </div>
        {usesRange && (
          <StartAndEndDateTimePicker
            value={value}
            onChange={setValue}
            numberOfMonths={2}
            placeholder="Chọn khoảng thời gian"
            align="end"
            className="shrink-0"
          />
        )}
      </div>
      {usesRange ? isValid && children(range) : children}
    </div>
  );
}

export function ReportPage(props: ReportPageProps) {
  return (
    <ProtectedRoute requiredPermissions={[PERMISSIONS.VIEW_MESSAGING_REPORTS]}>
      <ReportContent {...props} />
    </ProtectedRoute>
  );
}
