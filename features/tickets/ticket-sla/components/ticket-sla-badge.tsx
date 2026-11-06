"use client";

import { AlarmClock, CheckCircle2, Clock, TimerOff } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { convertDateTime } from "@/utils/convert-time";

const SLA_STYLES: Record<
  string,
  { label: string; icon: typeof Clock; className: string }
> = {
  on_track: {
    label: "Còn hạn",
    icon: Clock,
    className:
      "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
  },
  at_risk: {
    label: "Sắp trễ",
    icon: AlarmClock,
    className:
      "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400",
  },
  breached: {
    label: "Trễ",
    icon: TimerOff,
    className: "border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-400",
  },
  met: {
    label: "Đạt SLA",
    icon: CheckCircle2,
    className: "border-border bg-muted text-muted-foreground",
  },
};

const ALL_SLA = "__all__";

export function getSlaLabel(status: string) {
  return SLA_STYLES[status]?.label ?? status;
}

export function TicketSlaBadge({
  status,
  dueAt,
  compact = false,
}: {
  status?: string | null;
  dueAt?: string | null;
  compact?: boolean;
}) {
  const style = status ? SLA_STYLES[status] : undefined;
  if (!style) return null;
  const Icon = style.icon;
  const due = dueAt ? convertDateTime(dueAt) : null;

  return (
    <span
      title={due ? `Hạn xử lý: ${due.date} ${due.time}` : undefined}
      className={cn(
        "inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 font-medium whitespace-nowrap",
        compact ? "text-[10px]" : "text-xs",
        style.className,
      )}
    >
      <Icon className="size-3 shrink-0" />
      {style.label}
    </span>
  );
}

export function TicketSlaFilter({
  value,
  onChange,
  className,
}: {
  value?: string;
  onChange: (value: string | undefined) => void;
  className?: string;
}) {
  return (
    <Select
      value={value ?? ALL_SLA}
      onValueChange={(next) => onChange(next === ALL_SLA ? undefined : next)}
    >
      <SelectTrigger
        className={cn("h-8 w-44 shrink-0", className)}
        aria-label="Lọc theo SLA"
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={ALL_SLA}>Tất cả SLA</SelectItem>
        {Object.entries(SLA_STYLES).map(([id, style]) => (
          <SelectItem key={id} value={id}>
            {style.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
