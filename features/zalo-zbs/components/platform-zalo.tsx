"use client";


import { useLocale } from "@/contexts/locale-context";
import { Wallet } from "lucide-react";
import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { useZbsAction, useZbsPlatform } from "@/hooks/zalo-zbs/use-zalo-zbs";
import { cn } from "@/lib/utils";
import {
  type ZbsBillingConfig,
  type ZbsPlatformTenant,
  formatVnd,
  zbsPlatformService,
} from "@/services/zalo-zbs/service";

const FIELDS: { key: keyof ZbsBillingConfig; label: string; hint: string }[] = [
  { key: "default_cost", label: "Giá vốn mặc định (đ)", hint: "Khi mẫu không có giá từ Zalo" },
  { key: "markup_percent", label: "Cộng thêm (%)", hint: "Giá bán = giá vốn + phần trăm này" },
  { key: "min_price", label: "Giá bán tối thiểu (đ)", hint: "" },
  { key: "uid_cost_percent", label: "Giá vốn qua chat (% giá SĐT)", hint: "Zalo chưa công bố bảng giá UID" },
  { key: "daily_cap", label: "Trần tin mỗi ngày", hint: "Bỏ trống là không giới hạn" },
  { key: "zcc_request_cost", label: "Giá vốn yêu cầu gọi ZCC (đ)", hint: "Zalo: 440đ gồm VAT" },
];

function toDraft(config: ZbsBillingConfig) {
  return Object.fromEntries(FIELDS.map(({ key }) => [key, config[key] == null ? "" : String(config[key])]));
}

function ConfigForm({
  config,
  onSave,
  saving,
  allowEmpty,
}: {
  config: ZbsBillingConfig;
  onSave: (payload: Partial<ZbsBillingConfig>) => void;
  saving: boolean;
  allowEmpty: boolean;
}) {
  const { tx: i18n } = useLocale();
  const [draft, setDraft] = useState<Record<string, string>>(toDraft(config));
  const [paused, setPaused] = useState(Boolean(config.sending_paused));
  const [reason, setReason] = useState(config.paused_reason ?? "");
  useEffect(() => {
    setDraft(toDraft(config));
    setPaused(Boolean(config.sending_paused));
    setReason(config.paused_reason ?? "");
  }, [config]);
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {FIELDS.map(({ key, label, hint }) => (
          <div key={key} className="space-y-1">
            <Label className="text-xs">{i18n(label)}</Label>
            <Input
              type="number"
              min={0}
              value={draft[key]}
              placeholder={allowEmpty ? i18n("Theo mặc định") : ""}
              onChange={(event) => setDraft((current) => ({ ...current, [key]: event.target.value }))}
              className="h-9"
            />
            {i18n(hint) && <p className="text-muted-foreground text-[11px]">{i18n(hint)}</p>}
          </div>
        ))}
      </div>
      <div className="flex items-start justify-between gap-3 rounded-lg border px-3 py-2.5">
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="text-sm font-medium">{i18n("Dừng gửi")}</div>
          <Input value={reason} onChange={(event) => setReason(event.target.value)} placeholder={i18n("Lý do (hiện cho doanh nghiệp)")} className="h-8 text-xs" disabled={!paused} />
        </div>
        <Switch checked={paused} onCheckedChange={setPaused} />
      </div>
      <div className="flex justify-end">
        <Button
          disabled={saving}
          onClick={() =>
            onSave({
              ...Object.fromEntries(FIELDS.map(({ key }) => [key, draft[key] === "" ? null : Number(draft[key])])),
              sending_paused: paused,
              paused_reason: paused ? reason.trim() || null : null,
            })
          }
        >
          {i18n("Lưu")}
        </Button>
      </div>
    </div>
  );
}

function TopupDialog({ tenant, onClose }: { tenant: ZbsPlatformTenant; onClose: () => void }) {
  const { tx: i18n } = useLocale();
  const [kind, setKind] = useState<"topup" | "adjust" | "refund">("topup");
  const [amount, setAmount] = useState("");
  const [reference, setReference] = useState("");
  const [note, setNote] = useState("");
  const [credit, setCredit] = useState(String(tenant.wallet?.credit_limit ?? 0));
  const [lowAlert, setLowAlert] = useState(String(tenant.wallet?.low_alert ?? 0));
  const add = useZbsAction(
    () => zbsPlatformService.addEntry(tenant.tenant_id, { kind, amount: Number(amount), reference: reference.trim() || undefined, note: note.trim() || undefined }),
    "Đã ghi vào ví",
  );
  const settings = useZbsAction(
    () => zbsPlatformService.updateWallet(tenant.tenant_id, { credit_limit: Number(credit) || 0, low_alert: Number(lowAlert) || 0 }),
    "Đã lưu ví",
  );
  const value = Number(amount);
  const valid = Number.isFinite(value) && value !== 0 && (kind === "adjust" || value > 0) && (kind !== "topup" || reference.trim());
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{i18n("Ví Zalo:")} {tenant.name}</DialogTitle>
          <DialogDescription>{i18n("Số dư")} {formatVnd(tenant.wallet?.balance)}{i18n(", khả dụng")} {formatVnd(tenant.wallet?.available)}.</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div className="flex gap-2">
            {(["topup", "refund", "adjust"] as const).map((item) => (
              <Button key={item} size="sm" variant={kind === item ? "default" : "outline"} onClick={() => setKind(item)}>
                {{ topup: "Nạp tiền", refund: "Hoàn tiền", adjust: "Điều chỉnh" }[item]}
              </Button>
            ))}
          </div>
          <div className="space-y-1">
            <Label className="text-xs">{i18n("Số tiền (đ)")}{kind === "adjust" ? i18n(", âm để trừ") : ""}</Label>
            <Input type="number" value={amount} onChange={(event) => setAmount(event.target.value)} />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">{i18n("Số chứng từ")}{kind === "topup" ? i18n(" (bắt buộc)") : ""}</Label>
            <Input value={reference} onChange={(event) => setReference(event.target.value)} placeholder={i18n("UNC, mã hóa đơn")} maxLength={120} />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">{i18n("Ghi chú")}</Label>
            <Input value={note} onChange={(event) => setNote(event.target.value)} maxLength={255} />
          </div>
          <Button className="w-full" disabled={!valid || add.isPending} onClick={() => add.mutate(undefined, { onSuccess: onClose })}>
            {i18n("Ghi vào ví")}
          </Button>
          <div className="grid grid-cols-2 gap-3 border-t pt-3">
            <div className="space-y-1">
              <Label className="text-xs">{i18n("Hạn mức nợ (đ)")}</Label>
              <Input type="number" min={0} value={credit} onChange={(event) => setCredit(event.target.value)} />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">{i18n("Báo khi khả dụng dưới (đ)")}</Label>
              <Input type="number" min={0} value={lowAlert} onChange={(event) => setLowAlert(event.target.value)} />
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" disabled={settings.isPending} onClick={() => settings.mutate(undefined)}>
            {i18n("Lưu hạn mức")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function TenantConfigDialog({ tenant, onClose }: { tenant: ZbsPlatformTenant; onClose: () => void }) {
  const { tx: i18n } = useLocale();
  const save = useZbsAction((payload: Partial<ZbsBillingConfig>) => zbsPlatformService.updateTenantConfig(tenant.tenant_id, payload), "Đã lưu cấu hình");
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{i18n("Giá riêng:")} {tenant.name}</DialogTitle>
          <DialogDescription>{i18n("Ô để trống thì dùng cấu hình mặc định.")}</DialogDescription>
        </DialogHeader>
        <ConfigForm config={tenant.config} saving={save.isPending} allowEmpty onSave={(payload) => save.mutate(payload, { onSuccess: onClose })} />
      </DialogContent>
    </Dialog>
  );
}

export function PlatformZalo() {
  const { tx: i18n } = useLocale();
  const { data, isLoading } = useZbsPlatform();
  const saveDefault = useZbsAction(zbsPlatformService.updateDefault, "Đã lưu cấu hình mặc định");
  const [wallet, setWallet] = useState<ZbsPlatformTenant | null>(null);
  const [config, setConfig] = useState<ZbsPlatformTenant | null>(null);
  if (isLoading || !data) return <Skeleton className="m-6 h-64" />;
  const totals = data.tenants.reduce(
    (sum, t) => ({ revenue: sum.revenue + t.month.revenue, cost: sum.cost + t.month.cost, messages: sum.messages + t.month.messages }),
    { revenue: 0, cost: 0, messages: 0 },
  );
  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-4 lg:px-6">
      <div>
        <h1 className="text-xl font-semibold">{i18n("ZBS và ZCC")}</h1>
        <p className="text-muted-foreground text-sm">{i18n("Công ty trả Zalo; doanh nghiệp mua lại qua ví trả trước. Bật dịch vụ cho từng doanh nghiệp ở trang chi tiết doanh nghiệp, mục Hệ thống được sử dụng.")}</p>
      </div>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        {[
          ["Doanh thu tháng này", formatVnd(totals.revenue)],
          ["Giá vốn ước tính", formatVnd(totals.cost)],
          ["Số tin tính phí", totals.messages.toLocaleString("vi-VN")],
        ].map(([label, value]) => (
          <div key={label} className="rounded-lg border px-3 py-2">
            <div className="text-muted-foreground text-[11px]">{i18n(label)}</div>
            <div className="text-lg font-semibold tabular-nums">{value}</div>
          </div>
        ))}
      </div>
      <section className="space-y-3 rounded-xl border p-4">
        <h2 className="text-sm font-semibold">{i18n("Cấu hình mặc định")}</h2>
        {data.default.sending_paused && (
          <p className="rounded-md bg-red-500/10 px-3 py-2 text-xs text-red-600 dark:text-red-400">
            {i18n("Đang dừng gửi toàn hệ thống")}{data.default.paused_reason ? `: ${data.default.paused_reason}` : ""}.
          </p>
        )}
        <ConfigForm config={data.default} saving={saveDefault.isPending} allowEmpty={false} onSave={(payload) => saveDefault.mutate(payload)} />
      </section>
      <section className="bg-card overflow-hidden rounded-xl border">
        <div className="text-muted-foreground hidden gap-3 border-b px-4 py-2 text-xs font-medium md:grid md:grid-cols-[minmax(0,1.4fr)_6rem_9rem_9rem_12rem]">
          <span>{i18n("Doanh nghiệp")}</span>
          <span>OA</span>
          <span>{i18n("Khả dụng")}</span>
          <span>{i18n("Tháng này")}</span>
          <span />
        </div>
        <ul className="divide-y">
          {data.tenants.map((tenant) => (
            <li key={tenant.tenant_id} className="grid grid-cols-1 gap-2 px-4 py-3 md:grid-cols-[minmax(0,1.4fr)_6rem_9rem_9rem_12rem] md:items-center">
              <span className="min-w-0">
                <span className="block truncate text-sm font-medium">{tenant.name}</span>
                <span className="flex flex-wrap gap-1">
                  <Badge variant="outline" className={cn("text-[10px]", tenant.module_enabled ? "text-emerald-700 dark:text-emerald-400" : "text-muted-foreground")}>
                    {tenant.module_enabled ? i18n("Đã bật") : i18n("Chưa bật")}
                  </Badge>
                  {tenant.config.sending_paused && <Badge variant="destructive" className="text-[10px]">{i18n("Dừng gửi")}</Badge>}
                </span>
              </span>
              <span className="text-sm">{tenant.oa_count}</span>
              <span className="text-sm tabular-nums">
                {formatVnd(tenant.wallet?.available)}
                {tenant.wallet?.held ? <span className="text-muted-foreground block text-[11px]">{i18n("giữ")} {formatVnd(tenant.wallet.held)}</span> : null}
              </span>
              <span className="text-sm tabular-nums">
                {formatVnd(tenant.month.revenue)}
                <span className="text-muted-foreground block text-[11px]">{tenant.month.messages} {i18n("tin, lãi")} {formatVnd(tenant.month.revenue - tenant.month.cost)}</span>
              </span>
              <span className="flex gap-2 md:justify-end">
                <Button size="sm" variant="outline" onClick={() => setWallet(tenant)}>
                  <Wallet className="size-4" /> {i18n("Ví")}
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setConfig(tenant)}>
                  {i18n("Giá riêng")}
                </Button>
              </span>
            </li>
          ))}
        </ul>
      </section>
      {wallet && <TopupDialog tenant={wallet} onClose={() => setWallet(null)} />}
      {config && <TenantConfigDialog tenant={config} onClose={() => setConfig(null)} />}
    </div>
  );
}
