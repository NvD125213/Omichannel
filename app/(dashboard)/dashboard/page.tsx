"use client";

import { useMemo, useState } from "react";
import { StringParam, useQueryParams, withDefault } from "use-query-params";
import {
  getDefaultLast7DaysRange,
  StartAndEndDateTimePicker,
  toStartEndDateTimeFormats,
  type StartEndDateTimeValue,
} from "@/components/start-and-end-datetime-picker";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useLocale } from "@/contexts/locale-context";
import { TodayDashboard } from "@/features/dashboard/today/today-dashboard";
import { OnboardingChecklist } from "@/features/dashboard2/components/onboarding-checklist";
import { OverviewReport } from "@/features/dashboard2/components/overview-report";

/** Báo cáo hội thoại theo khoảng ngày (trước đây là cả trang). Số liệu chi tiết hơn nằm ở menu Báo cáo. */
function ActivityReport() {
  const { t } = useLocale();
  const [value, setValue] = useState<StartEndDateTimeValue>(
    getDefaultLast7DaysRange,
  );
  const { since, until } = useMemo(() => {
    const formats = toStartEndDateTimeFormats(value);
    return { since: formats.since ?? 0, until: formats.until ?? 0 };
  }, [value]);
  const isValid = since > 0 && until > 0 && since <= until;

  return (
    <div className="space-y-4">
      <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
        <p className="text-muted-foreground min-w-0 text-sm text-pretty">
          {t("Hội thoại đang hoạt động và các chỉ số chính theo khoảng thời gian.")}
        </p>
        <StartAndEndDateTimePicker
          value={value}
          onChange={setValue}
          numberOfMonths={2}
          placeholder={t("Chọn khoảng thời gian")}
          align="end"
          className="shrink-0"
        />
      </div>
      {isValid && <OverviewReport since={since} until={until} />}
    </div>
  );
}

/**
 * Mặc định là "Hôm nay": việc của chính người dùng, xếp theo độ gấp. Báo cáo theo kỳ giữ ở tab "Hoạt động".
 */
export default function DashboardPage() {
  const { t } = useLocale();
  const [query, setQuery] = useQueryParams({
    tab: withDefault(StringParam, "today"),
  });
  const tab = query.tab === "activity" ? "activity" : "today";

  return (
    <Tabs
      value={tab}
      onValueChange={(value) =>
        setQuery({ tab: value === "today" ? undefined : value })
      }
    >
      <div className="flex flex-col justify-between gap-3 px-4 py-4 md:flex-row md:items-center lg:px-6">
        <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
        <TabsList>
          <TabsTrigger value="today">{t("Hôm nay")}</TabsTrigger>
          <TabsTrigger value="activity">{t("Hoạt động")}</TabsTrigger>
        </TabsList>
      </div>

      <div className="@container/main px-4 pb-24 lg:px-6">
        <TabsContent value="today" className="space-y-4">
          <OnboardingChecklist />
          <TodayDashboard />
        </TabsContent>
        <TabsContent value="activity">
          <ActivityReport />
        </TabsContent>
      </div>
    </Tabs>
  );
}
