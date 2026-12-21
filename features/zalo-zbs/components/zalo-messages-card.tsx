"use client";


import { useLocale } from "@/contexts/locale-context";
import { MessageCircle, Phone, PhoneOutgoing, RefreshCw, Send } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { PERMISSIONS } from "@/constants/permission";
import { useAuth } from "@/contexts/auth-context";
import { useZbsAction, useZbsMessages, useZccCallInfo } from "@/hooks/zalo-zbs/use-zalo-zbs";
import { cn } from "@/lib/utils";
import { type ZbsMessage, formatVnd, zbsService } from "@/services/zalo-zbs/service";
import { ZccStatusBadge, useZccDial } from "./zcc-panel";
import { ZaloSendDialog, useCanSendZalo } from "./zalo-send-dialog";

export const MESSAGE_STATUS: Record<
  ZbsMessage["status"],
  { label: string; tone: "ok" | "wait" | "bad" | "muted" }
> = {
  invalid: { label: "Dòng lỗi", tone: "bad" },
  draft: { label: "Chưa chạy", tone: "muted" },
  queued: { label: "Chờ gửi", tone: "wait" },
  sending: { label: "Đang gửi", tone: "wait" },
  sent: { label: "Đã gửi", tone: "ok" },
  delivered: { label: "Đã tới máy", tone: "ok" },
  failed: { label: "Lỗi", tone: "bad" },
  skipped: { label: "Bỏ qua", tone: "muted" },
  expired: { label: "Không tới máy", tone: "bad" },
  cancelled: { label: "Đã hủy", tone: "muted" },
};

export function MessageStatusBadge({ status }: { status: ZbsMessage["status"] }) {
  const { tx: i18n } = useLocale();
  const meta = MESSAGE_STATUS[status] ?? { label: status, tone: "muted" };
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

function when(iso: string) {
  const date = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(date.getHours())}:${pad(date.getMinutes())} ${pad(date.getDate())}/${pad(date.getMonth() + 1)}`;
}

function daysLeft(iso: string) {
  return Math.max(0, Math.ceil((new Date(iso).getTime() - Date.now()) / 86_400_000));
}

/** Gọi qua Zalo (ZCC) cho số của khách: gọi được thì nút Gọi, chưa có quyền thì nút Xin quyền gọi */
function ZccRow({ customerId, phone }: { customerId: string; phone: string }) {
  const { tx: i18n } = useLocale();
  const { data } = useZccCallInfo(phone);
  const { dial } = useZccDial();
  const oa = data?.oas[0];
  const request = useZbsAction(
    () => zbsService.requestConsents({ conf_id: oa?.conf_id ?? "", phones: [phone], source: "customer", customer_id: customerId }),
  );
  const check = useZbsAction(() => zbsService.consentStatus(phone, oa?.conf_id));
  if (!oa) return null;
  const consent = oa.consent;
  const checkButton = (
    <Button
      size="sm"
      variant="ghost"
      className="h-7"
      disabled={check.isPending}
      title={i18n("Hỏi Zalo xem khách đã cấp quyền gọi chưa (không tốn phí)")}
      onClick={() =>
        check.mutate(undefined, {
          onSuccess: (result) => {
            const item = result.oas.find((o) => o.conf_id === oa.conf_id) ?? result.oas[0];
            if (item?.granted) toast.success(i18n("Khách đã cấp quyền gọi"));
            else if (item?.result === "none") toast.info(i18n("Khách chưa cấp quyền gọi hoặc quyền đã hết hạn"));
            else toast.error(item?.zalo_message ?? i18n("Chưa kiểm tra được với Zalo"));
          },
        })
      }
    >
      <RefreshCw className={cn("size-3.5", check.isPending && "animate-spin")} /> {i18n("Kiểm tra")}
    </Button>
  );
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-2.5">
      <span className="flex items-center gap-2 text-xs">
        <span className="font-medium">{i18n("Gọi qua Zalo")}</span>
        {consent && consent.status !== "accepted" && <ZccStatusBadge status={consent.status} />}
        {consent?.can_call && consent.call_expires_at && (
          <span className="text-muted-foreground" title={i18n("Khách đã đồng ý, OA gọi miễn phí tới hạn này")}>
            {i18n("Hạn gọi")} {when(consent.call_expires_at)} · {i18n("còn")} {daysLeft(consent.call_expires_at)} {i18n("ngày")}
          </span>
        )}
      </span>
      {consent?.can_call ? (
        <Button size="sm" className="h-7" onClick={() => dial({ ...consent, customer_id: customerId })}>
          <PhoneOutgoing className="size-3.5" /> {i18n("Gọi")}
        </Button>
      ) : consent && ["queued", "sending", "requested"].includes(consent.status) ? (
        <span className="flex items-center gap-1">
          <span className="text-muted-foreground text-xs">{i18n("Chờ khách đồng ý")}</span>
          {checkButton}
        </span>
      ) : (
        <span className="flex items-center gap-1">
          {checkButton}
          <Button
          size="sm"
          variant="outline"
          className="h-7"
          disabled={request.isPending}
          onClick={() =>
            request.mutate(undefined, {
              onSuccess: (result) =>
                result.queued ? toast.success(i18n("Đã gửi yêu cầu cấp quyền gọi")) : toast.info(result.skipped[0]?.reason ?? "Không gửi thêm yêu cầu"),
            })
          }
        >
          {i18n("Xin quyền gọi ·")} {formatVnd(data?.request_price.price)}
          </Button>
        </span>
      )}
    </div>
  );
}

/** Thẻ "ZBS" trên hồ sơ khách: gửi tin ZBS, gọi qua Zalo (ZCC) và các tin đã gửi gần đây */
export function ZaloMessagesCard({ customerId, phone }: { customerId: string; phone?: string | null }) {
  const { tx: i18n } = useLocale();
  const canSend = useCanSendZalo();
  const { hasPermission, modules } = useAuth();
  const canCall = modules?.zalo_zbs === true && hasPermission(PERMISSIONS.SEND_ZALO_CALL_REQUEST);
  const [open, setOpen] = useState(false);
  const { data, isLoading } = useZbsMessages({ customer_id: customerId }, canSend);
  if (!canSend && !canCall) return null;
  const items = data?.items ?? [];
  return (
    <section className="bg-card overflow-hidden rounded-xl border">
      <header className="flex items-center justify-between gap-2 border-b px-4 py-2.5">
        <h3 className="flex items-center gap-2 text-sm font-semibold">
          <Send className="text-muted-foreground size-4" />
          ZBS
        </h3>
        {canSend && (
          <Button type="button" size="sm" variant="outline" className="h-7" onClick={() => setOpen(true)}>
            {i18n("Gửi tin")}
          </Button>
        )}
      </header>
      {canCall && phone && <ZccRow customerId={customerId} phone={phone} />}
      {canSend && (
      <div className="p-4">
        {isLoading ? (
          <Skeleton className="h-10 w-full" />
        ) : items.length === 0 ? (
          <p className="text-muted-foreground text-xs">{i18n("Chưa gửi tin ZBS nào cho khách này.")}</p>
        ) : (
          <ul className="space-y-2.5">
            {items.map((item) => (
              <li key={item.id} className="text-sm">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate font-medium">{item.template_label}</span>
                  <MessageStatusBadge status={item.status} />
                </div>
                <div className="text-muted-foreground flex flex-wrap items-center gap-x-2 text-xs">
                  <span className="inline-flex items-center gap-1">
                    {(item.channel ?? item.planned_channel) === "uid" ? (
                      <MessageCircle className="size-3" />
                    ) : (
                      <Phone className="size-3" />
                    )}
                    {(item.channel ?? item.planned_channel) === "uid" ? "Chat Zalo" : item.phone}
                  </span>
                  <span>{when(item.created_at)}</span>
                  {item.charged && item.price ? <span>{formatVnd(item.price)}</span> : null}
                  {item.campaign_id && <span>{i18n("Chiến dịch")}</span>}
                </div>
                {item.error_message && !item.is_authentication && ["failed", "skipped", "expired"].includes(item.status) && (
                  <p className="text-xs text-red-600 dark:text-red-400">{item.error_message}</p>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
      )}
      {open && (
        <ZaloSendDialog open onOpenChange={setOpen} source="customer" customerId={customerId} />
      )}
    </section>
  );
}
