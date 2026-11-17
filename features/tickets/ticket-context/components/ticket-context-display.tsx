"use client";


import { tr } from "@/lib/i18n/translate";
import { useLocale } from "@/contexts/locale-context";
import { useState } from "react";
import { MessageSquare, Trash2 } from "lucide-react";
import Link from "next/link";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useDeleteTicketContext } from "@/hooks/ticket/ticket-contexts/use-ticket-context";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

interface TicketContext {
  id: string;
  context_type: string;
  source_type: string;
  context_id: string;
  created_at: string;
  /** Giá trị có thể là chữ, số, mảng (nhãn) hoặc object (thuộc tính liên hệ) tùy nguồn tạo bối cảnh */
  context_metadata: Record<string, unknown>;
  tenant_id: string;
}

interface TicketContextDisplayProps {
  context: TicketContext;
}

const CONTEXT_TYPES: Record<string, string> = {
  messaging_conversation: "Hội thoại",
  call: "Cuộc gọi",
};

// Không hiện tên nền tảng nhắn tin cho người dùng (docs/white_label.md)
const SOURCES: Record<string, string> = {
  chatwoot: "Tin nhắn",
  messaging: "Tin nhắn",
  call: "Tổng đài",
  manual: "Nhân viên thêm",
};

const FIELD_LABELS: Record<string, string> = {
  contact_name: "Khách",
  contact_phone: "Số điện thoại",
  contact_email: "Email",
  channel: "Kênh",
  inbox_name: "Hộp thư",
  labels: "Nhãn",
  conversation_status: "Trạng thái hội thoại",
  conversation_created_at: "Bắt đầu hội thoại",
  contact_attributes: "Thông tin khách",
  company_name: "Công ty",
  city: "Thành phố",
  country: "Quốc gia",
  description: "Ghi chú",
};

// Mã nội bộ, nhân viên không cần đọc
const HIDDEN_FIELDS = new Set(["contact_id", "inbox_id", "display_id", "messaging_account_id", "account_id"]);

const CONVERSATION_STATUSES: Record<string, string> = {
  open: "Đang mở",
  pending: "Đang chờ",
  snoozed: "Tạm hoãn",
  resolved: "Đã xử lý",
};

function channelLabel(raw: string) {
  const value = raw.toLowerCase().replace(/\s/g, "");
  if (value.includes("webwidget")) return "Website";
  if (value.includes("facebook")) return "Facebook";
  if (value.includes("instagram")) return "Instagram";
  if (value.includes("telegram")) return "Telegram";
  if (value.includes("line")) return "LINE";
  if (value.includes("whatsapp")) return "WhatsApp";
  if (value.includes("email")) return "Email";
  if (value.includes("sms")) return "SMS";
  if (value.includes("api")) return tr("Kênh API");
  return raw;
}

function formatDate(date: Date) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(date.getHours())}:${pad(date.getMinutes())} ${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()}`;
}

/** Giá trị bất kỳ thành chữ để hiển thị; rỗng thì null để bỏ dòng đó. React không vẽ được object. */
function formatValue(key: string, value: unknown): string | null {
  if (value === null || value === undefined || value === "") return null;
  if (key === "channel" && typeof value === "string") return channelLabel(value);
  if (key === "conversation_status" && typeof value === "string") return CONVERSATION_STATUSES[value] ?? value;
  if (key.endsWith("_created_at") || key.endsWith("_at")) {
    const date =
      typeof value === "number"
        ? new Date(value < 1e11 ? value * 1000 : value)
        : typeof value === "string"
          ? new Date(value)
          : null;
    if (date && !Number.isNaN(date.getTime())) return formatDate(date);
  }
  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") return String(value);
  if (Array.isArray(value)) {
    const parts = value.map((item) => formatValue("", item)).filter(Boolean);
    return parts.length ? parts.join(", ") : null;
  }
  if (typeof value === "object") {
    const parts = Object.entries(value as Record<string, unknown>)
      .map(([childKey, child]) => {
        const text = formatValue(childKey, child);
        return text ? `${FIELD_LABELS[childKey] ?? childKey}: ${text}` : null;
      })
      .filter(Boolean);
    return parts.length ? parts.join(" · ") : null;
  }
  return null;
}

function initials(name: string) {
  const words = name.trim().split(/\s+/);
  return (words.length > 1 ? words[0][0] + words[words.length - 1][0] : name.slice(0, 2)).toUpperCase();
}

export default function TicketContextDisplay({
  context,
}: TicketContextDisplayProps) {
  const { tx: i18n } = useLocale();
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const { mutate: deleteContext, isPending: isDeleting } =
    useDeleteTicketContext();

  const handleDelete = () => {
    deleteContext(context.id, {
      onSuccess: () => {
        setIsDeleteDialogOpen(false);
      },
    });
  };

  const metadata = context.context_metadata ?? {};
  const contactName = formatValue("contact_name", metadata.contact_name);
  const displayId = metadata.display_id;
  const conversationId =
    typeof displayId === "number" || (typeof displayId === "string" && /^\d+$/.test(displayId))
      ? String(displayId)
      : null;
  const typeLabel = CONTEXT_TYPES[context.context_type] ?? context.context_type;
  const title = contactName ?? typeLabel;
  const rows = Object.entries(metadata)
    .filter(([key]) => !HIDDEN_FIELDS.has(key) && key !== "contact_name")
    .map(([key, value]) => [FIELD_LABELS[key] ?? key, formatValue(key, value)] as const)
    .filter((row): row is readonly [string, string] => Boolean(row[1]));

  return (
    <div className="relative rounded-lg border border-transparent bg-white p-4 transition-all duration-300 dark:border-zinc-700 dark:bg-zinc-800/50">
      <div className="mb-3 flex items-start gap-3">
        <Avatar className="h-10 w-10 border-2 border-white shadow-sm dark:border-zinc-700">
          <AvatarFallback className="bg-blue-100 font-semibold text-blue-600 dark:bg-blue-900/30 dark:text-blue-400">
            {initials(title)}
          </AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1">
          <div className="mb-1 flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
            <div className="flex min-w-0 flex-wrap items-center gap-2">
              <h3 className="truncate text-sm font-semibold text-gray-900 dark:text-zinc-100">{title}</h3>
              <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[10px] font-medium text-gray-700 dark:bg-zinc-800 dark:text-zinc-300">
                {typeLabel}
              </span>
              {conversationId && (
                <Link
                  href={`/chats?conversation_id=${conversationId}`}
                  className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:underline dark:text-blue-400"
                >
                  <MessageSquare className="h-3 w-3" aria-hidden />#{conversationId}
                </Link>
              )}
            </div>
            <div className="text-xs text-gray-500 dark:text-zinc-400">
              {context.created_at ? formatDate(new Date(context.created_at)) : ""}
            </div>
          </div>
          <div className="text-xs text-gray-500 dark:text-zinc-400">
            {i18n("Nguồn:")}{" "}
            <span className="font-medium text-gray-700 dark:text-zinc-300">
              {SOURCES[context.source_type] ?? context.source_type}
            </span>
          </div>
        </div>
      </div>

      {rows.length > 0 && (
        <dl className="grid grid-cols-[minmax(7rem,auto)_1fr] gap-x-4 gap-y-1 rounded-md bg-gray-50 px-3 py-2 text-xs sm:ml-13 dark:bg-zinc-900/40">
          {rows.map(([label, text]) => (
            <div key={label} className="contents">
              <dt className="text-gray-500 dark:text-zinc-400">{i18n(label)}</dt>
              <dd className="min-w-0 break-words text-gray-800 dark:text-zinc-200">{text}</dd>
            </div>
          ))}
        </dl>
      )}

      <div className="flex items-center justify-end pt-3 text-xs">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setIsDeleteDialogOpen(true);
          }}
          className="flex items-center gap-1.5 text-gray-500 transition hover:text-red-600 dark:text-zinc-400 dark:hover:text-red-400"
        >
          <Trash2 className="h-3.5 w-3.5" />
          {i18n("Xóa")}
        </button>
      </div>

      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{i18n("Xóa bối cảnh")}</DialogTitle>
            <DialogDescription>
              {i18n("Bỏ bối cảnh này khỏi ticket? Hội thoại hoặc cuộc gọi gốc không bị xóa.")}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="ghost"
              onClick={() => setIsDeleteDialogOpen(false)}
              disabled={isDeleting}
            >
              {i18n("Hủy")}
            </Button>
            <Button
              variant="destructive"
              onClick={handleDelete}
              disabled={isDeleting}
            >
              {isDeleting ? i18n("Đang xóa...") : i18n("Xóa")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
