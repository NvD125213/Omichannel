"use client";



import { tr, asText } from "@/lib/i18n/translate";
import { useLocale } from "@/contexts/locale-context";
import {
  Building2,
  Cake,
  CalendarHeart,
  FileClock,
  Handshake,
  Pencil,
  Plus,
  Trash2,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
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
import {
  useDeleteOccasion,
  useSaveOccasion,
} from "@/hooks/customer-care/use-customer-care";
import { cn } from "@/lib/utils";
import type {
  CareCard,
  CareOccasion,
  CareSettings,
  OccasionKind,
  OccasionPayload,
} from "@/services/customer-care/service";

export const OCCASION_LABEL: Record<OccasionKind, string> = {
  birthday: "Sinh nhật",
  founding_day: "Ngày thành lập",
  customer_since: "Ngày thành khách hàng",
  contract_end: "Hết hạn hợp đồng",
  custom: "Dịp khác",
};

const OCCASION_ICON: Record<OccasionKind, LucideIcon> = {
  birthday: Cake,
  founding_day: Building2,
  customer_since: Handshake,
  contract_end: FileClock,
  custom: CalendarHeart,
};

/** Luôn lặp hằng năm và mỗi khách chỉ có một */
const YEARLY: OccasionKind[] = ["birthday", "founding_day", "customer_since"];

const pad = (value: number) => String(value).padStart(2, "0");

export function occasionDay(occasion: {
  month: number;
  day: number;
  year?: number | null;
}) {
  const base = `${pad(occasion.day)}/${pad(occasion.month)}`;
  return occasion.year ? `${base}/${occasion.year}` : base;
}

/** Ngày của lần kế tiếp từ chuỗi YYYY-MM-DD, không qua múi giờ */
export function nextOnText(nextOn: string) {
  const [year, month, day] = nextOn.split("-");
  return `${day}/${month}/${year}`;
}

export function daysLeftText(days: number) {
  if (days <= 0) return tr("hôm nay");
  if (days === 1) return tr("ngày mai");
  return tr("còn {days} ngày", { days: asText(days) });
}

export function OccasionIcon({
  kind,
  className,
}: {
  kind: OccasionKind;
  className?: string;
}) {
  const Icon = OCCASION_ICON[kind] ?? CalendarHeart;
  return <Icon className={className} aria-hidden />;
}

/** Nhãn nhỏ "Sinh nhật · còn 3 ngày", đậm dần khi dịp tới gần */
export function OccasionChip({
  kind,
  name,
  daysLeft,
  person,
  className,
}: {
  kind: OccasionKind;
  name: string;
  daysLeft: number;
  person?: string | null;
  className?: string;
}) {
  const { tx: i18n } = useLocale();
  return (
    <Badge
      variant="outline"
      className={cn(
        "max-w-full gap-1 text-[11px] font-medium",
        daysLeft <= 3
          ? "border-pink-500/30 bg-pink-500/10 text-pink-700 dark:text-pink-300"
          : "text-muted-foreground",
        className,
      )}
      title={person ? i18n("{name} của {person}", { name: asText(name), person: asText(person) }) : name}
    >
      <OccasionIcon kind={kind} className="size-3 shrink-0" />
      <span className="truncate">
        {name}
        {person ? ` (${person})` : ""} · {daysLeftText(daysLeft)}
      </span>
    </Badge>
  );
}

interface Draft {
  kind: OccasionKind;
  label: string;
  day: string;
  month: string;
  year: string;
  recurs: boolean;
  remind: string;
  note: string;
}

function toDraft(occasion: CareOccasion | null, kind: OccasionKind): Draft {
  return occasion
    ? {
        kind: occasion.kind,
        label: occasion.label ?? "",
        day: String(occasion.day),
        month: String(occasion.month),
        year: occasion.year ? String(occasion.year) : "",
        recurs: occasion.recurs_yearly,
        remind:
          occasion.remind_before_days === null
            ? ""
            : String(occasion.remind_before_days),
        note: occasion.note ?? "",
      }
    : {
        kind,
        label: "",
        day: "",
        month: "",
        year: "",
        recurs: kind !== "contract_end",
        remind: "",
        note: "",
      };
}

function problemOf(draft: Draft): string | null {
  const day = Number(draft.day);
  const month = Number(draft.month);
  if (!Number.isInteger(day) || day < 1 || day > 31) return tr("Nhập ngày từ 1 đến 31");
  if (!Number.isInteger(month) || month < 1 || month > 12)
    return tr("Nhập tháng từ 1 đến 12");
  const year = draft.year ? Number(draft.year) : null;
  if (year !== null && (!Number.isInteger(year) || year < 1900 || year > 2100))
    return tr("Năm chưa đúng");
  // Năm nhuận 2000 nhận cả 29/2 khi chưa biết năm
  const probe = new Date(year ?? 2000, month - 1, day);
  if (probe.getMonth() !== month - 1) return tr("Ngày này không có trong tháng");
  if (!YEARLY.includes(draft.kind) && !draft.recurs && year === null)
    return tr("Dịp chỉ diễn ra một lần cần có năm");
  if (draft.kind === "custom" && !draft.label.trim()) return tr("Đặt tên cho dịp này");
  if (draft.remind) {
    const remind = Number(draft.remind);
    if (!Number.isInteger(remind) || remind < 0 || remind > 90)
      return tr("Nhắc trước từ 0 đến 90 ngày");
  }
  return null;
}

function OccasionForm({
  customerId,
  occasion,
  kinds,
  leadDays,
  onClose,
}: {
  customerId: string;
  occasion: CareOccasion | null;
  kinds: OccasionKind[];
  leadDays: CareSettings["occasion_lead_days"] | undefined;
  onClose: () => void;
}) {
  const { tx: i18n } = useLocale();
  const save = useSaveOccasion(customerId);
  const [draft, setDraft] = useState<Draft>(() => toDraft(occasion, kinds[0]));
  const [touched, setTouched] = useState(false);
  const set = (changes: Partial<Draft>) =>
    setDraft((current) => ({ ...current, ...changes }));
  const yearly = YEARLY.includes(draft.kind);
  const problem = problemOf(draft);
  const defaultLead = leadDays?.[draft.kind];

  const submit = () => {
    setTouched(true);
    if (problem) return;
    const payload: OccasionPayload = {
      kind: draft.kind,
      label: draft.label.trim() || null,
      day: Number(draft.day),
      month: Number(draft.month),
      year: draft.year ? Number(draft.year) : null,
      recurs_yearly: yearly ? true : draft.recurs,
      remind_before_days: draft.remind === "" ? null : Number(draft.remind),
      note: draft.note.trim() || null,
    };
    save.mutate({ id: occasion?.id, payload }, { onSuccess: onClose });
  };

  return (
    <form
      className="bg-muted/40 space-y-2.5 rounded-md border p-3"
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      {!occasion && (
        <div className="space-y-1">
          <Label className="text-xs">{i18n("Loại dịp")}</Label>
          <Select
            value={draft.kind}
            onValueChange={(value) =>
              set({
                kind: value as OccasionKind,
                recurs: value !== "contract_end",
              })
            }
          >
            <SelectTrigger className="h-8 w-full text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {kinds.map((kind) => (
                <SelectItem key={kind} value={kind}>
                  {i18n(OCCASION_LABEL[kind])}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}
      {!yearly && (
        <div className="space-y-1">
          <Label className="text-xs">
            {draft.kind === "custom" ? i18n("Tên dịp") : i18n("Tên hợp đồng (không bắt buộc)")}
          </Label>
          <Input
            value={draft.label}
            maxLength={120}
            onChange={(event) => set({ label: event.target.value })}
            placeholder={
              draft.kind === "custom"
                ? i18n("Ví dụ: Kỷ niệm ngày cưới")
                : i18n("Ví dụ: Tổng đài 2026")
            }
            className="h-8 text-xs"
          />
        </div>
      )}
      <div className="grid grid-cols-3 gap-2">
        <div className="space-y-1">
          <Label className="text-xs">{i18n("Ngày")}</Label>
          <Input
            inputMode="numeric"
            value={draft.day}
            onChange={(event) => set({ day: event.target.value })}
            placeholder="15"
            className="h-8 text-xs"
            aria-label={i18n("Ngày")}
          />
        </div>
        <div className="space-y-1">
          <Label className="text-xs">{i18n("Tháng")}</Label>
          <Input
            inputMode="numeric"
            value={draft.month}
            onChange={(event) => set({ month: event.target.value })}
            placeholder="11"
            className="h-8 text-xs"
            aria-label={i18n("Tháng")}
          />
        </div>
        <div className="space-y-1">
          <Label className="text-xs">{i18n("Năm")}</Label>
          <Input
            inputMode="numeric"
            value={draft.year}
            onChange={(event) => set({ year: event.target.value })}
            placeholder={yearly || draft.recurs ? i18n("Không rõ") : "2027"}
            className="h-8 text-xs"
            aria-label={i18n("Năm")}
          />
        </div>
      </div>
      {!yearly && (
        <label className="flex items-center gap-2 text-xs">
          <input
            type="checkbox"
            checked={draft.recurs}
            onChange={(event) => set({ recurs: event.target.checked })}
            className="accent-primary size-3.5"
          />
          {i18n("Lặp lại hằng năm")}
        </label>
      )}
      <div className="space-y-1">
        <Label className="text-xs">{i18n("Tạo việc trước ngày dịp (ngày)")}</Label>
        <Input
          inputMode="numeric"
          value={draft.remind}
          onChange={(event) => set({ remind: event.target.value })}
          placeholder={
            defaultLead === undefined
              ? i18n("Theo mặc định")
              : i18n("Mặc định {defaultLead} ngày", { defaultLead: asText(defaultLead) })
          }
          className="h-8 text-xs"
        />
      </div>
      <div className="space-y-1">
        <Label className="text-xs">{i18n("Ghi chú cho người chăm sóc")}</Label>
        <Input
          value={draft.note}
          maxLength={1000}
          onChange={(event) => set({ note: event.target.value })}
          placeholder={i18n("Ví dụ: thích hoa lan, gọi sau 17 giờ")}
          className="h-8 text-xs"
        />
      </div>
      {touched && problem && (
        <p className="text-xs text-red-600 dark:text-red-400">{problem}</p>
      )}
      <div className="flex justify-end gap-2">
        <Button
          type="button"
          size="sm"
          variant="ghost"
          className="h-7"
          onClick={onClose}
        >
          {i18n("Hủy")}
        </Button>
        <Button type="submit" size="sm" className="h-7" disabled={save.isPending}>
          {occasion ? i18n("Lưu") : i18n("Thêm dịp")}
        </Button>
      </div>
    </form>
  );
}

/** Mục "Dịp chăm sóc" trên thẻ chăm sóc: dịp của khách đang xem và, với công ty, của các đầu mối */
export function OccasionsSection({
  card,
  customerId,
  canEdit,
  leadDays,
}: {
  card: CareCard;
  customerId: string;
  canEdit: boolean;
  leadDays: CareSettings["occasion_lead_days"] | undefined;
}) {
  const { tx: i18n } = useLocale();
  const remove = useDeleteOccasion();
  const [editing, setEditing] = useState<string | "new" | null>(null);
  const [confirming, setConfirming] = useState<string | null>(null);
  const occasions = card.occasions ?? [];
  const mine = occasions.filter((item) => item.customer_id === customerId);
  // Loại mỗi khách chỉ có một thì không cho thêm lần nữa; công ty không có sinh nhật
  const kinds = (
    [
      "birthday",
      "founding_day",
      "customer_since",
      "contract_end",
      "custom",
    ] as OccasionKind[]
  ).filter(
    (kind) =>
      !(kind === "birthday" && card.self.kind === "company") &&
      !(kind === "founding_day" && card.self.kind !== "company") &&
      !(YEARLY.includes(kind) && mine.some((item) => item.kind === kind)),
  );

  return (
    <div className="space-y-2 border-t pt-3">
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 text-xs font-medium">
          <CalendarHeart className="text-muted-foreground size-3.5" />
          {i18n("Dịp chăm sóc")}
        </span>
        {canEdit && editing !== "new" && kinds.length > 0 && (
          <Button
            type="button"
            size="sm"
            variant="ghost"
            className="h-7 gap-1 px-2 text-xs"
            onClick={() => setEditing("new")}
          >
            <Plus className="size-3.5" /> {i18n("Thêm dịp")}
          </Button>
        )}
      </div>

      {occasions.length === 0 && editing !== "new" && (
        <p className="text-muted-foreground text-xs">
          {i18n("Chưa có dịp nào. Thêm sinh nhật, ngày hết hạn hợp đồng hoặc một ngày đáng nhớ để nhóm phụ trách được nhắc trước và liên hệ có lý do.")}
        </p>
      )}

      {occasions.length > 0 && (
        <ul className="space-y-2">
          {occasions.map((occasion) =>
            editing === occasion.id ? (
              <li key={occasion.id}>
                <OccasionForm
                  customerId={customerId}
                  occasion={occasion}
                  kinds={[occasion.kind]}
                  leadDays={leadDays}
                  onClose={() => setEditing(null)}
                />
              </li>
            ) : (
              <li key={occasion.id} className="group flex items-start gap-2">
                <OccasionIcon
                  kind={occasion.kind}
                  className="text-muted-foreground mt-0.5 size-4 shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-1.5 text-sm">
                    <span className="font-medium">{occasion.name}</span>
                    <span className="text-muted-foreground tabular-nums">
                      {occasionDay(occasion)}
                    </span>
                  </div>
                  <div className="text-muted-foreground text-xs">
                    {[
                      occasion.person &&
                      occasion.customer_id !== customerId ? (
                        <Link
                          key="person"
                          href={`/customers/${occasion.person.id}`}
                          className="hover:underline"
                        >
                          {occasion.person.name}
                        </Link>
                      ) : null,
                      occasion.days_left === null ? (
                        "đã qua"
                      ) : (
                        <span
                          key="left"
                          className={cn(
                            occasion.days_left <= 3 &&
                              "font-medium text-pink-700 dark:text-pink-300",
                          )}
                        >
                          {daysLeftText(occasion.days_left)}
                        </span>
                      ),
                      occasion.milestone,
                      occasion.days_left !== null &&
                        i18n("nhắc trước {days} ngày", { days: asText(occasion.effective_remind_days) }),
                    ]
                      .filter(Boolean)
                      .map((part, index) => (
                        <span key={index}>
                          {index > 0 && " · "}
                          {part}
                        </span>
                      ))}
                  </div>
                  {occasion.note && (
                    <p className="text-muted-foreground mt-0.5 text-xs italic">
                      {occasion.note}
                    </p>
                  )}
                  {confirming === occasion.id && (
                    <div className="mt-1 flex items-center gap-2 text-xs">
                      <span>{i18n("Xóa dịp này? Việc đang mở của dịp sẽ bị hủy.")}</span>
                      <button
                        type="button"
                        className="font-medium text-red-600 hover:underline disabled:opacity-50 dark:text-red-400"
                        disabled={remove.isPending}
                        onClick={() =>
                          remove.mutate(occasion.id, {
                            onSuccess: () => setConfirming(null),
                          })
                        }
                      >
                        {i18n("Xóa")}
                      </button>
                      <button
                        type="button"
                        className="text-muted-foreground hover:underline"
                        onClick={() => setConfirming(null)}
                      >
                        {i18n("Thôi")}
                      </button>
                    </div>
                  )}
                </div>
                {canEdit && confirming !== occasion.id && (
                  <div className="flex shrink-0 gap-0.5 opacity-60 transition-opacity group-hover:opacity-100">
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      className="size-7"
                      aria-label={i18n("Sửa {name}", { name: asText(occasion.name) })}
                      onClick={() => setEditing(occasion.id)}
                    >
                      <Pencil className="size-3.5" />
                    </Button>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      className="size-7"
                      aria-label={i18n("Xóa {name}", { name: asText(occasion.name) })}
                      onClick={() => setConfirming(occasion.id)}
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>
                )}
              </li>
            ),
          )}
        </ul>
      )}

      {editing === "new" && kinds.length > 0 && (
        <OccasionForm
          customerId={customerId}
          occasion={null}
          kinds={kinds}
          leadDays={leadDays}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  );
}
