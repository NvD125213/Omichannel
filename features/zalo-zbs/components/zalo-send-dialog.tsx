"use client";



import { tr, asText } from "@/lib/i18n/translate";
import { useLocale } from "@/contexts/locale-context";
import { MessageCircle, Phone, Send } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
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
import { PERMISSIONS } from "@/constants/permission";
import { useAuth } from "@/contexts/auth-context";
import {
  useZbsCompose,
  useZbsSend,
  zbsErrorText,
} from "@/hooks/zalo-zbs/use-zalo-zbs";
import { cn } from "@/lib/utils";
import {
  type ZbsChannel,
  type ZbsComposeTemplate,
  type ZbsParam,
  formatVnd,
} from "@/services/zalo-zbs/service";
import { ZbsPreview } from "./zbs-preview";

/** Người dùng có quyền gửi và doanh nghiệp đã bật tin ZBS */
export function useCanSendZalo() {
  const { hasPermission, modules } = useAuth();
  return (
    modules?.zalo_zbs === true &&
    hasPermission(PERMISSIONS.SEND_ZALO_TEMPLATE)
  );
}

const TYPE_HINT: Record<string, string> = {
  NUMBER: "Số",
  DATE: "Ngày dd/mm/yyyy",
};

export function paramProblem(param: ZbsParam, value: string) {
  const text = value.trim();
  if (!text) return param.required && !param.accept_null ? tr("Bắt buộc") : null;
  if (param.max_length && text.length > param.max_length)
    return tr("Tối đa {max_length} ký tự", { max_length: asText(param.max_length) });
  if (param.type === "NUMBER" && !/^-?[\d.,]+$/.test(text)) return tr("Phải là số");
  if (
    param.type === "DATE" &&
    !/^(\d{2}:\d{2}(:\d{2})? )?\d{2}\/\d{2}\/\d{4}$/.test(text)
  )
    return tr("Dạng dd/mm/yyyy");
  return null;
}

export function ChannelCard({
  channel,
  active,
  available,
  price,
  detail,
  cheaper,
  onSelect,
}: {
  channel: ZbsChannel;
  active: boolean;
  available: boolean;
  price: number | undefined;
  detail: string;
  cheaper?: boolean;
  onSelect: () => void;
}) {
  const { tx: i18n } = useLocale();
  const Icon = channel === "uid" ? MessageCircle : Phone;
  return (
    <button
      type="button"
      disabled={!available}
      onClick={onSelect}
      aria-pressed={active}
      className={cn(
        "flex min-w-0 flex-1 items-start gap-2 rounded-lg border p-3 text-left transition-colors",
        active ? "border-primary bg-primary/5 ring-primary/30 ring-1" : "hover:bg-muted/50",
        !available && "cursor-not-allowed opacity-50 hover:bg-transparent",
      )}
    >
      <Icon className="text-muted-foreground mt-0.5 size-4 shrink-0" />
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-1.5 text-sm font-medium">
          {channel === "uid" ? "Qua chat Zalo" : i18n("Qua số điện thoại")}
          {cheaper && available && (
            <Badge
              variant="outline"
              className="border-emerald-500/30 bg-emerald-500/10 text-[10px] text-emerald-700 dark:text-emerald-400"
            >
              {i18n("Rẻ hơn")}
            </Badge>
          )}
        </span>
        <span className="text-muted-foreground block truncate text-xs">
          {detail}
        </span>
      </span>
      <span className="shrink-0 text-sm font-semibold tabular-nums">
        {price !== undefined ? formatVnd(price) : "—"}
      </span>
    </button>
  );
}

export function ZaloSendDialog({
  open,
  onOpenChange,
  source,
  customerId,
  ticketId,
  conversationId,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  source: "chat" | "ticket" | "customer";
  customerId?: string | null;
  ticketId?: string | null;
  conversationId?: number | null;
}) {
  const { tx: i18n } = useLocale();
  const params = useMemo(
    () => ({
      customer_id: customerId ?? undefined,
      ticket_id: ticketId ?? undefined,
      conversation_id: conversationId ?? undefined,
    }),
    [customerId, ticketId, conversationId],
  );
  const { data, isLoading, error } = useZbsCompose(params, open);
  const send = useZbsSend();
  const [templateRef, setTemplateRef] = useState<string>("");
  const [confId, setConfId] = useState<string>("");
  const [channel, setChannel] = useState<ZbsChannel>("phone");
  const [values, setValues] = useState<Record<string, string>>({});
  const [touched, setTouched] = useState(false);

  const oas = useMemo(() => data?.oas ?? [], [data?.oas]);
  // Chỉ mẫu đăng ký cho OA đang chọn; đang chat trong kênh một OA thì cố định OA đó
  const activeConf = data?.chat_oa ?? (confId || oas[0]?.conf_id || "");
  const allTemplates = useMemo(() => data?.templates ?? [], [data?.templates]);
  const templates = useMemo(
    () => allTemplates.filter((item) => item.conf_id === activeConf),
    [allTemplates, activeConf],
  );
  const template: ZbsComposeTemplate | undefined = templates.find(
    (item) => item.id === templateRef,
  );
  const oaName = oas.find((oa) => oa.conf_id === activeConf)?.name;

  useEffect(() => {
    if (!templates.some((item) => item.id === templateRef))
      setTemplateRef(templates[0]?.id ?? "");
  }, [templates, templateRef]);

  useEffect(() => {
    if (!template) return;
    setValues(template.prefill ?? {});
    setTouched(false);
    // Có chat Zalo thì mặc định gửi qua UID cho rẻ
    setChannel(template.channels.uid ? "uid" : "phone");
  }, [template]);

  const problems = template
    ? template.params.map((param) => paramProblem(param, values[param.name] ?? ""))
    : [];
  const price = template?.prices?.[channel]?.price;
  const available = data?.wallet.available ?? 0;
  const canSend =
    Boolean(template) &&
    template?.channels[channel] === true &&
    problems.every((problem) => problem === null) &&
    !data?.paused &&
    !send.isPending;

  const submit = () => {
    setTouched(true);
    if (!template || !canSend) return;
    send.mutate(
      {
        template_ref: template.id,
        source,
        channel,
        customer_id: customerId ?? data?.recipient.customer_id ?? null,
        ticket_id: ticketId ?? null,
        conversation_id: conversationId ?? null,
        template_data: Object.fromEntries(
          template.params.map((param) => [param.name, (values[param.name] ?? "").trim()]),
        ),
      },
      { onSuccess: () => onOpenChange(false) },
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Send className="size-4" /> {i18n("Gửi tin ZBS")}
          </DialogTitle>
          <DialogDescription>
            {data?.recipient
              ? [data.recipient.name, data.recipient.phone].filter(Boolean).join(" · ") ||
                i18n("Khách đang chat")
              : i18n("Tin theo mẫu đã được Zalo duyệt, có tính phí theo ví của doanh nghiệp.")}
          </DialogDescription>
        </DialogHeader>

        {isLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-9 w-full" />
            <Skeleton className="h-24 w-full" />
          </div>
        ) : error ? (
          <p className="text-sm text-red-600 dark:text-red-400">
            {zbsErrorText(error, "Chưa mở được tin Zalo cho khách này.")}
          </p>
        ) : allTemplates.length === 0 ? (
          <p className="text-muted-foreground text-sm">
            {i18n("Chưa có mẫu nào được bật để gửi. Quản trị viên đồng bộ mẫu từ Zalo và bật mẫu ở Thiết lập, mục ZBS và ZCC.")}
          </p>
        ) : (
          <div className="space-y-4">
            {data?.paused && (
              <p className="rounded-md bg-amber-500/10 px-3 py-2 text-xs text-amber-700 dark:text-amber-400">
                {i18n("Gửi tin Zalo đang tạm dừng. Liên hệ quản trị viên.")}
              </p>
            )}
            {oas.length > 1 && !data?.chat_oa && (
              <div className="space-y-1.5">
                <Label className="text-xs">{i18n("Gửi từ OA")}</Label>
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
            {data?.chat_oa && oaName && (
              <p className="text-muted-foreground text-xs">{i18n("Gửi từ")} {oaName}{i18n(", OA của hội thoại này.")}</p>
            )}
            <div className="space-y-1.5">
              <Label className="text-xs">{i18n("Mẫu tin")}</Label>
              {templates.length === 0 ? (
                <p className="text-muted-foreground text-xs">{i18n("OA này chưa có mẫu nào được bật cho nhân viên.")}</p>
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
                        {item.is_authentication ? i18n(" · Xác thực") : ""}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
              {template?.is_authentication && (
                <p className="text-muted-foreground text-xs">
                  {i18n("Tin xác thực: chỉ tính phí khi tới máy trong 15 giây, gửi lỗi thì không báo và không gửi lại.")}
                </p>
              )}
              {template?.is_promotion && (
                <p className="text-muted-foreground text-xs">
                  {i18n("Tin hậu mãi: mỗi khách nhận tối đa 1 tin mỗi ngày từ OA này.")}
                </p>
              )}
            </div>

            {template && template.params.length > 0 && (
              <div className="space-y-3">
                {template.params.map((param, index) => {
                  const value = values[param.name] ?? "";
                  const problem = problems[index];
                  return (
                    <div key={param.name} className="space-y-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <Label htmlFor={`zbs-${param.name}`} className="text-xs">
                          {param.name}
                          {param.required && !param.accept_null && (
                            <span className="text-red-500"> *</span>
                          )}
                        </Label>
                        <span className="text-muted-foreground text-[11px] tabular-nums">
                          {i18n(TYPE_HINT[param.type]) ?? ""}
                          {param.max_length ? ` ${value.length}/${param.max_length}` : ""}
                        </span>
                      </div>
                      <Input
                        id={`zbs-${param.name}`}
                        value={value}
                        onChange={(event) =>
                          setValues((current) => ({ ...current, [param.name]: event.target.value }))
                        }
                        aria-invalid={touched && Boolean(problem)}
                        className="h-9"
                      />
                      {touched && problem && (
                        <p className="text-xs text-red-600 dark:text-red-400">{problem}</p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {template && <ZbsPreview template={template} values={values} oaName={oaName} />}

            {template && (
              <div className="space-y-1.5">
                <Label className="text-xs">{i18n("Gửi qua")}</Label>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <ChannelCard
                    channel="uid"
                    active={channel === "uid"}
                    available={template.channels.uid}
                    price={template.prices?.uid.price}
                    cheaper
                    detail={
                      template.channels.uid
                        ? i18n("Khách đã nhắn với OA")
                        : template.uid_capable
                          ? i18n("Khách chưa có chat với OA")
                          : i18n("Mẫu này chỉ gửi qua SĐT")
                    }
                    onSelect={() => setChannel("uid")}
                  />
                  <ChannelCard
                    channel="phone"
                    active={channel === "phone"}
                    available={template.channels.phone}
                    price={template.prices?.phone.price}
                    detail={data?.recipient.phone ?? i18n("Khách chưa có SĐT di động")}
                    onSelect={() => setChannel("phone")}
                  />
                </div>
                {channel === "uid" && template.channels.phone && (
                  <p className="text-muted-foreground text-xs">
                    {i18n("Nếu Zalo không nhận qua chat, hệ thống tự gửi lại qua SĐT. Chỉ tính tiền một lần.")}
                  </p>
                )}
              </div>
            )}
          </div>
        )}

        <DialogFooter className="flex-col items-stretch gap-2 sm:flex-row sm:items-center sm:justify-between">
          <span className="text-muted-foreground text-xs">
            {i18n("Ví còn")} {formatVnd(available)}
            {price !== undefined && price > available && (
              <span className="text-red-600 dark:text-red-400"> {i18n("· không đủ tiền")}</span>
            )}
          </span>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
              {i18n("Đóng")}
            </Button>
            <Button type="button" disabled={!canSend || (price ?? 0) > available} onClick={submit}>
              <Send className="size-4" />
              {send.isPending ? i18n("Đang gửi...") : price !== undefined ? i18n("Gửi · {v0}", { v0: asText(formatVnd(price)) }) : i18n("Gửi")}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
