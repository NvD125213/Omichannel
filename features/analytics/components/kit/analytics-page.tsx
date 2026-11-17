"use client";


import { useLocale } from "@/contexts/locale-context";
import { Download, Lock, TriangleAlert } from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";
import { EmptyData } from "@/components/empty-data";
import { ProtectedRoute } from "@/components/protected-route";
import {
  getDefaultLast7DaysRange,
  StartAndEndDateTimePicker,
  toStartEndDateTimeFormats,
  type StartEndDateTimeValue,
} from "@/components/start-and-end-datetime-picker";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { PERMISSIONS, type Permission } from "@/constants/permission";
import {
  formatRange,
  previousRange,
} from "@/features/analytics/lib/format";
import {
  useAnalyticsReport,
  useExportAnalytics,
} from "@/hooks/analytics/use-analytics";
import { cn } from "@/lib/utils";
import {
  AnalyticsError,
  type AnalyticsKind,
  type AnalyticsRange,
  type AnalyticsReportMap,
} from "@/services/analytics/service";

interface AnalyticsPageProps {
  title: string;
  description: string;
  /** Quyền cần có (chỉ cần một trong số này). Bỏ trống thì chỉ cần đăng nhập, quyền do API kiểm tra. */
  permissions?: Permission[];
  /** Điều khiển phụ nằm cùng hàng với bộ chọn ngày, áp dụng cho cả trang */
  toolbar?: ReactNode;
  /** Trang nằm trong khung đã cắt phần tràn (khu vực AI), nên phải tự cuộn */
  scrollable?: boolean;
  children: (range: AnalyticsRange) => ReactNode;
}

function PageContent({
  title,
  description,
  toolbar,
  scrollable,
  children,
}: AnalyticsPageProps) {
  const { tx: i18n } = useLocale();
  const [value, setValue] = useState<StartEndDateTimeValue>(getDefaultLast7DaysRange);
  const range = useMemo<AnalyticsRange>(() => {
    const formats = toStartEndDateTimeFormats(value);
    return { since: formats.since ?? 0, until: formats.until ?? 0 };
  }, [value]);
  const isValid = range.since > 0 && range.until > 0 && range.since <= range.until;

  return (
    <div
      // Bảng rộng chỉ cuộn trong khung của nó, không kéo giãn cả trang (kích thước nội dung không ảnh hưởng khung cha)
      className={cn("min-w-0 [contain:inline-size]", scrollable && "min-h-0 flex-1 overflow-y-auto")}
    >
      <div className="min-w-0 space-y-6 px-4 py-4 pb-24 lg:px-6">
        {/* Một hàng bộ lọc phía trên: mọi biểu đồ bên dưới đều theo cùng khoảng ngày */}
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
          <div className="min-w-0">
            <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
            <p className="text-muted-foreground text-sm">{description}</p>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            {toolbar}
            <StartAndEndDateTimePicker
              value={value}
              onChange={setValue}
              numberOfMonths={2}
              placeholder={i18n("Chọn khoảng thời gian")}
              align="end"
            />
          </div>
        </div>
        {isValid ? (
          children(range)
        ) : (
          <p className="text-muted-foreground text-sm">{i18n("Khoảng ngày chưa hợp lệ.")}</p>
        )}
      </div>
    </div>
  );
}

export function AnalyticsPage({ permissions, ...props }: AnalyticsPageProps) {
  return (
    <ProtectedRoute requiredPermissions={permissions}>
      <PageContent {...props} />
    </ProtectedRoute>
  );
}

/** Báo cáo dùng quyền báo cáo hội thoại (chia chat). Các báo cáo khác truyền quyền riêng của mình. */
export const REPORT_PERMISSIONS: Permission[] = [PERMISSIONS.VIEW_MESSAGING_REPORTS];

function ShellSkeleton() {
  const { tx: i18n } = useLocale();
  return (
    <div className="space-y-6" aria-busy aria-label={i18n("Đang tải báo cáo")}>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[0, 1, 2, 3].map((item) => (
          <Skeleton key={item} className="h-32 rounded-xl" />
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Skeleton className="h-72 rounded-xl" />
        <Skeleton className="h-72 rounded-xl" />
      </div>
    </div>
  );
}

/**
 * Lấy báo cáo, xử lý trạng thái tải, lỗi và làm mới. Khi đổi khoảng ngày, khung cũ được giữ và
 * chỉ mờ đi, không nhảy bố cục.
 */
export function ReportShell<K extends AnalyticsKind>({
  kind,
  range,
  note,
  children,
}: {
  kind: K;
  range: AnalyticsRange;
  /** Ghi chú thêm bên trái hàng công cụ */
  note?: (data: AnalyticsReportMap[K]) => ReactNode;
  children: (data: AnalyticsReportMap[K]) => ReactNode;
}) {
  const { tx: i18n } = useLocale();
  const query = useAnalyticsReport(kind, range);
  const exportReport = useExportAnalytics(kind);
  const data = query.data;

  if (!data) {
    if (query.isError) {
      const denied = query.error instanceof AnalyticsError && query.error.statusCode === 403;
      return denied ? (
        <EmptyData
          icon={Lock}
          title={i18n("Bạn chưa có quyền xem báo cáo này")}
          description={query.error.message}
          showButton={false}
        />
      ) : (
        <EmptyData
          icon={TriangleAlert}
          title={i18n("Không tải được báo cáo")}
          description={query.error.message || i18n("Hệ thống chưa phản hồi. Bạn thử lại sau ít phút.")}
          buttonText="Thử lại"
          onButtonClick={() => void query.refetch()}
        />
      );
    }
    return <ShellSkeleton />;
  }

  const scope = "scope" in data ? data.scope : "tenant";
  const previous = previousRange(range.since, range.until);

  return (
    <div data-analytics-frame data-refreshing={query.isFetching ? "true" : "false"}>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
        <p className="text-muted-foreground text-xs leading-relaxed">
          {scope === "self" ? i18n("Số liệu của riêng bạn") : i18n("Số liệu toàn doanh nghiệp")}
          {" · "}{i18n("so sánh với kỳ trước (")}{formatRange(previous.since, previous.until)})
          {note && <> · {note(data)}</>}
        </p>
        <Button
          size="sm"
          variant="outline"
          disabled={exportReport.isPending}
          onClick={() => exportReport.mutate(range)}
        >
          <Download className="size-4" aria-hidden />
          {exportReport.isPending ? i18n("Đang xuất...") : i18n("Xuất Excel")}
        </Button>
      </div>
      <div className="space-y-6">{children(data)}</div>
    </div>
  );
}
