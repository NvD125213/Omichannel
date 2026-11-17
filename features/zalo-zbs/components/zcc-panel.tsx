"use client";



import { tr, asText } from "@/lib/i18n/translate";
import { useLocale } from "@/contexts/locale-context";
import { PhoneCall, PhoneOutgoing, Send } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { useCGVCallSDK } from "@/components/cgv-call-sdk-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/contexts/auth-context";
import {
  useZbsAction,
  useZccConfigs,
  useZccConsents,
} from "@/hooks/zalo-zbs/use-zalo-zbs";
import { cn } from "@/lib/utils";
import {
  type ZccConsent,
  type ZccStatus,
  formatVnd,
  zbsService,
} from "@/services/zalo-zbs/service";

export const ZCC_STATUS: Record<ZccStatus, { label: string; tone: "ok" | "wait" | "bad" | "muted" }> = {
  queued: { label: "Đang gửi", tone: "wait" },
  sending: { label: "Đang gửi", tone: "wait" },
  requested: { label: "Chờ khách đồng ý", tone: "wait" },
  accepted: { label: "Đã đồng ý", tone: "ok" },
  rejected: { label: "Từ chối", tone: "bad" },
  expired: { label: "Hết hạn, không phản hồi", tone: "muted" },
  failed: { label: "Gửi lỗi", tone: "bad" },
  cancelled: { label: "Đã hủy", tone: "muted" },
  call_expired: { label: "Hết hạn quyền gọi", tone: "muted" },
};

export function ZccStatusBadge({ status }: { status: ZccStatus }) {
  const { tx: i18n } = useLocale();
  const meta = ZCC_STATUS[status] ?? { label: status, tone: "muted" };
  return (
    <Badge
      variant="outline"
      className={cn(
        "text-[11px]",
        meta.tone === "ok" && "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
        meta.tone === "wait" && "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400",
        meta.tone === "bad" && "border-red-500/30 bg-red-500/10 text-red-600 dark:text-red-400",
        meta.tone === "muted" && "text-muted-foreground",
      )}
    >
      {i18n(meta.label)}
    </Badge>
  );
}

function stamp(iso: string | null) {
  if (!iso) return "";
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(d.getHours())}:${pad(d.getMinutes())} ${pad(d.getDate())}/${pad(d.getMonth() + 1)}`;
}

function daysLeft(iso: string | null) {
  if (!iso) return null;
  return Math.max(0, Math.ceil((new Date(iso).getTime() - Date.now()) / 86_400_000));
}

/** Gọi qua Zalo: softphone quay chuỗi prefix + số; tổng đài chuyển sang kênh Zalo OA */
export function useZccDial() {
  const { makeCall, ready } = useCGVCallSDK();
  const { user } = useAuth();
  const marked = useZbsAction((id: string) => zbsService.markCalled(id));
  return {
    ready,
    dial: (consent: Pick<ZccConsent, "id" | "dial" | "customer_id" | "customer_name" | "phone">) => {
      if (!consent.dial) return;
      if (!ready) {
        toast.error(tr("Softphone chưa sẵn sàng. Kiểm tra máy lẻ ở Thiết lập, mục Tổng đài."));
        return;
      }
      makeCall(consent.dial, {
        customer_id: consent.customer_id,
        tenant_id: user?.tenant_id,
        user_id: user?.id,
        display_name: consent.customer_name ?? consent.phone,
      });
      marked.mutate(consent.id);
    },
  };
}

function RequestForm() {
  const { tx: i18n } = useLocale();
  const { data, isLoading } = useZccConfigs();
  const oas = useMemo(() => (data?.oas ?? []).filter((oa) => oa.enabled), [data?.oas]);
  const [confId, setConfId] = useState("");
  const [text, setText] = useState("");
  const activeConf = confId || oas[0]?.conf_id || "";
  const phones = useMemo(
    () => text.split(/[\s,;]+/).map((p) => p.trim()).filter(Boolean),
    [text],
  );
  const send = useZbsAction(
    () => zbsService.requestConsents({ conf_id: activeConf, phones, source: phones.length > 1 ? "bulk" : "manual" }),
    undefined,
    "Chưa gửi được yêu cầu gọi. Bạn thử lại nhé.",
  );
  const price = data?.request_price.price ?? 0;

  if (isLoading) return <Skeleton className="h-48 w-full rounded-xl" />;
  if (oas.length === 0)
    return (
      <p className="text-muted-foreground rounded-xl border p-4 text-sm">
        {i18n("Chưa có OA nào bật gọi qua Zalo (ZCC). Quản trị viên vào Thiết lập, mục ZBS và ZCC, nhập prefix gọi ra và bật ZCC cho OA.")}
      </p>
    );
  return (
    <section className="bg-card space-y-3 rounded-xl border p-4">
      <div>
        <h3 className="text-sm font-semibold">{i18n("Xin quyền gọi qua Zalo")}</h3>
        <p className="text-muted-foreground text-xs">
          {i18n("Khách chưa tương tác với OA trong 30 ngày cần đồng ý trước. Khách có 24 giờ để đồng ý; đồng ý thì gọi miễn phí 30 ngày. Mỗi yêu cầu")} {formatVnd(price)}.
        </p>
      </div>
      {oas.length > 1 && (
        <div className="space-y-1">
          <Label className="text-xs">{i18n("OA gọi")}</Label>
          <Select value={activeConf} onValueChange={setConfId}>
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {oas.map((oa) => (
                <SelectItem key={oa.conf_id} value={oa.conf_id}>
                  {oa.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}
      <div className="space-y-1">
        <Label className="text-xs">{i18n("Số điện thoại (một hoặc nhiều số, mỗi số một dòng)")}</Label>
        <Textarea
          value={text}
          onChange={(event) => setText(event.target.value)}
          rows={4}
          placeholder={"0912 345 678\n0987 654 321"}
          className="font-mono text-sm"
        />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-muted-foreground text-xs">
          {phones.length > 0 ? i18n("{length} số · tối đa {v1}", { length: asText(phones.length), v1: asText(formatVnd(price * phones.length)) }) : i18n("Tối đa 500 số mỗi lần")}
        </span>
        <Button
          disabled={phones.length === 0 || phones.length > 500 || send.isPending}
          onClick={() =>
            send.mutate(undefined, {
              onSuccess: (result) => {
                const parts = [i18n("Đã gửi {n} yêu cầu", { n: asText(result.queued) })];
                if (result.skipped.length) parts.push(i18n("bỏ qua {n} số đã có yêu cầu hoặc đã đồng ý", { n: asText(result.skipped.length) }));
                if (result.invalid.length) parts.push(i18n("{n} số sai", { n: asText(result.invalid.length) }));
                toast.success(parts.join(", "));
                setText(result.invalid.join("\n"));
              },
            })
          }
        >
          <Send className="size-4" /> {i18n("Gửi yêu cầu gọi")}
        </Button>
      </div>
    </section>
  );
}

const FILTERS: { key: string; label: string; count?: "waiting" | "accepted" | "rejected" | "expired" | "failed" }[] = [
  { key: "", label: "Tất cả" },
  { key: "accepted", label: "Gọi được", count: "accepted" },
  { key: "waiting", label: "Chờ đồng ý", count: "waiting" },
  { key: "rejected", label: "Từ chối", count: "rejected" },
  { key: "expired", label: "Hết hạn", count: "expired" },
  { key: "failed", label: "Gửi lỗi", count: "failed" },
];

/** Tab ZCC: gửi yêu cầu cấp quyền gọi, theo dõi kết quả và gọi khách đã đồng ý */
export function ZccPanel() {
  const { tx: i18n } = useLocale();
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const [term, setTerm] = useState("");
  const [page, setPage] = useState(1);
  const { data, isLoading } = useZccConsents({ status: status || undefined, search: term || undefined, page });
  const { dial } = useZccDial();
  const items = data?.items ?? [];
  const totalPages = data?.pagination.total_pages ?? 1;

  return (
    <div className="grid gap-4 lg:grid-cols-[360px_minmax(0,1fr)]">
      <div className="lg:sticky lg:top-4 lg:self-start">
        <RequestForm />
      </div>
      <section className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap gap-1">
            {FILTERS.map((filter) => (
              <Button
                key={filter.key || "all"}
                size="sm"
                variant={status === filter.key ? "secondary" : "ghost"}
                className="h-8 gap-1.5"
                onClick={() => {
                  setStatus(filter.key);
                  setPage(1);
                }}
              >
                {i18n(filter.label)}
                {filter.count && (data?.counts[filter.count] ?? 0) > 0 && (
                  <span className="bg-muted-foreground/15 rounded-full px-1.5 text-[11px] tabular-nums">{data?.counts[filter.count]}</span>
                )}
              </Button>
            ))}
          </div>
          <form
            className="ml-auto min-w-[10rem]"
            onSubmit={(event) => {
              event.preventDefault();
              setTerm(search.trim());
              setPage(1);
            }}
          >
            <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={i18n("Tìm số")} inputMode="tel" className="h-8" />
          </form>
        </div>
        <div className="bg-card overflow-hidden rounded-xl border">
          {isLoading ? (
            <div className="space-y-2 p-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : items.length === 0 ? (
            <p className="text-muted-foreground px-4 py-10 text-center text-sm">{i18n("Chưa có yêu cầu gọi nào.")}</p>
          ) : (
            <ul className="divide-y">
              {items.map((item) => {
                const left = daysLeft(item.call_expires_at);
                return (
                  <li key={item.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 text-sm">
                        <span className="font-medium tabular-nums">{item.phone}</span>
                        {item.customer_name &&
                          (item.customer_id ? (
                            <Link href={`/customers/${item.customer_id}`} className="text-muted-foreground hover:underline">
                              {item.customer_name}
                            </Link>
                          ) : (
                            <span className="text-muted-foreground">{item.customer_name}</span>
                          ))}
                        <ZccStatusBadge status={item.status} />
                      </div>
                      <div className="text-muted-foreground text-xs">
                        {[
                          i18n("Gửi {when}", { when: asText(stamp(item.requested_at ?? item.created_at)) }),
                          item.responded_at && i18n("phản hồi {when}", { when: asText(stamp(item.responded_at)) }),
                          item.status === "accepted" && left !== null && i18n("còn {n} ngày gọi được", { n: asText(left) }),
                          item.status === "requested" && item.reply_expires_at && i18n("chờ tới {when}", { when: asText(stamp(item.reply_expires_at)) }),
                          item.called_at && i18n("đã gọi {when}", { when: asText(stamp(item.called_at)) }),
                          item.sent_by?.name,
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </div>
                      {item.error_message && item.status === "failed" && (
                        <p className="text-xs text-red-600 dark:text-red-400">{item.error_message}</p>
                      )}
                    </div>
                    {item.can_call && (
                      <Button size="sm" onClick={() => dial(item)} title={`Quay ${item.dial}`}>
                        <PhoneOutgoing className="size-4" /> {i18n("Gọi qua Zalo")}
                      </Button>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
        {totalPages > 1 && (
          <div className="flex justify-end gap-2">
            <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage(page - 1)}>
              {i18n("Trước")}
            </Button>
            <Button size="sm" variant="outline" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>
              Sau
            </Button>
          </div>
        )}
        <p className="text-muted-foreground flex items-center gap-1.5 text-xs">
          <PhoneCall className="size-3.5" /> {i18n("Gọi qua Zalo dùng softphone như cuộc gọi thường, số quay có thêm prefix của OA để tổng đài chuyển sang kênh Zalo.")}
        </p>
      </section>
    </div>
  );
}
