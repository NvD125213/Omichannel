"use client";


import { useLocale } from "@/contexts/locale-context";
import { ExternalLink, MessageSquare, Sparkles } from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { LEAD_CHANNELS, LEAD_SOURCES, LEAD_STATUSES, labelOf } from "@/features/crm/catalog";
import { usePatchLead } from "@/hooks/customer/leads/use-leads-customer";
import { cn } from "@/lib/utils";
import type { CustomerProvidedInfo } from "@/services/customer/leads/service";

const ALL = "__all";

const STATUS_TONE: Record<string, string> = {
  new: "bg-sky-500/10 text-sky-700 dark:text-sky-300",
  contacted: "bg-amber-500/10 text-amber-700 dark:text-amber-300",
  qualified: "bg-violet-500/10 text-violet-700 dark:text-violet-300",
  converted: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  lost: "bg-muted text-muted-foreground",
};

function hostOf(url: string) {
  try {
    const parsed = new URL(url);
    return `${parsed.host}${parsed.pathname === "/" ? "" : parsed.pathname}`;
  } catch {
    return url;
  }
}

/** Nguồn lead: cách thu, kênh, inbox, hội thoại, trang web khách đang xem, số lần khách quay lại */
export function LeadSourceCell({ lead }: { lead: CustomerProvidedInfo }) {
  const { tx: i18n } = useLocale();
  const detail = lead.source_detail ?? {};
  const conversationId = detail.conversation_id;
  const returns = Math.max((detail.touches?.length ?? 0) - 1, 0);
  return (
    <div className="min-w-0 space-y-1 text-xs">
      <div className="flex flex-wrap items-center gap-1">
        <Badge variant={lead.source === "ai_agent" ? "outline" : "secondary"} className="gap-1 text-[11px]">
          {lead.source === "ai_agent" && <Sparkles className="size-3" aria-hidden />}
          {labelOf(LEAD_SOURCES, lead.source, "Nhân viên nhập")}
        </Badge>
        {lead.channel && <span className="font-medium">{labelOf(LEAD_CHANNELS, lead.channel)}</span>}
      </div>
      <div className="text-muted-foreground flex flex-wrap items-center gap-x-2 gap-y-0.5">
        {detail.inbox_name && <span className="truncate">{detail.inbox_name}</span>}
        {conversationId && (
          <Link
            href={`/chats?conversation_id=${conversationId}`}
            className="text-primary inline-flex items-center gap-1 hover:underline"
          >
            <MessageSquare className="size-3" aria-hidden />#{conversationId}
          </Link>
        )}
        {returns > 0 && <span>{i18n("quay lại")} {returns} {i18n("lần")}</span>}
      </div>
      {typeof detail.referer === "string" && detail.referer && (
        <a
          href={detail.referer}
          target="_blank"
          rel="noopener noreferrer nofollow"
          className="text-muted-foreground hover:text-foreground inline-flex max-w-[16rem] items-center gap-1"
          title={detail.referer}
        >
          <ExternalLink className="size-3 shrink-0" aria-hidden />
          <span className="truncate">{hostOf(detail.referer)}</span>
        </a>
      )}
    </div>
  );
}

export function LeadStatusSelect({ lead, disabled }: { lead: CustomerProvidedInfo; disabled?: boolean }) {
  const { tx: i18n } = useLocale();
  const patch = usePatchLead();
  const status = lead.status ?? "new";
  if (disabled || status === "converted") {
    return (
      <span className={cn("inline-flex rounded-full px-2 py-0.5 text-xs font-medium", STATUS_TONE[status])}>
        {labelOf(LEAD_STATUSES, status)}
      </span>
    );
  }
  return (
    <Select
      value={status}
      onValueChange={(value) => patch.mutate({ id: lead.id, data: { status: value } })}
      disabled={patch.isPending}
    >
      <SelectTrigger
        size="sm"
        className={cn("h-7 w-[9.5rem] border-0 text-xs font-medium shadow-none", STATUS_TONE[status])}
        aria-label={i18n("Trạng thái lead")}
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {Object.entries(LEAD_STATUSES)
          // "Đã thành khách" chỉ đặt qua thao tác chuyển thành khách hàng
          .filter(([key]) => key !== "converted")
          .map(([key, label]) => (
            <SelectItem key={key} value={key}>
              {i18n(label)}
            </SelectItem>
          ))}
      </SelectContent>
    </Select>
  );
}

function FilterSelect({
  value,
  onChange,
  allLabel,
  options,
}: {
  value: string | undefined;
  onChange: (value: string | undefined) => void;
  allLabel: string;
  options: Record<string, string>;
}) {
  const { tx: i18n } = useLocale();
  return (
    <Select value={value || ALL} onValueChange={(next) => onChange(next === ALL ? undefined : next)}>
      <SelectTrigger size="sm" className="w-44">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={ALL}>{i18n(allLabel)}</SelectItem>
        {Object.entries(options).map(([key, label]) => (
          <SelectItem key={key} value={key}>
            {i18n(label)}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export interface LeadFilterValues {
  source?: string;
  channel?: string;
  status?: string;
}

/** Lọc lead theo nguồn, kênh và trạng thái */
export function LeadFilters({
  values,
  onChange,
}: {
  values: LeadFilterValues;
  onChange: (values: LeadFilterValues) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <FilterSelect
        value={values.source}
        onChange={(source) => onChange({ ...values, source })}
        allLabel="Mọi nguồn"
        options={LEAD_SOURCES}
      />
      <FilterSelect
        value={values.channel}
        onChange={(channel) => onChange({ ...values, channel })}
        allLabel="Mọi kênh"
        options={LEAD_CHANNELS}
      />
      <FilterSelect
        value={values.status}
        onChange={(status) => onChange({ ...values, status })}
        allLabel="Mọi trạng thái"
        options={LEAD_STATUSES}
      />
    </div>
  );
}
