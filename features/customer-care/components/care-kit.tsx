"use client";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type {
  CareState,
  CareUnit,
  HealthLevel,
  HealthReason,
} from "@/services/customer-care/service";

const DAY = 24 * 60 * 60 * 1000;

/** "hôm nay", "3 ngày trước", "còn 5 ngày" theo ngày lịch trên máy người dùng */
export function dayDistance(iso: string) {
  const start = (date: Date) =>
    new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  const days = Math.round((start(new Date(iso)) - start(new Date())) / DAY);
  if (days === 0) return "hôm nay";
  if (days === 1) return "ngày mai";
  if (days === -1) return "hôm qua";
  return days > 0 ? `còn ${days} ngày` : `${-days} ngày trước`;
}

/** "quá hạn 5 ngày"; đến hạn trong hôm nay thì "đến hạn hôm nay" */
export function overdueText(iso: string) {
  const start = (date: Date) =>
    new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  const days = Math.round((start(new Date()) - start(new Date(iso))) / DAY);
  return days <= 0 ? "đến hạn hôm nay" : `quá hạn ${days} ngày`;
}

export function formatDay(iso: string) {
  const date = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()}`;
}

/** Giá trị cho <input type="date"> theo giờ máy người dùng */
export function toDateInput(iso: string | null) {
  if (!iso) return "";
  const date = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Ngày chọn trên lịch thành thời điểm 9 giờ sáng hôm đó, để việc sinh ra trong giờ làm */
export function fromDateInput(value: string) {
  if (!value) return null;
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day, 9, 0, 0).toISOString();
}

const STATE_LABEL: Record<CareState, string> = {
  overdue: "Quá hạn chăm sóc",
  soon: "Sắp đến hạn",
  scheduled: "Đúng hạn",
  none: "Chưa có hạn",
};

export function CareStateBadge({ state }: { state: CareState }) {
  return (
    <Badge
      variant="outline"
      className={cn(
        "text-[11px] font-medium",
        state === "overdue" &&
          "border-red-500/30 bg-red-500/10 text-red-600 dark:text-red-400",
        state === "soon" &&
          "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400",
        state === "none" && "text-muted-foreground",
      )}
    >
      {STATE_LABEL[state]}
    </Badge>
  );
}

const HEALTH_LABEL: Record<HealthLevel, string> = {
  ok: "Ổn",
  attention: "Cần chú ý",
  risk: "Rủi ro",
};

export function HealthBadge({
  level,
  className,
}: {
  level: HealthLevel | null;
  className?: string;
}) {
  // Khách chưa được tính thì không hiện gì, tránh gắn nhãn "ổn" khi chưa biết
  if (!level) return null;
  return (
    <Badge
      variant="outline"
      className={cn(
        "text-[11px] font-medium",
        level === "risk" &&
          "border-red-500/30 bg-red-500/10 text-red-600 dark:text-red-400",
        level === "attention" &&
          "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400",
        level === "ok" &&
          "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
        className,
      )}
    >
      {HEALTH_LABEL[level]}
    </Badge>
  );
}

/** Lý do tình trạng, tối đa `limit` dòng; phần còn lại nằm trong title */
export function HealthReasons({
  reasons,
  limit = 2,
}: {
  reasons: HealthReason[];
  limit?: number;
}) {
  if (reasons.length === 0) return null;
  const shown = reasons.slice(0, limit);
  return (
    <ul
      className="text-muted-foreground mt-1 space-y-0.5 text-xs"
      title={reasons.map((reason) => reason.text).join("\n")}
    >
      {shown.map((reason) => (
        <li key={reason.signal} className="truncate">
          {reason.text}
        </li>
      ))}
      {reasons.length > limit && <li>và {reasons.length - limit} lý do khác</li>}
    </ul>
  );
}

export function NextCareText({ unit }: { unit: CareUnit }) {
  if (!unit.next_care_at)
    return <span className="text-muted-foreground text-xs">Chưa có hạn</span>;
  return (
    <div className="text-sm leading-tight">
      <div
        className={cn(
          unit.care_state === "overdue" &&
            "font-medium text-red-600 dark:text-red-400",
        )}
      >
        {formatDay(unit.next_care_at)}
      </div>
      <div
        className={cn(
          "text-xs",
          unit.care_state === "overdue"
            ? "text-red-600 dark:text-red-400"
            : "text-muted-foreground",
        )}
      >
        {unit.care_state === "overdue"
          ? overdueText(unit.next_care_at)
          : dayDistance(unit.next_care_at)}
        {unit.next_care_manual && " · tự hẹn"}
      </div>
    </div>
  );
}

export function LastContactText({
  at,
  channel,
}: {
  at: string | null;
  channel?: string | null;
}) {
  if (!at)
    return (
      <span className="text-muted-foreground text-xs">Chưa từng liên hệ</span>
    );
  return (
    <div className="text-sm leading-tight">
      <div>{dayDistance(at)}</div>
      <div className="text-muted-foreground text-xs">
        {formatDay(at)}
        {channel && ` · ${channel}`}
      </div>
    </div>
  );
}
