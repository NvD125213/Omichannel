"use client";



import { tr } from "@/lib/i18n/translate";
import { useLocale } from "@/contexts/locale-context";
import { MessageCircle, Phone } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { EmptyData } from "@/components/empty-data";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useZbsHistory } from "@/hooks/zalo-zbs/use-zalo-zbs";
import { type ZbsHistoryItem, formatVnd } from "@/services/zalo-zbs/service";
import { MessageStatusBadge } from "./zalo-messages-card";

const ALL = "__all";
const SOURCE_LABEL: Record<string, string> = {
  manual: "Gửi theo số",
  chat: "Từ chat",
  ticket: "Từ ticket",
  customer: "Từ hồ sơ khách",
};

function stamp(iso: string) {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(d.getHours())}:${pad(d.getMinutes())} ${pad(d.getDate())}/${pad(d.getMonth() + 1)}`;
}

function origin(item: ZbsHistoryItem, onCampaign: (id: string) => void) {
  if (item.campaign_id)
    return (
      <button type="button" className="text-primary truncate hover:underline" onClick={() => onCampaign(item.campaign_id as string)}>
        {tr("Chiến dịch")} {item.campaign_name}
      </button>
    );
  return <span>{tr(SOURCE_LABEL[item.source]) ?? item.source}</span>;
}

/** Mọi tin ZBS đã gửi: gửi theo số, từ chat, ticket, hồ sơ khách và chiến dịch */
export function MessageHistory({ onOpenCampaign }: { onOpenCampaign: (id: string) => void }) {
  const { tx: i18n } = useLocale();
  const [source, setSource] = useState(ALL);
  const [status, setStatus] = useState(ALL);
  const [search, setSearch] = useState("");
  const [term, setTerm] = useState("");
  const [page, setPage] = useState(1);
  const { data, isLoading } = useZbsHistory({
    source: source === ALL ? undefined : source,
    status: status === ALL ? undefined : status,
    search: term || undefined,
    page,
  });
  const items = data?.items ?? [];
  const totalPages = data?.pagination.total_pages ?? 1;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <form
          className="min-w-[12rem] flex-1"
          onSubmit={(event) => {
            event.preventDefault();
            setTerm(search.trim());
            setPage(1);
          }}
        >
          <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={i18n("Tìm theo số điện thoại")} inputMode="tel" />
        </form>
        <Select value={source} onValueChange={(value) => { setSource(value); setPage(1); }}>
          <SelectTrigger className="w-44">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>{i18n("Mọi nguồn")}</SelectItem>
            <SelectItem value="single">{i18n("Gửi lẻ")}</SelectItem>
            <SelectItem value="manual">{i18n("Gửi theo số")}</SelectItem>
            <SelectItem value="campaign">{i18n("Chiến dịch")}</SelectItem>
          </SelectContent>
        </Select>
        <Select value={status} onValueChange={(value) => { setStatus(value); setPage(1); }}>
          <SelectTrigger className="w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>{i18n("Mọi trạng thái")}</SelectItem>
            <SelectItem value="done">{i18n("Đã gửi")}</SelectItem>
            <SelectItem value="waiting">{i18n("Đang chờ")}</SelectItem>
            <SelectItem value="failed">{i18n("Lỗi, bỏ qua")}</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="bg-card overflow-hidden rounded-xl border">
        <div className="text-muted-foreground hidden gap-3 border-b px-4 py-2 text-xs font-medium md:grid md:grid-cols-[6.5rem_minmax(0,1.2fr)_minmax(0,1.2fr)_minmax(0,1fr)_7rem_5rem]">
          <span>{i18n("Thời gian")}</span>
          <span>{i18n("Người nhận")}</span>
          <span>{i18n("Mẫu")}</span>
          <span>{i18n("Nguồn")}</span>
          <span>{i18n("Trạng thái")}</span>
          <span className="text-right">{i18n("Tiền")}</span>
        </div>
        {isLoading ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-10 w-full" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="py-10">
            <EmptyData icon={MessageCircle} title={i18n("Chưa có tin nào")} description={i18n("Tin gửi theo số, từ chat, ticket và chiến dịch hiện ở đây.")} showButton={false} buttonText="" onButtonClick={() => null} />
          </div>
        ) : (
          <ul className="divide-y">
            {items.map((item) => (
              <li
                key={item.id}
                className="grid grid-cols-2 gap-x-3 gap-y-1 px-4 py-2.5 text-sm md:grid-cols-[6.5rem_minmax(0,1.2fr)_minmax(0,1.2fr)_minmax(0,1fr)_7rem_5rem] md:items-center"
              >
                <span className="text-muted-foreground text-xs tabular-nums">{stamp(item.created_at)}</span>
                <span className="min-w-0 truncate">
                  <span className="inline-flex items-center gap-1 font-medium tabular-nums">
                    {(item.channel ?? item.planned_channel) === "uid" ? <MessageCircle className="size-3.5" /> : <Phone className="size-3.5" />}
                    {item.phone ?? "Chat Zalo"}
                  </span>
                  {item.customer_name &&
                    (item.customer_id ? (
                      <Link href={`/customers/${item.customer_id}`} className="text-muted-foreground block truncate text-xs hover:underline">
                        {item.customer_name}
                      </Link>
                    ) : (
                      <span className="text-muted-foreground block truncate text-xs">{item.customer_name}</span>
                    ))}
                </span>
                <span className="min-w-0 truncate text-xs md:text-sm">{item.template_label}</span>
                <span className="text-muted-foreground min-w-0 truncate text-xs">
                  {origin(item, onOpenCampaign)}
                  {item.sent_by?.name && <span className="block truncate">{item.sent_by.name}</span>}
                </span>
                <span className="min-w-0">
                  <MessageStatusBadge status={item.status} />
                  {item.error_message && !item.is_authentication && ["failed", "skipped", "expired"].includes(item.status) && (
                    <span className="block truncate text-[11px] text-red-600 dark:text-red-400" title={item.error_message}>
                      {item.error_message}
                    </span>
                  )}
                </span>
                <span className="text-right text-xs tabular-nums">{item.charged && item.price ? formatVnd(item.price) : "—"}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
      {totalPages > 1 && (
        <div className="flex items-center justify-end gap-2 text-sm">
          <span className="text-muted-foreground">
            Trang {page} / {totalPages}
          </span>
          <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage(page - 1)}>
            {i18n("Trước")}
          </Button>
          <Button size="sm" variant="outline" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>
            Sau
          </Button>
        </div>
      )}
    </div>
  );
}
