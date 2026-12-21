"use client";


import { useLocale } from "@/contexts/locale-context";
import { useEffect, useMemo, useState } from "react";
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
import { Textarea } from "@/components/ui/textarea";
import {
  useGetTenantInbox,
  useUpdateTenantInbox,
} from "@/hooks/chatwoot/use-chatwoot";

const DAYS = [
  { day: 1, label: "Thứ hai" },
  { day: 2, label: "Thứ ba" },
  { day: 3, label: "Thứ tư" },
  { day: 4, label: "Thứ năm" },
  { day: 5, label: "Thứ sáu" },
  { day: 6, label: "Thứ bảy" },
  { day: 0, label: "Chủ nhật" },
];

type DayMode = "closed" | "all_day" | "range";

interface DayState {
  mode: DayMode;
  open: string;
  close: string;
}

const pad = (n: unknown) => String(Number(n ?? 0)).padStart(2, "0");

const dayFrom = (raw: any): DayState => {
  if (raw?.closed_all_day) return { mode: "closed", open: "09:00", close: "17:00" };
  if (raw?.open_all_day) return { mode: "all_day", open: "09:00", close: "17:00" };
  if (raw?.open_hour == null) return { mode: "closed", open: "09:00", close: "17:00" };
  return {
    mode: "range",
    open: `${pad(raw.open_hour)}:${pad(raw.open_minutes)}`,
    close: `${pad(raw.close_hour)}:${pad(raw.close_minutes)}`,
  };
};

const dayPayload = (day: number, state: DayState) => {
  if (state.mode === "closed") return { day_of_week: day, closed_all_day: true };
  if (state.mode === "all_day") return { day_of_week: day, open_all_day: true };
  const [oh, om] = state.open.split(":").map(Number);
  const [ch, cm] = state.close.split(":").map(Number);
  return {
    day_of_week: day,
    closed_all_day: false,
    open_all_day: false,
    open_hour: oh,
    open_minutes: om,
    close_hour: ch,
    close_minutes: cm,
  };
};

const timezones = (current: string): string[] => {
  let all: string[] = [];
  try {
    all = (Intl as any).supportedValuesOf?.("timeZone") ?? [];
  } catch {
    all = [];
  }
  const base = all.length ? all : ["Asia/Ho_Chi_Minh", "UTC"];
  return base.includes(current) || !current ? base : [current, ...base];
};

function ToggleRow({
  label,
  help,
  checked,
  onChange,
}: {
  label: string;
  help?: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  const { tx: i18n } = useLocale();
  return (
    <div className="flex items-start justify-between gap-4">
      <div className="space-y-0.5">
        <Label className="text-sm font-medium">{i18n(label)}</Label>
        {help && <p className="text-muted-foreground text-xs">{i18n(help)}</p>}
      </div>
      <Switch checked={checked} onCheckedChange={onChange} className="mt-0.5 shrink-0" />
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3 rounded-lg border p-4">
      <h3 className="text-sm font-semibold">{title}</h3>
      {children}
    </section>
  );
}

export function InboxSettingsDialog({
  tenantId,
  inboxId,
  inboxName,
  onClose,
}: {
  tenantId: string;
  inboxId: string;
  inboxName: string;
  onClose: () => void;
}) {
  const { tx: i18n } = useLocale();
  const { data, isLoading } = useGetTenantInbox(tenantId, inboxId);
  const update = useUpdateTenantInbox();

  const raw = useMemo(() => {
    const messaging: any = (data as any)?.data?.messaging;
    const inner = messaging?.payload;
    return (inner && !Array.isArray(inner) ? inner : messaging) ?? null;
  }, [data]);

  const [form, setForm] = useState<any>(null);
  const [days, setDays] = useState<Record<number, DayState>>({});

  useEffect(() => {
    if (!raw || form) return;
    const hours: any[] = Array.isArray(raw.working_hours) ? raw.working_hours : [];
    setDays(Object.fromEntries(DAYS.map(({ day }) => [day, dayFrom(hours.find((h) => h.day_of_week === day))])));
    setForm({
      greeting_enabled: !!raw.greeting_enabled,
      greeting_message: raw.greeting_message ?? "",
      working_hours_enabled: !!raw.working_hours_enabled,
      timezone: raw.timezone ?? "Asia/Ho_Chi_Minh",
      out_of_office_message: raw.out_of_office_message ?? "",
      enable_auto_assignment: !!raw.enable_auto_assignment,
      max_assignment_limit: String(raw.auto_assignment_config?.max_assignment_limit ?? ""),
      allow_messages_after_resolved: !!raw.allow_messages_after_resolved,
      lock_to_single_conversation: !!raw.lock_to_single_conversation,
      enable_email_collect: !!raw.enable_email_collect,
      sender_name_type: raw.sender_name_type ?? "friendly",
      business_name: raw.business_name ?? "",
    });
  }, [raw, form]);

  const set = (patch: Record<string, unknown>) => setForm((current: any) => ({ ...current, ...patch }));
  const setDay = (day: number, patch: Partial<DayState>) =>
    setDays((current) => ({ ...current, [day]: { ...current[day], ...patch } }));

  const rangeInvalid =
    !!form?.working_hours_enabled &&
    Object.values(days).some((d) => d.mode === "range" && (!d.open || !d.close || d.open >= d.close));
  const limit = form?.max_assignment_limit?.trim();
  const limitInvalid = !!limit && !/^[1-9]\d*$/.test(limit);

  const save = async () => {
    const payload: Record<string, unknown> = {
      greeting_enabled: form.greeting_enabled,
      greeting_message: form.greeting_message.trim(),
      working_hours_enabled: form.working_hours_enabled,
      timezone: form.timezone,
      out_of_office_message: form.out_of_office_message.trim(),
      enable_auto_assignment: form.enable_auto_assignment,
      allow_messages_after_resolved: form.allow_messages_after_resolved,
      lock_to_single_conversation: form.lock_to_single_conversation,
      enable_email_collect: form.enable_email_collect,
      sender_name_type: form.sender_name_type,
      business_name: form.business_name.trim(),
      working_hours: DAYS.map(({ day }) => dayPayload(day, days[day])),
    };
    if (form.enable_auto_assignment && limit) {
      payload.auto_assignment_config = { max_assignment_limit: Number(limit) };
    }
    const res = await update.mutateAsync({ tenantId, inboxId, data: payload as any });
    if (res.status_code === 200 || res.status_code === 201) onClose();
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{i18n("Cài đặt nâng cao:")} {inboxName}</DialogTitle>
          <DialogDescription>
            {i18n("Lời chào, giờ làm việc, phân công tự động và cách hội thoại hoạt động trên kênh này.")}
          </DialogDescription>
        </DialogHeader>

        {isLoading || !form ? (
          <Skeleton className="h-64 w-full" />
        ) : (
          <div className="space-y-4">
            <Section title={i18n("Lời chào")}>
              <ToggleRow
                label={i18n("Gửi lời chào khi khách nhắn lần đầu")}
                checked={form.greeting_enabled}
                onChange={(v) => set({ greeting_enabled: v })}
              />
              {form.greeting_enabled && (
                <Textarea
                  rows={3}
                  placeholder={i18n("Xin chào, chúng tôi có thể giúp gì cho bạn?")}
                  value={form.greeting_message}
                  onChange={(e) => set({ greeting_message: e.target.value })}
                />
              )}
            </Section>

            <Section title={i18n("Giờ làm việc")}>
              <ToggleRow
                label={i18n("Bật giờ làm việc")}
                help="Ngoài giờ, khách nhận tin nhắn ngoài giờ bên dưới."
                checked={form.working_hours_enabled}
                onChange={(v) => set({ working_hours_enabled: v })}
              />
              {form.working_hours_enabled && (
                <div className="space-y-3">
                  <div className="space-y-1.5">
                    <Label>{i18n("Múi giờ")}</Label>
                    <Select value={form.timezone} onValueChange={(v) => set({ timezone: v })}>
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="max-h-72">
                        {timezones(form.timezone).map((tz) => (
                          <SelectItem key={tz} value={tz}>
                            {tz}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    {DAYS.map(({ day, label }) => {
                      const state = days[day];
                      if (!state) return null;
                      return (
                        <div key={day} className="grid grid-cols-[5.5rem_9rem_1fr] items-center gap-2">
                          <span className="text-sm">{i18n(label)}</span>
                          <Select value={state.mode} onValueChange={(v) => setDay(day, { mode: v as DayMode })}>
                            <SelectTrigger className="w-full">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="range">{i18n("Theo giờ")}</SelectItem>
                              <SelectItem value="all_day">{i18n("Cả ngày")}</SelectItem>
                              <SelectItem value="closed">{i18n("Nghỉ")}</SelectItem>
                            </SelectContent>
                          </Select>
                          {state.mode === "range" ? (
                            <div className="flex items-center gap-2">
                              <Input type="time" value={state.open} onChange={(e) => setDay(day, { open: e.target.value })} />
                              <span className="text-muted-foreground text-sm">{i18n("đến")}</span>
                              <Input type="time" value={state.close} onChange={(e) => setDay(day, { close: e.target.value })} />
                            </div>
                          ) : (
                            <span />
                          )}
                        </div>
                      );
                    })}
                    {rangeInvalid && (
                      <p className="text-destructive text-xs">{i18n("Giờ đóng cửa phải sau giờ mở cửa.")}</p>
                    )}
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="ooo">{i18n("Tin nhắn ngoài giờ")}</Label>
                    <Textarea
                      id="ooo"
                      rows={3}
                      placeholder={i18n("Hiện ngoài giờ làm việc, chúng tôi sẽ phản hồi sớm nhất.")}
                      value={form.out_of_office_message}
                      onChange={(e) => set({ out_of_office_message: e.target.value })}
                    />
                  </div>
                </div>
              )}
            </Section>

            <Section title={i18n("Phân công")}>
              <ToggleRow
                label={i18n("Tự động phân công hội thoại")}
                help="Chia đều cho nhân viên thuộc kênh này."
                checked={form.enable_auto_assignment}
                onChange={(v) => set({ enable_auto_assignment: v })}
              />
              {form.enable_auto_assignment && (
                <div className="space-y-1.5">
                  <Label htmlFor="limit">{i18n("Tối đa hội thoại mỗi nhân viên (để trống nếu không giới hạn)")}</Label>
                  <Input
                    id="limit"
                    inputMode="numeric"
                    className="sm:w-40"
                    value={form.max_assignment_limit}
                    onChange={(e) => set({ max_assignment_limit: e.target.value })}
                  />
                  {limitInvalid && <p className="text-destructive text-xs">{i18n("Nhập số nguyên dương.")}</p>}
                </div>
              )}
            </Section>

            <Section title={i18n("Hội thoại")}>
              <ToggleRow
                label={i18n("Cho khách nhắn tiếp sau khi đã giải quyết")}
                help="Tắt: khách nhắn lại sẽ mở hội thoại mới."
                checked={form.allow_messages_after_resolved}
                onChange={(v) => set({ allow_messages_after_resolved: v })}
              />
              <ToggleRow
                label={i18n("Mỗi khách chỉ một hội thoại đang mở")}
                checked={form.lock_to_single_conversation}
                onChange={(v) => set({ lock_to_single_conversation: v })}
              />
              <ToggleRow
                label={i18n("Hỏi email của khách")}
                checked={form.enable_email_collect}
                onChange={(v) => set({ enable_email_collect: v })}
              />
            </Section>

            <Section title={i18n("Hiển thị người gửi")}>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>{i18n("Tên người gửi trong email")}</Label>
                  <Select value={form.sender_name_type} onValueChange={(v) => set({ sender_name_type: v })}>
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="friendly">{i18n("Tên nhân viên")}</SelectItem>
                      <SelectItem value="professional">{i18n("Tên doanh nghiệp")}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="biz">{i18n("Tên doanh nghiệp")}</Label>
                  <Input id="biz" value={form.business_name} onChange={(e) => set({ business_name: e.target.value })} />
                </div>
              </div>
            </Section>
          </div>
        )}

        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            {i18n("Hủy")}
          </Button>
          <Button
            type="button"
            disabled={!form || update.isPending || rangeInvalid || limitInvalid}
            onClick={() => void save()}
          >
            {update.isPending ? i18n("Đang lưu...") : i18n("Lưu cài đặt")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
