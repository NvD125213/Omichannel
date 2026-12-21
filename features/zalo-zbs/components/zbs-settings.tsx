"use client";



import { asText } from "@/lib/i18n/translate";
import { useLocale } from "@/contexts/locale-context";
import { Eye, RefreshCw, Wallet } from "lucide-react";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { PERMISSIONS } from "@/constants/permission";
import { useAuth } from "@/contexts/auth-context";
import {
  useZbsAction,
  useZbsOas,
  useZbsTemplates,
  useZbsWallet,
  useZbsWalletEntries,
  useZccConfigs,
} from "@/hooks/zalo-zbs/use-zalo-zbs";
import { cn } from "@/lib/utils";
import { type ZbsOa, type ZbsTemplate, type ZccConfig, formatVnd, zbsService } from "@/services/zalo-zbs/service";
import { ZbsPreview } from "./zbs-preview";

const STATUS_LABEL: Record<string, string> = {
  ENABLE: "Đã duyệt",
  PENDING_REVIEW: "Chờ duyệt",
  REJECT: "Bị từ chối",
  DISABLE: "Bị tắt",
};
const QUALITY_LABEL: Record<string, string> = { HIGH: "Tốt", MEDIUM: "Trung bình", LOW: "Thấp", UNDEFINED: "Chưa có" };

function PreviewEditor({ template, canManage, oaName }: { template: ZbsTemplate; canManage: boolean; oaName: string }) {
  const { tx: i18n } = useLocale();
  const [text, setText] = useState(template.preview_text ?? "");
  const save = useZbsAction(
    (payload: Parameters<typeof zbsService.updateTemplate>[1]) => zbsService.updateTemplate(template.id, payload),
    "Đã lưu mẫu",
  );
  const fromZalo = template.layout.some((b) => b.kind !== "image" && b.kind !== "buttons") && !template.preview_text;
  return (
    <div className="bg-muted/20 grid gap-3 border-t px-3 py-3 md:grid-cols-2">
      <ZbsPreview template={template} oaName={oaName} />
      <div className="space-y-2">
        {canManage && (
          <div className="space-y-1">
            <div className="text-xs font-medium">{i18n("Loại mẫu")}</div>
            <Select value={template.category} onValueChange={(value) => save.mutate({ category: value as ZbsTemplate["category"] })}>
              <SelectTrigger className="h-8 w-full text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="normal">{i18n("Thường (giao dịch, chăm sóc, hậu mãi)")}</SelectItem>
                <SelectItem value="authentication">{i18n("Xác thực (OTP)")}</SelectItem>
              </SelectContent>
            </Select>
            <p className="text-muted-foreground text-[11px]">
              {i18n("Tin xác thực: tính phí khi tới máy trong 15 giây, lỗi không báo ai và không tự dừng chiến dịch.")}
            </p>
          </div>
        )}
        {fromZalo ? (
          <p className="text-muted-foreground text-xs">{i18n("Bản xem trước dựng từ bố cục mẫu Zalo trả về.")}</p>
        ) : canManage ? (
          <>
          {template.preview_url && (
            <p className="text-muted-foreground text-xs">
              {i18n("Tab “Mẫu trên Zalo” hiện đúng mẫu đã duyệt. Nhập nội dung dưới đây (không bắt buộc) nếu muốn tab “Nội dung đã điền” hiện câu chữ kèm giá trị thật.")}
            </p>
          )}
          <div className="space-y-1">
            <div className="text-xs font-medium">{i18n("Nội dung hiển thị")}</div>
            <Textarea
              value={text}
              onChange={(event) => setText(event.target.value)}
              rows={5}
              placeholder={i18n("Chép nội dung mẫu đã duyệt trên Zalo, chỗ trống viết <tên tham số>, ví dụ:\nChào <{v0}>, ...", { v0: asText(template.params[0]?.name ?? "customer_name") })}
              className="text-xs"
            />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-muted-foreground text-[11px]">
                {i18n("Tham số:")} {template.params.map((p) => `<${p.name}>`).join(" ") || i18n("không có")}
              </span>
              <Button
                size="sm"
                className="h-7"
                disabled={save.isPending || text === (template.preview_text ?? "")}
                onClick={() => save.mutate({ preview_text: text.trim() || null })}
              >
                {i18n("Lưu nội dung")}
              </Button>
            </div>
          </div>
          </>
        ) : (
          <p className="text-muted-foreground text-xs">{i18n("Zalo chưa trả bố cục của mẫu này.")}</p>
        )}
      </div>
    </div>
  );
}

function TemplateRow({ template, canManage, oaName }: { template: ZbsTemplate; canManage: boolean; oaName: string }) {
  const { tx: i18n } = useLocale();
  const [name, setName] = useState(template.display_name ?? "");
  const [open, setOpen] = useState(false);
  const update = useZbsAction(
    (payload: Parameters<typeof zbsService.updateTemplate>[1]) => zbsService.updateTemplate(template.id, payload),
    "Đã lưu mẫu",
  );
  return (
    <li>
    <div className="grid grid-cols-1 gap-2 px-3 py-3 md:grid-cols-[minmax(0,1.6fr)_9rem_8rem_8rem] md:items-center">
      <div className="min-w-0 space-y-1">
        <div className="flex flex-wrap items-center gap-1.5 text-sm font-medium">
          <span className="truncate">{template.name}</span>
          {template.is_promotion && <Badge variant="outline" className="text-[10px]">{i18n("Hậu mãi")}</Badge>}
          {template.is_authentication && <Badge variant="outline" className="text-[10px]">{i18n("Xác thực")}</Badge>}
          <span className="text-muted-foreground text-xs font-normal">#{template.template_id}</span>
        </div>
        {canManage ? (
          <Input
            value={name}
            onChange={(event) => setName(event.target.value)}
            onBlur={() => name !== (template.display_name ?? "") && update.mutate({ display_name: name.trim() || null })}
            placeholder={i18n("Tên dễ đọc cho nhân viên (không bắt buộc)")}
            className="h-8 text-xs"
          />
        ) : (
          template.display_name && <p className="text-muted-foreground text-xs">{template.display_name}</p>
        )}
        <p className="text-muted-foreground text-xs">
          {template.params.map((p) => p.name).join(", ") || i18n("Không có tham số")} ·{" "}
          {formatVnd(template.prices?.phone.price)} {i18n("qua SĐT")}
          {template.uid_capable && `, ${formatVnd(template.prices?.uid.price)} qua chat`}
        </p>
        <button type="button" className="text-primary inline-flex items-center gap-1 text-xs hover:underline" onClick={() => setOpen(!open)}>
          <Eye className="size-3.5" /> {open ? i18n("Ẩn xem trước") : i18n("Xem trước tin khách nhận")}
        </button>
      </div>
      <div className="text-xs">
        <span className={cn(template.status === "ENABLE" ? "text-emerald-700 dark:text-emerald-400" : "text-amber-700 dark:text-amber-400")}>
          {i18n(STATUS_LABEL[template.status]) ?? template.status}
        </span>
        <span className="text-muted-foreground block">
          {i18n("Chất lượng:")} {i18n(QUALITY_LABEL[template.quality && template.quality !== "null" ? template.quality : "UNDEFINED"]) ?? template.quality}
        </span>
      </div>
      <label className="flex items-center gap-2 text-xs">
        <Switch
          checked={template.staff_enabled}
          disabled={!canManage || update.isPending}
          onCheckedChange={(checked) => update.mutate({ staff_enabled: checked })}
        />
        {i18n("Nhân viên dùng")}
      </label>
      <label
        className="flex items-center gap-2 text-xs"
        title={
          template.uid_supported === false
            ? i18n("Zalo báo mẫu này chỉ gửi qua SĐT")
            : i18n("Mẫu duyệt từ 10/12/2025 thường gửi được qua chat Zalo (UID)")
        }
      >
        <Switch
          checked={template.uid_capable}
          disabled={!canManage || update.isPending || template.is_authentication || template.uid_supported === false}
          onCheckedChange={(checked) => update.mutate({ uid_capable: checked })}
        />
        {i18n("Gửi qua chat")}
      </label>
    </div>
    {open && <PreviewEditor template={template} canManage={canManage} oaName={oaName} />}
    </li>
  );
}

function OaSection({ oa, canManage, canRun }: { oa: ZbsOa; canManage: boolean; canRun: boolean }) {
  const { tx: i18n } = useLocale();
  const { data: templates = [], isLoading } = useZbsTemplates({ conf_id: oa.conf_id, all: canManage });
  const sync = useZbsAction(() => zbsService.syncTemplates(oa.conf_id), "Đã đồng bộ mẫu từ Zalo");
  const pause = useZbsAction((paused: boolean) => zbsService.pauseOa(oa.conf_id, paused), "Đã lưu");
  return (
    <section className="space-y-3 rounded-xl border">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3">
        <div>
          <h3 className="text-sm font-semibold">{oa.name}</h3>
          <p className="text-muted-foreground text-xs">
            {oa.oa_id ? `OA ID ${oa.oa_id} · ` : i18n("Chưa cấp quyền · ")}
            {oa.daily_quota != null ? i18n("Hạn mức ngày {v0}, còn {v1}", { v0: asText(oa.daily_quota.toLocaleString("vi-VN")), v1: asText((oa.remaining_quota ?? 0).toLocaleString("vi-VN")) }) : i18n("Hạn mức ngày cập nhật sau lần gửi đầu")}
            {oa.quality && i18n(" · Chất lượng {v0}", { v0: asText(i18n(QUALITY_LABEL[oa.quality]) ?? oa.quality) })}
          </p>
          {oa.paused && <p className="text-xs text-red-600 dark:text-red-400">{i18n("Đang tạm dừng gửi:")} {oa.paused_reason}</p>}
        </div>
        <div className="flex gap-2">
          {canRun && (
            <Button size="sm" variant="outline" onClick={() => pause.mutate(!oa.paused)} disabled={pause.isPending}>
              {oa.paused ? i18n("Mở lại gửi") : i18n("Tạm dừng gửi")}
            </Button>
          )}
          {canManage && (
            <Button size="sm" onClick={() => sync.mutate(undefined)} disabled={sync.isPending}>
              <RefreshCw className={cn("size-4", sync.isPending && "animate-spin")} /> {i18n("Đồng bộ mẫu")}
            </Button>
          )}
        </div>
      </header>
      {isLoading ? (
        <Skeleton className="m-4 h-16" />
      ) : templates.length === 0 ? (
        <p className="text-muted-foreground px-4 pb-4 text-sm">{i18n("Chưa có mẫu. Tạo và gửi duyệt mẫu ở trang Zalo Business, rồi bấm Đồng bộ mẫu.")}</p>
      ) : (
        <ul className="divide-y">
          {templates.map((template) => (
            <TemplateRow key={template.id} template={template} canManage={canManage} oaName={oa.name} />
          ))}
        </ul>
      )}
    </section>
  );
}

function WalletSection() {
  const { tx: i18n } = useLocale();
  const { data: wallet, isLoading } = useZbsWallet(true);
  const [page, setPage] = useState(1);
  const { data: entries } = useZbsWalletEntries(page);
  if (isLoading || !wallet) return <Skeleton className="h-24 w-full" />;
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {[
          ["Khả dụng", formatVnd(wallet.available)],
          ["Số dư", formatVnd(wallet.balance)],
          ["Đang giữ chỗ", formatVnd(wallet.held)],
          ["Đã dùng tháng này", formatVnd(wallet.spent_this_month)],
        ].map(([label, value]) => (
          <div key={label} className="rounded-lg border px-3 py-2">
            <div className="text-muted-foreground text-[11px]">{i18n(label)}</div>
            <div className="text-base font-semibold tabular-nums">{value}</div>
          </div>
        ))}
      </div>
      {wallet.paused && (
        <p className="rounded-md bg-amber-500/10 px-3 py-2 text-xs text-amber-700 dark:text-amber-400">
          {i18n("Gửi tin Zalo đang tạm dừng")}{wallet.paused_reason ? `: ${wallet.paused_reason}` : ""}.
        </p>
      )}
      <p className="text-muted-foreground text-xs">{i18n("Nạp tiền vào ví: liên hệ nhà cung cấp dịch vụ. Tiền được giữ chỗ khi gửi và chỉ trừ khi Zalo tính phí.")}</p>
      <ul className="divide-y rounded-lg border text-sm">
        {(entries?.items ?? []).map((entry) => (
          <li key={entry.id} className="flex items-center justify-between gap-3 px-3 py-2">
            <span className="min-w-0">
              <span className="block">{entry.kind_label}{entry.reference ? ` · ${entry.reference}` : ""}</span>
              <span className="text-muted-foreground block text-xs">
                {new Date(entry.created_at).toLocaleString("vi-VN")}
                {entry.note ? ` · ${entry.note}` : ""}
              </span>
            </span>
            <span className={cn("shrink-0 tabular-nums", entry.amount < 0 ? "text-red-600 dark:text-red-400" : "text-emerald-700 dark:text-emerald-400")}>
              {entry.amount > 0 ? "+" : ""}
              {formatVnd(entry.amount)}
            </span>
          </li>
        ))}
        {(entries?.items ?? []).length === 0 && <li className="text-muted-foreground px-3 py-3 text-xs">{i18n("Chưa có giao dịch.")}</li>}
      </ul>
      {(entries?.pagination.total_pages ?? 1) > 1 && (
        <div className="flex justify-end gap-2">
          <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage(page - 1)}>{i18n("Trước")}</Button>
          <Button size="sm" variant="outline" disabled={page >= (entries?.pagination.total_pages ?? 1)} onClick={() => setPage(page + 1)}>Sau</Button>
        </div>
      )}
    </div>
  );
}

function ZccRow({ config, canManage }: { config: ZccConfig; canManage: boolean }) {
  const { tx: i18n } = useLocale();
  const [prefix, setPrefix] = useState(config.prefix ?? "");
  const [reason, setReason] = useState(config.reason_code == null ? "" : String(config.reason_code));
  const save = useZbsAction(
    (payload: Parameters<typeof zbsService.updateZccConfig>[1]) => zbsService.updateZccConfig(config.conf_id, payload),
    "Đã lưu cấu hình ZCC",
  );
  const sample = `${prefix}${config.number_format === "intl" ? "84912345678" : "0912345678"}`;
  return (
    <div className="space-y-3 px-4 py-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-sm font-medium">{config.name}</div>
          <p className="text-muted-foreground text-xs">{config.oa_id ? `OA ID ${config.oa_id}` : i18n("Chưa cấp quyền")}</p>
        </div>
        <label className="flex items-center gap-2 text-xs">
          <Switch
            checked={config.enabled}
            disabled={!canManage || save.isPending}
            onCheckedChange={(checked) => save.mutate({ enabled: checked })}
          />
          {i18n("Gọi ra qua kênh Zalo OA")}
        </label>
      </div>
      <div className="grid gap-3 sm:grid-cols-4">
        <div className="space-y-1">
          <div className="text-xs font-medium">{i18n("Prefix gọi ra")}</div>
          <Input
            value={prefix}
            onChange={(event) => setPrefix(event.target.value.replace(/[^0-9*#+]/g, ""))}
            onBlur={() => prefix !== (config.prefix ?? "") && save.mutate({ prefix })}
            disabled={!canManage}
            placeholder={i18n("Ví dụ 9")}
            className="h-9 font-mono"
            maxLength={20}
          />
        </div>
        <div className="space-y-1">
          <div className="text-xs font-medium">{i18n("Số sau prefix")}</div>
          <Select value={config.number_format} disabled={!canManage} onValueChange={(value) => save.mutate({ number_format: value as ZccConfig["number_format"] })}>
            <SelectTrigger className="h-9 w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="local">0912345678</SelectItem>
              <SelectItem value="intl">84912345678</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1">
          <div className="text-xs font-medium">{i18n("Loại cuộc gọi")}</div>
          <Select value={config.call_type} disabled={!canManage} onValueChange={(value) => save.mutate({ call_type: value as ZccConfig["call_type"] })}>
            <SelectTrigger className="h-9 w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="audio">{i18n("Thoại")}</SelectItem>
              <SelectItem value="video">Video</SelectItem>
              <SelectItem value="audio_and_video">{i18n("Thoại và video")}</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1">
          <div className="text-xs font-medium">{i18n("Mã lý do gọi (Zalo, 101–107)")}</div>
          <Input
            value={reason}
            inputMode="numeric"
            onChange={(event) => setReason(event.target.value.replace(/\D/g, ""))}
            onBlur={() => reason !== (config.reason_code == null ? "" : String(config.reason_code)) && save.mutate({ reason_code: reason ? Number(reason) : null })}
            disabled={!canManage}
            placeholder={i18n("Mặc định 101")}
            className="h-9"
          />
        </div>
      </div>
      <p className="text-muted-foreground text-xs">
        {i18n("Gọi qua Zalo thì softphone quay")} <span className="text-foreground font-mono">{prefix ? sample : i18n("prefix + số")}</span>{i18n(". Tổng đài thấy prefix này sẽ chuyển cuộc gọi sang trunk ZCC của OA; khai báo route theo prefix ở tổng đài.")}
      </p>
    </div>
  );
}

function ZccSection({ canManage }: { canManage: boolean }) {
  const { tx: i18n } = useLocale();
  const { data, isLoading } = useZccConfigs();
  if (isLoading) return <Skeleton className="h-24 w-full" />;
  const oas = data?.oas ?? [];
  if (oas.length === 0) return <p className="text-muted-foreground text-sm">{i18n("Chưa có OA nào đã cấp quyền.")}</p>;
  return (
    <div className="space-y-2">
      <div className="divide-y rounded-xl border">
        {oas.map((config) => (
          <ZccRow key={config.conf_id} config={config} canManage={canManage} />
        ))}
      </div>
      <p className="text-muted-foreground text-xs">{i18n("Mỗi yêu cầu cấp quyền gọi")} {formatVnd(data?.request_price.price)}{i18n(", trừ vào ví khi Zalo nhận yêu cầu.")}</p>
    </div>
  );
}

export function ZbsSettings() {
  const { tx: i18n } = useLocale();
  const { hasPermission, modules } = useAuth();
  const canManage = hasPermission(PERMISSIONS.MANAGE_ZALO_TEMPLATES);
  const canRun = hasPermission(PERMISSIONS.RUN_ZALO_CAMPAIGNS);
  const canWallet = hasPermission(PERMISSIONS.VIEW_ZALO_WALLET);
  const canCallConfig = hasPermission(PERMISSIONS.MANAGE_ZALO_CALL);
  const { data: oas = [], isLoading } = useZbsOas(modules?.zalo_zbs === true);
  if (modules?.zalo_zbs !== true)
    return <p className="text-muted-foreground text-sm">{i18n("Doanh nghiệp chưa được bật dịch vụ tin ZBS. Liên hệ nhà cung cấp dịch vụ.")}</p>;
  return (
    <div className="space-y-8">
      {canWallet && (
        <section className="space-y-3">
          <div>
            <h4 className="flex items-center gap-2 text-sm font-semibold"><Wallet className="size-4" /> {i18n("Ví tin Zalo")}</h4>
            <p className="text-muted-foreground text-sm">{i18n("Số dư trả trước dùng cho tin ZBS, cả tin lẻ lẫn chiến dịch.")}</p>
          </div>
          <WalletSection />
        </section>
      )}
      <section className="space-y-3">
        <div>
          <h4 className="text-sm font-semibold">{i18n("OA và mẫu tin")}</h4>
          <p className="text-muted-foreground text-sm">
            {i18n("Mẫu được tạo và duyệt trên Zalo. Đồng bộ về đây, đặt tên dễ đọc và bật cho nhân viên dùng ở chat, ticket, hồ sơ khách và chiến dịch.")}
          </p>
        </div>
        {isLoading ? (
          <Skeleton className="h-24 w-full" />
        ) : oas.length === 0 ? (
          <p className="text-muted-foreground text-sm">{i18n("Chưa kết nối Zalo OA. Vào Thiết lập, mục Kênh, để kết nối OA trước.")}</p>
        ) : (
          oas.map((oa) => <OaSection key={oa.conf_id} oa={oa} canManage={canManage} canRun={canRun} />)
        )}
      </section>
      {canCallConfig && (
        <section className="space-y-3">
          <div>
            <h4 className="text-sm font-semibold">{i18n("Gọi ra qua Zalo OA (ZCC)")}</h4>
            <p className="text-muted-foreground text-sm">
              {i18n("Bật cho OA đã đấu trunk ZCC với tổng đài. Chuyển kênh chỉ cần thêm prefix ở đầu số; nhân viên bấm Gọi qua Zalo thì softphone quay prefix + số.")}
            </p>
          </div>
          <ZccSection canManage={canCallConfig} />
        </section>
      )}
    </div>
  );
}
