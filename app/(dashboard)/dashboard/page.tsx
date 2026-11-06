"use client";

import { useMemo, useState } from "react";
import {
  getDefaultLast7DaysRange,
  StartAndEndDateTimePicker,
  toStartEndDateTimeFormats,
  type StartEndDateTimeValue,
} from "@/components/start-and-end-datetime-picker";
import { OnboardingChecklist } from "@/features/dashboard2/components/onboarding-checklist";
import { OverviewReport } from "@/features/dashboard2/components/overview-report";

/** Số liệu chi tiết nằm ở menu Báo cáo; trang này chỉ giữ tình hình chung. */
export default function DashboardPage() {
  const [value, setValue] = useState<StartEndDateTimeValue>(
    getDefaultLast7DaysRange,
  );
  const { since, until } = useMemo(() => {
    const formats = toStartEndDateTimeFormats(value);
    return { since: formats.since ?? 0, until: formats.until ?? 0 };
  }, [value]);
  const isValid = since > 0 && until > 0 && since <= until;

  return (
    <>
      <div className="flex flex-col justify-between gap-3 px-4 py-4 md:flex-row md:items-center lg:px-6">
        <div className="flex flex-col gap-2">
          <h1 className="text-2xl font-bold tracking-tight">Tổng quan</h1>
          <p className="text-muted-foreground">
            Hội thoại đang hoạt động và các chỉ số chính
          </p>
        </div>
        <StartAndEndDateTimePicker
          value={value}
          onChange={setValue}
          numberOfMonths={2}
          placeholder="Chọn khoảng thời gian"
          align="end"
          className="shrink-0"
        />
      </div>

      <div className="@container/main px-4 pb-24 lg:px-6">
        <OnboardingChecklist />
        {isValid && <OverviewReport since={since} until={until} />}
      </div>
    </>
  );
}
