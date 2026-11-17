"use client";



import { asText } from "@/lib/i18n/translate";
import { useLocale } from "@/contexts/locale-context";
import { CheckCircle2, MessageCircle, Phone, Send, UserRound } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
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
import {
  useZbsComposeManual,
  useZbsHistory,
  useZbsLookup,
  useZbsSend,
} from "@/hooks/zalo-zbs/use-zalo-zbs";
import { cn } from "@/lib/utils";
import { type ZbsChannel, formatVnd } from "@/services/zalo-zbs/service";
import { MessageStatusBadge } from "./zalo-messages-card";
import { ChannelCard, paramProblem } from "./zalo-send-dialog";
import { ZbsPreview } from "./zbs-preview";

/** `0912 345 678`, `+84912345678` thành `84912345678`; chưa đủ số thì null */
export function normalizePhone(raw: string) {
  let digits = raw.replace(/\D/g, "");
  if (digits.startsWith("0") && digits.length === 10) digits = `84${digits.slice(1)}`;
  return /^84(3|5|7|8|9)\d{8}$/.test(digits) ? digits : null;
}

const NAME_HINTS = ["customer_name", "name", "ten", "ho_ten", "ten_khach", "khach_hang", "fullname"];

function clock(iso: string) {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** Gửi một tin mẫu cho một số: chọn OA, mẫu, nhập số và tham số, xem trước, gửi. Gửi xong giữ mẫu để gửi số kế tiếp. */
export function ManualSend() {
  const { tx: i18n } = useLocale();
  const { data, isLoading } = useZbsComposeManual();
  const send = useZbsSend();
  const [confId, setConfId] = useState("");
  const [templateRef, setTemplateRef] = useState("");
  const [phoneText, setPhoneText] = useState("");
  const [values, setValues] = useState<Record<string, string>>({});
  const [channel, setChannel] = useState<ZbsChannel>("phone");
  const [touched, setTouched] = useState(false);
  const phoneRef = useRef<HTMLInputElement>(null);

  const oas = useMemo(() => data?.oas ?? [], [data?.oas]);
  const activeConf = confId || oas[0]?.conf_id || "";
  const templates = useMemo(
    () => (data?.templates ?? []).filter((item) => item.conf_id === activeConf),
    [data?.templates, activeConf],
  );
  const template = templates.find((item) => item.id === templateRef) ?? templates[0];
  const oaName = oas.find((oa) => oa.conf_id === activeConf)?.name;
  const phone = normalizePhone(phoneText);
  const { data: lookup, isFetching: looking } = useZbsLookup(phone, activeConf || undefined);
  const recent = useZbsHistory({ source: "manual", mine: true, page_size: 8 });

  useEffect(() => {
    setValues({});
    setTouched(false);
  }, [template?.id]);

  // Khách cũ: điền sẵn tên vào tham số tên nếu còn trống
  useEffect(() => {
    if (!lookup?.customer || !template) return;
    const nameParam = template.params.find((p) => NAME_HINTS.some((hint) => p.name.toLowerCase().includes(hint)));
    if (nameParam) setValues((current) => (current[nameParam.name] ? current : { ...current, [nameParam.name]: lookup.customer?.name ?? "" }));
  }, [lookup?.customer, template]);

  const uidAvailable = Boolean(template?.uid_capable && lookup?.has_chat);
  useEffect(() => {
    setChannel(uidAvailable ? "uid" : "phone");
  }, [uidAvailable]);

  if (isLoading) return <Skeleton className="h-96 w-full rounded-xl" />;
  if (!data || data.templates.length === 0)
    return (
      <p className="text-muted-foreground rounded-xl border p-6 text-sm">
        {i18n("Chưa có mẫu nào được bật để gửi. Quản trị viên vào Thiết lập, mục ZBS và ZCC để đồng bộ và bật mẫu cho nhân viên.")}
      </p>
    );

  const problems = template ? template.params.map((p) => paramProblem(p, values[p.name] ?? "")) : [];
  const price = template?.prices?.[channel]?.price;
  const available = data.wallet.available;
  const ready =
    Boolean(template && phone) &&
    !lookup?.suppressed &&
    problems.every((p) => p === null) &&
    !data.paused &&
    (price ?? 0) <= available;

  const submit = () => {
    setTouched(true);
    if (!template || !phone || !ready) return;
    send.mutate(
      {
        template_ref: template.id,
        source: "manual",
        channel,
        phone,
        template_data: Object.fromEntries(template.params.map((p) => [p.name, (values[p.name] ?? "").trim()])),
      },
      {
        onSuccess: () => {
          // Giữ mẫu, xóa số và tham số để gửi số kế tiếp
          setPhoneText("");
          setValues({});
          setTouched(false);
          phoneRef.current?.focus();
        },
      },
    );
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_400px]">
      <div className="space-y-4">
        <section className="bg-card space-y-4 rounded-xl border p-4">
          {data.paused && (
            <p className="rounded-md bg-amber-500/10 px-3 py-2 text-xs text-amber-700 dark:text-amber-400">
              {i18n("Gửi tin Zalo đang tạm dừng. Liên hệ quản trị viên.")}
            </p>
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            {oas.length > 1 && (
              <div className="space-y-1">
                <Label className="text-xs">{i18n("Gửi từ OA")}</Label>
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
            <div className={cn("space-y-1", oas.length <= 1 && "sm:col-span-2")}>
              <Label className="text-xs">{i18n("Mẫu tin")}</Label>
              {templates.length === 0 ? (
                <p className="text-muted-foreground text-xs">{i18n("OA này chưa có mẫu nào được bật.")}</p>
              ) : (
                <Select value={template?.id ?? ""} onValueChange={setTemplateRef}>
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
            </div>
          </div>

          <div className="space-y-1">
            <Label htmlFor="zbs-phone" className="text-xs">
              {i18n("Số điện thoại người nhận")} <span className="text-red-500">*</span>
            </Label>
            <Input
              id="zbs-phone"
              ref={phoneRef}
              inputMode="tel"
              value={phoneText}
              onChange={(event) => setPhoneText(event.target.value)}
              placeholder="0912 345 678"
              className="h-10 text-base tabular-nums"
              aria-invalid={touched && !phone}
            />
            <div className="min-h-5 text-xs">
              {phoneText && !phone ? (
                <span className="text-muted-foreground">{i18n("Nhập đủ số di động 10 chữ số")}</span>
              ) : looking ? (
                <span className="text-muted-foreground">{i18n("Đang tra số...")}</span>
              ) : lookup ? (
                <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  {lookup.customer ? (
                    <Link href={`/customers/${lookup.customer.id}`} className="text-primary inline-flex items-center gap-1 hover:underline">
                      <UserRound className="size-3.5" /> {lookup.customer.name}
                    </Link>
                  ) : (
                    <span className="text-muted-foreground">{i18n("Chưa có hồ sơ khách")}</span>
                  )}
                  {lookup.has_chat && (
                    <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                      <MessageCircle className="size-3.5" /> {i18n("Đã nhắn với OA")}
                    </span>
                  )}
                  {lookup.suppressed && (
                    <span className="text-red-600 dark:text-red-400">{i18n("Khách đã từ chối nhận tin hoặc số không dùng Zalo")}</span>
                  )}
                </span>
              ) : null}
            </div>
          </div>

          {template && template.params.length > 0 && (
            <div className="grid gap-3 sm:grid-cols-2">
              {template.params.map((param, index) => {
                const value = values[param.name] ?? "";
                const problem = problems[index];
                return (
                  <div key={param.name} className="space-y-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <Label htmlFor={`zbs-m-${param.name}`} className="font-mono text-xs">
                        {param.name}
                        {param.required && !param.accept_null && <span className="text-red-500"> *</span>}
                      </Label>
                      <span className="text-muted-foreground text-[11px] tabular-nums">
                        {param.type === "DATE" ? "dd/mm/yyyy " : param.type === "NUMBER" ? i18n("Số ") : ""}
                        {param.max_length ? `${value.length}/${param.max_length}` : ""}
                      </span>
                    </div>
                    <Input
                      id={`zbs-m-${param.name}`}
                      value={value}
                      onChange={(event) => setValues((current) => ({ ...current, [param.name]: event.target.value }))}
                      aria-invalid={touched && Boolean(problem)}
                      className="h-9"
                    />
                    {touched && problem && <p className="text-xs text-red-600 dark:text-red-400">{problem}</p>}
                  </div>
                );
              })}
            </div>
          )}

          {template && (
            <div className="space-y-1.5">
              <Label className="text-xs">{i18n("Gửi qua")}</Label>
              <div className="flex flex-col gap-2 sm:flex-row">
                <ChannelCard
                  channel="uid"
                  active={channel === "uid"}
                  available={uidAvailable}
                  price={template.prices?.uid.price}
                  cheaper
                  detail={!template.uid_capable ? i18n("Mẫu này chỉ gửi qua SĐT") : lookup?.has_chat ? i18n("Khách đã nhắn với OA") : i18n("Khách chưa có chat với OA")}
                  onSelect={() => setChannel("uid")}
                />
                <ChannelCard
                  channel="phone"
                  active={channel === "phone"}
                  available
                  price={template.prices?.phone.price}
                  detail={phone ? `0${phone.slice(2)}` : i18n("Số đang nhập")}
                  onSelect={() => setChannel("phone")}
                />
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-3">
            <span className={cn("text-xs", (price ?? 0) > available ? "text-red-600 dark:text-red-400" : "text-muted-foreground")}>
              {i18n("Ví còn")} {formatVnd(available)}
              {(price ?? 0) > available && i18n(" · không đủ tiền")}
            </span>
            <Button onClick={submit} disabled={send.isPending || !template || (touched && !ready)}>
              <Send className="size-4" />
              {send.isPending ? i18n("Đang gửi...") : price !== undefined ? i18n("Gửi tin · {v0}", { v0: asText(formatVnd(price)) }) : i18n("Gửi tin")}
            </Button>
          </div>
        </section>

        <section className="bg-card rounded-xl border">
          <header className="border-b px-4 py-2.5 text-sm font-semibold">{i18n("Bạn vừa gửi")}</header>
          {(recent.data?.items ?? []).length === 0 ? (
            <p className="text-muted-foreground px-4 py-4 text-xs">{i18n("Chưa gửi tin nào theo số.")}</p>
          ) : (
            <ul className="divide-y">
              {recent.data?.items.map((item) => (
                <li key={item.id} className="flex items-center gap-3 px-4 py-2 text-sm">
                  <span className="text-muted-foreground w-11 shrink-0 text-xs tabular-nums">{clock(item.created_at)}</span>
                  {(item.channel ?? item.planned_channel) === "uid" ? (
                    <MessageCircle className="text-muted-foreground size-3.5 shrink-0" />
                  ) : (
                    <Phone className="text-muted-foreground size-3.5 shrink-0" />
                  )}
                  <span className="min-w-0 flex-1 truncate">
                    <span className="font-medium tabular-nums">{item.phone}</span>
                    {item.customer_name && <span className="text-muted-foreground"> · {item.customer_name}</span>}
                    <span className="text-muted-foreground"> · {item.template_label}</span>
                    {item.error_message && !item.is_authentication && ["failed", "skipped", "expired"].includes(item.status) && (
                      <span className="block truncate text-xs text-red-600 dark:text-red-400">{item.error_message}</span>
                    )}
                  </span>
                  <MessageStatusBadge status={item.status} />
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <aside className="space-y-2 lg:sticky lg:top-4 lg:self-start">
        {template ? (
          <ZbsPreview template={template} values={values} oaName={oaName} />
        ) : (
          <div className="text-muted-foreground flex h-40 items-center justify-center rounded-xl border text-sm">
            <CheckCircle2 className="mr-2 size-4" /> {i18n("Chọn mẫu để xem trước")}
          </div>
        )}
      </aside>
    </div>
  );
}
