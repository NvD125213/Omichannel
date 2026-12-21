"use client";



import { asText } from "@/lib/i18n/translate";
import { useLocale } from "@/contexts/locale-context";
import {
  Download,
  FileSpreadsheet,
  Loader2,
  MessageCircle,
  Pause,
  Phone,
  Play,
  Plus,
  Send,
  Upload,
  Wallet,
  X,
} from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import {
  NumberParam,
  StringParam,
  useQueryParams,
  withDefault,
} from "use-query-params";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PERMISSIONS } from "@/constants/permission";
import { useAuth } from "@/contexts/auth-context";
import {
  useZbsAction,
  useZbsCampaign,
  useZbsCampaigns,
  useZbsOas,
  useZbsTemplates,
  useZbsWallet,
  zbsErrorText,
} from "@/hooks/zalo-zbs/use-zalo-zbs";
import { cn } from "@/lib/utils";
import {
  type ZbsCampaign,
  type ZbsCampaignStatus,
  ZbsError,
  formatVnd,
  saveBlob,
  zbsService,
} from "@/services/zalo-zbs/service";
import { ManualSend } from "./manual-send";
import { MessageHistory } from "./message-history";
import { ZccPanel } from "./zcc-panel";
import { ZbsPreview } from "./zbs-preview";

const STATUS: Record<ZbsCampaignStatus, { label: string; tone: "ok" | "wait" | "bad" | "muted" | "run" }> = {
  draft: { label: "Nháp", tone: "muted" },
  validating: { label: "Đang kiểm file", tone: "wait" },
  ready: { label: "Sẵn sàng", tone: "ok" },
  scheduled: { label: "Đã hẹn giờ", tone: "wait" },
  running: { label: "Đang gửi", tone: "run" },
  paused: { label: "Tạm dừng", tone: "wait" },
  done: { label: "Hoàn tất", tone: "ok" },
  cancelled: { label: "Đã hủy", tone: "muted" },
  failed: { label: "Lỗi file", tone: "bad" },
};

function StatusBadge({ status }: { status: ZbsCampaignStatus }) {
  const { tx: i18n } = useLocale();
  const meta = STATUS[status];
  return (
    <Badge
      variant="outline"
      className={cn(
        "text-[11px] font-medium",
        meta.tone === "ok" && "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
        meta.tone === "wait" && "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400",
        meta.tone === "run" && "border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-400",
        meta.tone === "bad" && "border-red-500/30 bg-red-500/10 text-red-600 dark:text-red-400",
        meta.tone === "muted" && "text-muted-foreground",
      )}
    >
      {i18n(meta.label)}
    </Badge>
  );
}

function progress(campaign: ZbsCampaign) {
  const s = campaign.counts.by_status;
  const sent = (s.sent ?? 0) + (s.delivered ?? 0);
  const failed = (s.failed ?? 0) + (s.skipped ?? 0) + (s.expired ?? 0);
  const waiting = (s.queued ?? 0) + (s.sending ?? 0);
  const total = sent + failed + waiting + (s.cancelled ?? 0);
  return { sent, failed, waiting, total, delivered: s.delivered ?? 0, cancelled: s.cancelled ?? 0 };
}

function Stat({ label, value, hint, className }: { label: string; value: string | number; hint?: string; className?: string }) {
  const { tx: i18n } = useLocale();
  return (
    <div className={cn("rounded-lg border px-3 py-2", className)}>
      <div className="text-muted-foreground text-[11px]">{i18n(label)}</div>
      <div className="text-base font-semibold tabular-nums">{value}</div>
      {i18n(hint) && <div className="text-muted-foreground text-[11px]">{i18n(hint)}</div>}
    </div>
  );
}

async function download(fn: () => Promise<Blob>, name: string) {
  try {
    saveBlob(await fn(), name);
  } catch (error) {
    toast.error(zbsErrorText(error, "Chưa tải được file"));
  }
}

function CreateDialog({ onClose, onCreated }: { onClose: () => void; onCreated: (id: string) => void }) {
  const { tx: i18n } = useLocale();
  const { data: oas = [] } = useZbsOas();
  const [confId, setConfId] = useState("");
  const activeConf = confId || oas[0]?.conf_id || "";
  // Chỉ mẫu đăng ký cho đúng OA đã chọn
  const { data: templates = [], isLoading } = useZbsTemplates({ conf_id: activeConf || undefined }, Boolean(activeConf));
  const [name, setName] = useState("");
  const [templateRef, setTemplateRef] = useState("");
  const [preferUid, setPreferUid] = useState(true);
  const [windowStart, setWindowStart] = useState("08:00");
  const [windowEnd, setWindowEnd] = useState("20:00");
  const create = useZbsAction(zbsService.createCampaign, "Đã tạo chiến dịch");
  const template = templates.find((item) => item.id === templateRef);
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{i18n("Tạo chiến dịch Zalo")}</DialogTitle>
          <DialogDescription>{i18n("Chọn mẫu tin, sau đó tải danh sách người nhận theo file mẫu của mẫu đó.")}</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1">
            <Label className="text-xs">{i18n("Tên chiến dịch")}</Label>
            <Input value={name} onChange={(event) => setName(event.target.value)} placeholder={i18n("Ví dụ: Nhắc lịch hẹn tuần 47")} maxLength={150} />
          </div>
          {oas.length > 1 && (
            <div className="space-y-1">
              <Label className="text-xs">{i18n("OA gửi")}</Label>
              <Select
                value={activeConf}
                onValueChange={(value) => {
                  setConfId(value);
                  setTemplateRef("");
                }}
              >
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
            <Label className="text-xs">{i18n("Mẫu tin")}</Label>
            {isLoading ? (
              <Skeleton className="h-9 w-full" />
            ) : templates.length === 0 ? (
              <p className="text-muted-foreground text-xs">{i18n("Chưa có mẫu nào được bật. Vào Thiết lập, mục ZBS và ZCC để đồng bộ và bật mẫu.")}</p>
            ) : (
              <Select value={templateRef} onValueChange={setTemplateRef}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder={i18n("Chọn mẫu")} />
                </SelectTrigger>
                <SelectContent>
                  {templates.map((item) => (
                    <SelectItem key={item.id} value={item.id}>
                      {i18n(item.label)}
                      {item.is_promotion ? i18n(" · Hậu mãi") : ""}
                      {item.is_authentication ? i18n(" · Xác thực") : ""} · {formatVnd(item.prices?.phone.price)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>
          {template && <ZbsPreview template={template} oaName={oas.find((oa) => oa.conf_id === activeConf)?.name} />}
          <div className="flex items-start justify-between gap-3 rounded-lg border px-3 py-2.5">
            <div>
              <div className="text-sm font-medium">{i18n("Gửi qua chat Zalo khi khách đã nhắn với OA")}</div>
              <p className="text-muted-foreground text-xs">
                {template && !template.uid_capable
                  ? i18n("Mẫu này chỉ gửi được qua SĐT.")
                  : i18n("Rẻ hơn ({v0} thay vì {v1}). Không gửi được thì tự gửi lại qua SĐT.", { v0: asText(formatVnd(template?.prices?.uid.price)), v1: asText(formatVnd(template?.prices?.phone.price)) })}
              </p>
            </div>
            <Switch checked={preferUid} onCheckedChange={setPreferUid} disabled={template ? !template.uid_capable : false} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label className="text-xs">{i18n("Gửi từ")}</Label>
              <Input type="time" value={windowStart} onChange={(event) => setWindowStart(event.target.value)} />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">{i18n("Đến")}</Label>
              <Input type="time" value={windowEnd} onChange={(event) => setWindowEnd(event.target.value)} />
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>
            {i18n("Đóng")}
          </Button>
          <Button
            disabled={!name.trim() || !templateRef || create.isPending}
            onClick={() =>
              create.mutate(
                { name: name.trim(), template_ref: templateRef, prefer_uid: preferUid, fallback_phone: true, window_start: windowStart, window_end: windowEnd },
                { onSuccess: (campaign) => onCreated(campaign.id) },
              )
            }
          >
            {i18n("Tạo")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function RecipientsStep({ campaign, canManage }: { campaign: ZbsCampaign; canManage: boolean }) {
  const { tx: i18n } = useLocale();
  const fileRef = useRef<HTMLInputElement>(null);
  const upload = useZbsAction((file: File) => zbsService.uploadFile(campaign.id, file), "Đã tải file, hệ thống đang kiểm");
  const editable = ["draft", "ready", "failed"].includes(campaign.status);
  return (
    <section className="space-y-3 rounded-xl border p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold">{i18n("1. Danh sách người nhận")}</h3>
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() => download(() => zbsService.sampleFile(campaign.template_ref), `mau-${campaign.template_label ?? "zalo"}.xlsx`)}
          >
            <FileSpreadsheet className="size-4" /> {i18n("Tải file mẫu")}
          </Button>
          {canManage && editable && (
            <>
              <input
                ref={fileRef}
                type="file"
                accept=".xlsx,.csv"
                className="hidden"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) upload.mutate(file);
                  event.target.value = "";
                }}
              />
              <Button size="sm" onClick={() => fileRef.current?.click()} disabled={upload.isPending}>
                <Upload className="size-4" /> {campaign.rows_total ? i18n("Tải lại file") : i18n("Tải file lên")}
              </Button>
            </>
          )}
        </div>
      </div>
      <p className="text-muted-foreground text-xs">
        {i18n("File mẫu có đúng các cột tham số của mẫu tin. Giữ nguyên dòng tiêu đề, mỗi khách một dòng, tối đa 100.000 dòng. Cột mã khách là tùy chọn; không có thì hệ thống nối khách theo SĐT.")}
      </p>
      {campaign.status === "validating" ? (
        <p className="text-muted-foreground flex items-center gap-2 text-sm">
          <Loader2 className="size-4 animate-spin" /> {i18n("Đang kiểm")} {campaign.file_name}...
        </p>
      ) : campaign.status === "failed" ? (
        <p className="text-sm text-red-600 dark:text-red-400">{campaign.status_reason}</p>
      ) : campaign.rows_total > 0 ? (
        <div className="space-y-3">
          <div className="grid grid-cols-3 gap-2">
            <Stat label={i18n("Tổng số dòng")} value={campaign.rows_total} hint={campaign.file_name ?? (campaign.source === "selection" ? i18n("Khách đã chọn") : undefined)} />
            <Stat label={i18n("Hợp lệ")} value={campaign.rows_valid} className="border-emerald-500/30" />
            <Stat label={i18n("Lỗi")} value={campaign.rows_invalid} className={campaign.rows_invalid ? "border-red-500/30" : undefined} />
          </div>
          {campaign.rows_invalid > 0 && (
            <div className="space-y-2">
              <ul className="max-h-48 divide-y overflow-y-auto rounded-md border text-xs">
                {(campaign.sample_errors ?? []).map((item) => (
                  <li key={item.row} className="flex gap-3 px-3 py-1.5">
                    <span className="text-muted-foreground w-14 shrink-0">{i18n("Dòng")} {item.row}</span>
                    <span>{item.error}</span>
                  </li>
                ))}
              </ul>
              <Button size="sm" variant="outline" onClick={() => download(() => zbsService.errorsFile(campaign.id), `loi-${campaign.name}.xlsx`)}>
                <Download className="size-4" /> {i18n("Tải file các dòng lỗi")}
              </Button>
            </div>
          )}
        </div>
      ) : (
        <p className="text-muted-foreground text-sm">{i18n("Chưa có người nhận.")}</p>
      )}
    </section>
  );
}

function SendStep({ campaign, canManage, canRun }: { campaign: ZbsCampaign; canManage: boolean; canRun: boolean }) {
  const { tx: i18n } = useLocale();
  const { data: wallet } = useZbsWallet(true);
  const [testPhone, setTestPhone] = useState("");
  const [consent, setConsent] = useState(false);
  const [scheduledAt, setScheduledAt] = useState("");
  const update = useZbsAction((payload: Parameters<typeof zbsService.updateCampaign>[1]) => zbsService.updateCampaign(campaign.id, payload), "Đã lưu và tính lại");
  const test = useZbsAction((phone: string) => zbsService.testSend(campaign.id, phone), "Đã gửi thử, kiểm Zalo của số nhận thử");
  const start = useZbsAction(
    () => zbsService.start(campaign.id, { consent, scheduled_at: scheduledAt ? new Date(scheduledAt).toISOString() : null }),
    scheduledAt ? "Đã hẹn giờ chiến dịch" : "Chiến dịch bắt đầu gửi",
  );
  const ready = campaign.status === "ready";
  const editable = ["draft", "ready"].includes(campaign.status) && canManage;
  const uidAllowed = campaign.template?.uid_capable ?? false;
  const shortage = wallet ? campaign.estimated_amount > wallet.available : false;
  return (
    <section className="space-y-3 rounded-xl border p-4">
      <h3 className="text-sm font-semibold">{i18n("2. Chi phí và gửi")}</h3>
      <div className="flex items-start justify-between gap-3 rounded-lg border px-3 py-2.5">
        <div>
          <div className="text-sm font-medium">{i18n("Gửi qua chat Zalo khi khách đã nhắn với OA")}</div>
          <p className="text-muted-foreground text-xs">
            {uidAllowed ? i18n("Rẻ hơn gửi qua SĐT. Zalo không nhận qua chat thì tự gửi lại qua SĐT, chỉ tính tiền một lần.") : i18n("Mẫu này chỉ gửi được qua SĐT.")}
          </p>
        </div>
        <Switch
          checked={campaign.prefer_uid && uidAllowed}
          disabled={!editable || !uidAllowed || update.isPending}
          onCheckedChange={(checked) => update.mutate({ prefer_uid: checked })}
        />
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat label="Qua chat Zalo" value={campaign.counts.planned.uid} hint={i18n("khách")} />
        <Stat label={i18n("Qua SĐT")} value={campaign.counts.planned.phone} hint={i18n("khách")} />
        <Stat label={i18n("Chi phí ước tính")} value={formatVnd(campaign.estimated_amount)} hint={i18n("tối đa, giữ chỗ khi chạy")} />
        <Stat label={i18n("Tiết kiệm nhờ chat")} value={formatVnd(campaign.saved_amount)} className="border-emerald-500/30" />
      </div>
      <p className={cn("flex items-center gap-1.5 text-xs", shortage ? "text-red-600 dark:text-red-400" : "text-muted-foreground")}>
        <Wallet className="size-3.5" /> {i18n("Ví còn")} {formatVnd(wallet?.available)}
        {shortage && i18n(". Không đủ cho chiến dịch này, liên hệ quản trị viên để nạp thêm.")}
      </p>
      <p className="text-muted-foreground text-xs">
        {i18n("Gửi trong khung")} {campaign.window_start} {i18n("đến")} {campaign.window_end} {i18n("mỗi ngày.")}
        {campaign.pilot && i18n(" Chiến dịch trên 1.000 người gửi trước 100 người, chờ 15 phút; lỗi nhiều thì tự tạm dừng.")}
        {campaign.is_promotion && i18n(" Tin hậu mãi: mỗi khách tối đa 1 tin mỗi ngày từ OA, người đã nhận hôm nay sẽ được bỏ qua.")}
      </p>

      {ready && canManage && (
        <div className="flex flex-wrap items-end gap-2 border-t pt-3">
          <div className="space-y-1">
            <Label className="text-xs">{i18n("Gửi thử tới SĐT (quản trị viên OA)")}</Label>
            <Input value={testPhone} onChange={(event) => setTestPhone(event.target.value)} placeholder="09..." className="h-9 w-44" />
          </div>
          <Button size="sm" variant="outline" disabled={!testPhone.trim() || test.isPending} onClick={() => test.mutate(testPhone.trim())}>
            <Send className="size-4" /> {i18n("Gửi thử")}
          </Button>
        </div>
      )}

      {ready && canRun && (
        <div className="space-y-3 border-t pt-3">
          {campaign.source === "file" && (
            <label className="flex items-start gap-2 text-sm">
              <input type="checkbox" className="accent-primary mt-1 size-4" checked={consent} onChange={(event) => setConsent(event.target.checked)} />
              <span>
                {i18n("Tôi xác nhận người nhận trong file là khách đã từng giao dịch với doanh nghiệp. Zalo có thể yêu cầu chứng minh và khóa OA nếu gửi cho người không phải khách hàng.")}
              </span>
            </label>
          )}
          <div className="flex flex-wrap items-end gap-2">
            <div className="space-y-1">
              <Label className="text-xs">{i18n("Hẹn giờ (bỏ trống là gửi ngay)")}</Label>
              <Input type="datetime-local" value={scheduledAt} onChange={(event) => setScheduledAt(event.target.value)} className="h-9 w-56" />
            </div>
            <Button
              disabled={(campaign.source === "file" && !consent) || shortage || start.isPending}
              onClick={() => start.mutate(undefined)}
            >
              <Play className="size-4" /> {scheduledAt ? i18n("Hẹn giờ") : i18n("Bắt đầu gửi")} · {formatVnd(campaign.estimated_amount)}
            </Button>
          </div>
        </div>
      )}
      {ready && !canRun && (
        <p className="text-muted-foreground border-t pt-3 text-xs">{i18n("Bạn chưa có quyền chạy chiến dịch. Người có quyền chạy sẽ bấm Bắt đầu gửi.")}</p>
      )}
    </section>
  );
}

function ProgressStep({ campaign, canRun }: { campaign: ZbsCampaign; canRun: boolean }) {
  const { tx: i18n } = useLocale();
  const p = progress(campaign);
  const pause = useZbsAction(() => zbsService.pause(campaign.id), "Đã tạm dừng");
  const resume = useZbsAction(() => zbsService.resume(campaign.id), "Chiến dịch chạy tiếp");
  const cancel = useZbsAction(() => zbsService.cancel(campaign.id), "Đã hủy, tiền giữ chỗ của tin chưa gửi đã được nhả");
  const [confirmCancel, setConfirmCancel] = useState(false);
  const percent = p.total ? Math.round(((p.sent + p.failed + p.cancelled) / p.total) * 100) : 0;
  return (
    <section className="space-y-3 rounded-xl border p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold">{i18n("Tiến độ")}</h3>
        <div className="flex flex-wrap gap-2">
          {canRun && ["running", "scheduled"].includes(campaign.status) && (
            <Button size="sm" variant="outline" onClick={() => pause.mutate(undefined)} disabled={pause.isPending}>
              <Pause className="size-4" /> {i18n("Tạm dừng")}
            </Button>
          )}
          {canRun && campaign.status === "paused" && (
            <Button size="sm" onClick={() => resume.mutate(undefined)} disabled={resume.isPending}>
              <Play className="size-4" /> {i18n("Chạy tiếp")}
            </Button>
          )}
          {canRun && ["running", "scheduled", "paused"].includes(campaign.status) &&
            (confirmCancel ? (
              <span className="flex items-center gap-1.5 text-xs">
                {i18n("Hủy các tin chưa gửi?")}
                <Button size="sm" variant="destructive" className="h-7" onClick={() => cancel.mutate(undefined)} disabled={cancel.isPending}>
                  {i18n("Hủy")}
                </Button>
                <Button size="sm" variant="ghost" className="h-7" onClick={() => setConfirmCancel(false)}>
                  {i18n("Thôi")}
                </Button>
              </span>
            ) : (
              <Button size="sm" variant="ghost" onClick={() => setConfirmCancel(true)}>
                <X className="size-4" /> {i18n("Hủy chiến dịch")}
              </Button>
            ))}
          <Button size="sm" variant="outline" onClick={() => download(() => zbsService.reportFile(campaign.id), `bao-cao-${campaign.name}.xlsx`)}>
            <Download className="size-4" /> {i18n("Báo cáo")}
          </Button>
        </div>
      </div>
      {campaign.status_reason && ["paused", "cancelled"].includes(campaign.status) && (
        <p className="rounded-md bg-amber-500/10 px-3 py-2 text-xs text-amber-700 dark:text-amber-400">{campaign.status_reason}</p>
      )}
      <div className="bg-muted h-2 overflow-hidden rounded-full">
        <div className="bg-primary h-full rounded-full transition-[width]" style={{ width: `${percent}%` }} />
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat label={i18n("Đã gửi")} value={p.sent} hint={i18n("{delivered} đã tới máy", { delivered: asText(p.delivered) })} />
        <Stat label={i18n("Chờ gửi")} value={p.waiting} />
        <Stat label={i18n("Lỗi hoặc bỏ qua")} value={p.failed} className={p.failed ? "border-red-500/30" : undefined} />
        <Stat label={i18n("Đã trừ")} value={formatVnd(campaign.counts.charged)} hint={i18n("đang giữ {v0}", { v0: asText(formatVnd(campaign.counts.held)) })} />
      </div>
      <div className="text-muted-foreground flex flex-wrap gap-4 text-xs">
        <span className="inline-flex items-center gap-1">
          <MessageCircle className="size-3.5" /> {campaign.counts.by_channel.uid} qua chat Zalo
        </span>
        <span className="inline-flex items-center gap-1">
          <Phone className="size-3.5" /> {campaign.counts.by_channel.phone} {i18n("qua SĐT")}
        </span>
      </div>
      {(campaign.failure_reasons ?? []).length > 0 && (
        <ul className="divide-y rounded-md border text-xs">
          {campaign.failure_reasons?.map((item, index) => (
            <li key={index} className="flex justify-between gap-3 px-3 py-1.5">
              <span>
                {item.message}
                {item.code ? <span className="text-muted-foreground"> ({item.code})</span> : null}
              </span>
              <span className="tabular-nums">{item.count}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function CampaignDetail({ id, onClose }: { id: string; onClose: () => void }) {
  const { tx: i18n } = useLocale();
  const { hasPermission } = useAuth();
  const canManage = hasPermission(PERMISSIONS.MANAGE_ZALO_CAMPAIGNS);
  const canRun = hasPermission(PERMISSIONS.RUN_ZALO_CAMPAIGNS);
  const { data: campaign, isLoading, error } = useZbsCampaign(id);
  const remove = useZbsAction(() => zbsService.deleteCampaign(id), "Đã xóa chiến dịch");
  if (isLoading) return <Skeleton className="h-64 w-full rounded-xl" />;
  if (error || !campaign)
    return <p className="text-sm text-red-600">{error instanceof ZbsError ? error.message : i18n("Không tải được chiến dịch")}</p>;
  const started = ["scheduled", "running", "paused", "done", "cancelled"].includes(campaign.status);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <button type="button" className="text-primary text-xs hover:underline" onClick={onClose}>
            {i18n("← Tất cả chiến dịch")}
          </button>
          <h2 className="flex flex-wrap items-center gap-2 text-lg font-semibold">
            {campaign.name} <StatusBadge status={campaign.status} />
          </h2>
          <p className="text-muted-foreground text-sm">
            {i18n("Mẫu:")} {campaign.template_label}
            {campaign.is_promotion && i18n(" · Hậu mãi")}
          </p>
        </div>
        {canManage && ["draft", "ready", "failed"].includes(campaign.status) && (
          <Button size="sm" variant="ghost" onClick={() => remove.mutate(undefined, { onSuccess: onClose })}>
            {i18n("Xóa nháp")}
          </Button>
        )}
      </div>
      {campaign.template && (
        <ZbsPreview
          template={campaign.template}
          values={campaign.sample_data ?? undefined}
          className="max-w-md"
        />
      )}
      {campaign.is_authentication && (
        <p className="text-muted-foreground text-xs">
          {i18n("Mẫu xác thực: tin lỗi không báo, không tự dừng chiến dịch và không gửi lại. Chi tiết từng tin có trong file báo cáo.")}
        </p>
      )}
      {!started && <RecipientsStep campaign={campaign} canManage={canManage} />}
      {!started && campaign.rows_valid > 0 && campaign.status !== "validating" && (
        <SendStep campaign={campaign} canManage={canManage} canRun={canRun} />
      )}
      {started && <ProgressStep campaign={campaign} canRun={canRun} />}
    </div>
  );
}

function CampaignsTab({
  openId,
  page,
  onOpen,
  onPage,
}: {
  openId: string | null | undefined;
  page: number;
  onOpen: (id: string | undefined) => void;
  onPage: (page: number) => void;
}) {
  const { tx: i18n } = useLocale();
  const { hasPermission } = useAuth();
  const canManage = hasPermission(PERMISSIONS.MANAGE_ZALO_CAMPAIGNS);
  const [creating, setCreating] = useState(false);
  const { data, isLoading } = useZbsCampaigns({ page });
  const items = data?.items ?? [];

  if (openId) return <CampaignDetail id={openId} onClose={() => onOpen(undefined)} />;
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-muted-foreground text-sm">
          {i18n("Gửi cho nhiều khách bằng file Excel: chọn mẫu, tải file mẫu, điền danh sách, tải lên, kiểm chi phí rồi bấm gửi.")}
        </p>
        {canManage && (
          <Button onClick={() => setCreating(true)}>
            <Plus className="size-4" /> {i18n("Tạo chiến dịch")}
          </Button>
        )}
      </div>
      {isLoading ? (
        <Skeleton className="h-40 w-full rounded-xl" />
      ) : items.length === 0 ? (
        <div className="grid gap-3 rounded-xl border border-dashed p-6 sm:grid-cols-3">
          {[
            ["1", "Chọn mẫu tin", "Chọn OA và mẫu đã được Zalo duyệt, xem trước tin khách nhận."],
            ["2", "Tải danh sách", "Tải file Excel mẫu có sẵn các cột tham số, điền mỗi khách một dòng rồi tải lên."],
            ["3", "Kiểm và gửi", "Xem dòng lỗi, chi phí ước tính, gửi thử, rồi bấm gửi hoặc hẹn giờ."],
          ].map(([step, title, desc]) => (
            <div key={step} className="space-y-1">
              <span className="bg-primary/10 text-primary inline-flex size-6 items-center justify-center rounded-full text-xs font-semibold">{step}</span>
              <div className="text-sm font-medium">{title}</div>
              <p className="text-muted-foreground text-xs">{desc}</p>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-card overflow-hidden rounded-xl border">
          <div className="text-muted-foreground hidden gap-3 border-b px-4 py-2 text-xs font-medium md:grid md:grid-cols-[minmax(0,1.6fr)_8rem_minmax(0,1fr)_8rem]">
            <span>{i18n("Chiến dịch")}</span>
            <span>{i18n("Trạng thái")}</span>
            <span>{i18n("Tiến độ")}</span>
            <span className="text-right">{i18n("Tiền")}</span>
          </div>
          <ul className="divide-y">
            {items.map((item) => {
              const p = progress(item);
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => onOpen(item.id)}
                    className="hover:bg-muted/40 grid w-full grid-cols-1 gap-2 px-4 py-3 text-left md:grid-cols-[minmax(0,1.6fr)_8rem_minmax(0,1fr)_8rem] md:items-center"
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium">{item.name}</span>
                      <span className="text-muted-foreground block truncate text-xs">{item.template_label}</span>
                    </span>
                    <span>
                      <StatusBadge status={item.status} />
                    </span>
                    <span className="text-muted-foreground text-xs">
                      {p.total
                        ? i18n("Đã gửi {sent}/{total}{v2}", { sent: asText(p.sent), total: asText(p.total), v2: asText(p.failed ? i18n(", lỗi {n}", { n: asText(p.failed) }) : "") })
                        : item.rows_total
                          ? i18n("{rows_valid} người nhận hợp lệ", { rows_valid: asText(item.rows_valid) })
                          : i18n("Chưa tải danh sách")}
                    </span>
                    <span className="text-sm tabular-nums md:text-right">
                      {item.counts.charged ? formatVnd(item.counts.charged) : item.estimated_amount ? formatVnd(item.estimated_amount) : "—"}
                      <span className="text-muted-foreground block text-[11px]">
                        {item.counts.charged ? i18n("đã trừ") : item.estimated_amount ? i18n("ước tính") : ""}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
      {(data?.pagination.total_pages ?? 1) > 1 && (
        <div className="flex justify-end gap-2">
          <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => onPage(page - 1)}>
            {i18n("Trước")}
          </Button>
          <Button size="sm" variant="outline" disabled={page >= (data?.pagination.total_pages ?? 1)} onClick={() => onPage(page + 1)}>
            Sau
          </Button>
        </div>
      )}
      {creating && (
        <CreateDialog
          onClose={() => setCreating(false)}
          onCreated={(id) => {
            setCreating(false);
            onOpen(id);
          }}
        />
      )}
    </div>
  );
}

type Tab = "send" | "campaigns" | "zcc" | "history";

/** Trang ZBS: gửi theo số, chiến dịch từ file Excel, lịch sử mọi tin */
export function ZaloCampaignsPage() {
  const { tx: i18n } = useLocale();
  const { hasPermission } = useAuth();
  const canSend = hasPermission(PERMISSIONS.SEND_ZALO_TEMPLATE);
  const canView = hasPermission(PERMISSIONS.VIEW_ZALO_CAMPAIGNS);
  const canCall = hasPermission(PERMISSIONS.SEND_ZALO_CALL_REQUEST);
  const [query, setQuery] = useQueryParams({
    tab: StringParam,
    id: StringParam,
    page: withDefault(NumberParam, 1),
  });
  const { data: wallet } = useZbsWallet(hasPermission(PERMISSIONS.VIEW_ZALO_WALLET));
  const tabs: { key: Tab; label: string; show: boolean }[] = [
    { key: "send", label: "Gửi tin", show: canSend },
    { key: "campaigns", label: "Chiến dịch (file Excel)", show: canView },
    { key: "zcc", label: "Gọi Zalo (ZCC)", show: canCall },
    { key: "history", label: "Lịch sử", show: canSend || canView },
  ];
  const visible = tabs.filter((t) => t.show);
  const fallback: Tab = query.id ? "campaigns" : (visible[0]?.key ?? "history");
  const tab = (visible.some((t) => t.key === query.tab) ? query.tab : fallback) as Tab;

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-4 py-4 lg:px-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">ZBS</h1>
          <p className="text-muted-foreground text-sm">
            {i18n("Gửi tin theo mẫu đã được Zalo duyệt cho từng số hoặc bằng file Excel, và gọi ra qua Zalo OA (ZCC). Tiền trừ vào ví của doanh nghiệp.")}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button asChild variant="outline" size="sm">
            <a href="/reports/zalo">{i18n("Báo cáo")}</a>
          </Button>
          {wallet && (
            <span className="text-muted-foreground flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-sm" title={i18n("Số dư khả dụng của ví")}>
              <Wallet className="size-4" /> {formatVnd(wallet.available)}
            </span>
          )}
        </div>
      </div>

      <Tabs value={tab} onValueChange={(value) => setQuery({ tab: value, id: undefined, page: 1 })} className="-mx-1 overflow-x-auto px-1">
        <TabsList className="w-max">
          {visible.map((item) => (
            <TabsTrigger key={item.key} value={item.key}>
              {i18n(item.label)}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {tab === "send" && <ManualSend />}
      {tab === "campaigns" && (
        <CampaignsTab
          openId={query.id}
          page={query.page}
          onOpen={(id) => setQuery({ tab: "campaigns", id })}
          onPage={(page) => setQuery({ page })}
        />
      )}
      {tab === "zcc" && <ZccPanel />}
      {tab === "history" && <MessageHistory onOpenCampaign={(id) => setQuery({ tab: "campaigns", id })} />}
    </div>
  );
}
