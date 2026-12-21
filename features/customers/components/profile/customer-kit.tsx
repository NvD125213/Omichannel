"use client";



import { tr, asText } from "@/lib/i18n/translate";
import { useLocale } from "@/contexts/locale-context";
import {
  format,
  formatDistanceToNowStrict,
  isToday,
  isYesterday,
} from "date-fns";
import { vi } from "date-fns/locale";
import { Check, ChevronLeft, ChevronRight, Copy } from "lucide-react";
import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { CustomerTag } from "@/services/customer/crm-service";
import { parseApiDateTime } from "@/utils/convert-time";

/** Dùng chung cho hồ sơ 360, thẻ khách trong ticket và popup cuộc gọi. */

const AVATAR_TONES = [
  "bg-sky-500/15 text-sky-700 dark:text-sky-300",
  "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
  "bg-amber-500/15 text-amber-700 dark:text-amber-300",
  "bg-violet-500/15 text-violet-700 dark:text-violet-300",
  "bg-rose-500/15 text-rose-700 dark:text-rose-300",
  "bg-teal-500/15 text-teal-700 dark:text-teal-300",
];

function initialsOf(name: string) {
  // "Admin Platform (CGV)" lấy chữ của "Admin Platform", bỏ phần chú thích trong ngoặc
  const parts = name
    .replace(/\(.*?\)/g, " ")
    .trim()
    .split(/\s+/)
    .map((part) => part.replace(/^[^\p{L}\p{N}]+/u, ""))
    .filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function toneOf(name: string) {
  let hash = 0;
  for (const char of name) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return AVATAR_TONES[hash % AVATAR_TONES.length];
}

export function CustomerAvatar({
  name,
  className,
}: {
  name: string;
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className={cn(
        "flex size-10 shrink-0 items-center justify-center rounded-full text-sm font-semibold select-none",
        toneOf(name),
        className,
      )}
    >
      {initialsOf(name)}
    </span>
  );
}

/** "5 phút trước", "3 ngày trước". */
export function timeAgo(iso?: string | null) {
  if (!iso) return "";
  const date = parseApiDateTime(iso);
  if (Number.isNaN(date.getTime())) return "";
  return formatDistanceToNowStrict(date, { addSuffix: true, locale: vi });
}

/** "14:32 06/11/2026". */
export function formatStamp(iso?: string | null) {
  if (!iso) return "";
  const date = parseApiDateTime(iso);
  if (Number.isNaN(date.getTime())) return "";
  return format(date, "HH:mm dd/MM/yyyy");
}

/** "06/11/2026". */
export function formatDate(iso?: string | null) {
  if (!iso) return "";
  const date = parseApiDateTime(iso);
  if (Number.isNaN(date.getTime())) return "";
  return format(date, "dd/MM/yyyy");
}

export function formatClock(iso?: string | null) {
  if (!iso) return "";
  const date = parseApiDateTime(iso);
  if (Number.isNaN(date.getTime())) return "";
  return format(date, "HH:mm");
}

/** Nhãn nhóm theo ngày của dòng thời gian. */
export function dayLabel(iso?: string | null) {
  if (!iso) return tr("Không rõ thời gian");
  const date = parseApiDateTime(iso);
  if (Number.isNaN(date.getTime())) return tr("Không rõ thời gian");
  if (isToday(date)) return tr("Hôm nay");
  if (isYesterday(date)) return tr("Hôm qua");
  return format(date, "EEEE, dd/MM/yyyy", { locale: vi });
}

export function dayKey(iso?: string | null) {
  if (!iso) return "unknown";
  const date = parseApiDateTime(iso);
  return Number.isNaN(date.getTime()) ? "unknown" : format(date, "yyyy-MM-dd");
}

/** m:ss cho thời lượng một cuộc gọi. */
export function formatCallDuration(seconds?: number | null) {
  const total = Math.max(0, seconds ?? 0);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}

/** "1h 13p", "12 phút", "45 giây": ngắn gọn cho thẻ số liệu. */
export function formatTalkTimeShort(seconds?: number | null) {
  const total = Math.max(0, Math.round(seconds ?? 0));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  if (hours > 0) return `${hours}h ${String(minutes).padStart(2, "0")}p`;
  if (minutes > 0) return tr("{minutes} phút", { minutes: asText(minutes) });
  return tr("{total} giây", { total: asText(total) });
}

export const CALL_STATUS_LABELS: Record<string, string> = {
  created: "Đã tạo",
  ringing: "Đang đổ chuông",
  answered: "Đã nghe",
  ended: "Kết thúc",
  missed: "Nhỡ máy",
  busy: "Máy bận",
  no_answer: "Không trả lời",
  failed: "Thất bại",
};

/** Cuộc gọi không thành công để tô màu cảnh báo. */
export const FAILED_CALL_STATUSES = new Set([
  "missed",
  "busy",
  "no_answer",
  "failed",
]);

const CHANNEL_LABELS: Record<string, string> = {
  "Channel::Api": "Zalo OA",
  "Channel::WebWidget": "Live chat",
  "Channel::Email": "Email",
  "Channel::FacebookPage": "Facebook",
};

export function channelLabel(channel?: string | null) {
  if (!channel) return tr("Hội thoại");
  return tr(CHANNEL_LABELS[channel]) ?? channel.replace("Channel::", "");
}

export function CustomerTagList({
  tags,
  className,
  limit,
}: {
  tags: CustomerTag[];
  className?: string;
  limit?: number;
}) {
  if (tags.length === 0) return null;
  const shown = limit ? tags.slice(0, limit) : tags;
  const hidden = tags.length - shown.length;
  return (
    <div className={cn("flex flex-wrap gap-1", className)}>
      {shown.map((tag) => (
        <Badge
          key={tag.id}
          variant="outline"
          className="h-5 px-1.5 text-[11px]"
          style={
            tag.color
              ? {
                  backgroundColor: tag.color,
                  borderColor: tag.color,
                  color: "#ffffff",
                }
              : undefined
          }
        >
          {tag.name}
        </Badge>
      ))}
      {hidden > 0 && (
        <Badge variant="secondary" className="h-5 px-1.5 text-[11px]">
          +{hidden}
        </Badge>
      )}
    </div>
  );
}

/** Giá trị có nút sao chép (SĐT, email). */
export function CopyValue({
  value,
  label,
  icon,
  className,
}: {
  value: string;
  label: string;
  icon?: ReactNode;
  className?: string;
}) {
  const { tx: i18n } = useLocale();
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error(i18n("Không sao chép được"));
    }
  };

  return (
    <span className={cn("group inline-flex min-w-0 items-center gap-1.5", className)}>
      {icon}
      <span className="truncate">{value}</span>
      <button
        type="button"
        onClick={copy}
        aria-label={i18n("Sao chép {label}", { label: asText(label) })}
        title={i18n("Sao chép {label}", { label: asText(label) })}
        className="text-muted-foreground hover:text-foreground focus-visible:ring-ring/50 shrink-0 rounded p-0.5 opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100 focus-visible:ring-2"
      >
        {copied ? (
          <Check className="size-3.5 text-emerald-500" />
        ) : (
          <Copy className="size-3.5" />
        )}
      </button>
    </span>
  );
}

export function Pager({
  page,
  totalPages,
  onChange,
}: {
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
}) {
  const { tx: i18n } = useLocale();
  if (totalPages <= 1) return null;
  return (
    <div className="flex items-center justify-end gap-2">
      <span className="text-muted-foreground text-sm">
        Trang {page}/{totalPages}
      </span>
      <Button
        type="button"
        variant="outline"
        size="icon"
        className="size-8"
        disabled={page <= 1}
        onClick={() => onChange(page - 1)}
      >
        <ChevronLeft className="size-4" />
        <span className="sr-only">{i18n("Trang trước")}</span>
      </Button>
      <Button
        type="button"
        variant="outline"
        size="icon"
        className="size-8"
        disabled={page >= totalPages}
        onClick={() => onChange(page + 1)}
      >
        <ChevronRight className="size-4" />
        <span className="sr-only">Trang sau</span>
      </Button>
    </div>
  );
}
