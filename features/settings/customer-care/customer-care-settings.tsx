"use client";



import { asText } from "@/lib/i18n/translate";
import { useLocale } from "@/contexts/locale-context";
import { Plus, Trash2 } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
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
import { Switch } from "@/components/ui/switch";
import {
  useCareGroups,
  useHealthRules,
  usePreviewHealthRules,
  useResetHealthRules,
  useSaveHealthRules,
  useCareRules,
  useCareSettings,
  useCreateCareRule,
  useDeleteCareRule,
  useUpdateCareGroup,
  useUpdateCareRule,
  useUpdateCareSettings,
} from "@/hooks/customer-care/use-customer-care";
import { useGetTags } from "@/hooks/tag/use-tag-ticket";
import { useTaskAssignees } from "@/hooks/work-task/use-work-tasks";
import { cn } from "@/lib/utils";
import type {
  CareGroup,
  CareRule,
  CustomerMode,
  HealthPreview,
  HealthRule,
  HealthSignal,
  OccasionKind,
} from "@/services/customer-care/service";

const NONE = "__none";
const DEFAULT_RULE = "__default";

function Section({
  title,
  desc,
  children,
}: {
  title: string;
  desc: string;
  children: ReactNode;
}) {
  const { tx: i18n } = useLocale();
  return (
    <section className="space-y-3">
      <div>
        <h4 className="text-sm font-semibold">{i18n(title)}</h4>
        <p className="text-muted-foreground text-sm">{i18n(desc)}</p>
      </div>
      {children}
    </section>
  );
}

const MODES: { value: CustomerMode; label: string; hint: string }[] = [
  {
    value: "b2c",
    label: "Khách lẻ",
    hint: "Mỗi khách là một người. Nhóm phụ trách và hạn chăm sóc gắn với từng người.",
  },
  {
    value: "b2b",
    label: "Khách là công ty",
    hint: "Một công ty có nhiều đầu mối liên hệ. Nhóm phụ trách và hạn chăm sóc gắn với công ty, ai trong công ty nhắn đến cũng tính là công ty đã liên hệ.",
  },
];

function ModeSection() {
  const { tx: i18n } = useLocale();
  const { data: settings, isLoading } = useCareSettings();
  const update = useUpdateCareSettings();
  if (isLoading || !settings) return <Skeleton className="h-28 w-full" />;
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {MODES.map((mode) => {
        const active = settings.customer_mode === mode.value;
        return (
          <button
            key={mode.value}
            type="button"
            disabled={update.isPending || active}
            onClick={() => update.mutate({ customer_mode: mode.value })}
            aria-pressed={active}
            className={cn(
              "rounded-lg border p-3 text-left transition-colors",
              active
                ? "border-primary bg-primary/5"
                : "hover:bg-muted/50 disabled:opacity-60",
            )}
          >
            <div className="flex items-center gap-2 text-sm font-medium">
              {i18n(mode.label)}
              {active && (
                <Badge variant="secondary" className="text-[11px]">
                  {i18n("Đang dùng")}
                </Badge>
              )}
            </div>
            <p className="text-muted-foreground mt-1 text-xs">{i18n(mode.hint)}</p>
          </button>
        );
      })}
    </div>
  );
}

function RuleRow({ rule }: { rule: CareRule }) {
  const { tx: i18n } = useLocale();
  const update = useUpdateCareRule();
  const remove = useDeleteCareRule();
  const [days, setDays] = useState(String(rule.interval_days));
  useEffect(() => setDays(String(rule.interval_days)), [rule.interval_days]);
  const parsed = Number(days);
  const valid = Number.isInteger(parsed) && parsed >= 1 && parsed <= 3650;
  const busy = update.isPending || remove.isPending;
  return (
    <li className="flex flex-wrap items-center gap-3 px-3 py-2.5">
      <div className="min-w-0 flex-1">
        <div className="truncate text-sm font-medium">{rule.name}</div>
        <div className="text-muted-foreground text-xs">
          {rule.is_default
            ? i18n("Áp cho mọi khách")
            : i18n("Áp cho khách có tag {v0}", { v0: asText(rule.tag?.name ?? "") })}
        </div>
      </div>
      <div className="flex items-center gap-2 text-sm">
        <span className="text-muted-foreground text-xs">{i18n("Liên hệ lại sau")}</span>
        <Input
          type="number"
          min={1}
          max={3650}
          value={days}
          onChange={(event) => setDays(event.target.value)}
          className="h-8 w-20 text-right"
          aria-label={i18n("Số ngày của quy tắc {name}", { name: asText(rule.name) })}
        />
        <span className="text-muted-foreground text-xs">{i18n("ngày")}</span>
        {valid && parsed !== rule.interval_days && (
          <Button
            type="button"
            size="sm"
            className="h-8"
            disabled={busy}
            onClick={() =>
              update.mutate({ id: rule.id, payload: { interval_days: parsed } })
            }
          >
            {i18n("Lưu")}
          </Button>
        )}
      </div>
      <Switch
        checked={rule.is_active}
        disabled={busy}
        onCheckedChange={(checked) =>
          update.mutate({ id: rule.id, payload: { is_active: checked } })
        }
        aria-label={i18n("Bật quy tắc {name}", { name: asText(rule.name) })}
      />
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="size-8"
        disabled={busy}
        onClick={() => remove.mutate(rule.id)}
        aria-label={i18n("Xóa quy tắc {name}", { name: asText(rule.name) })}
      >
        <Trash2 className="size-4" />
      </Button>
    </li>
  );
}

function RulesSection() {
  const { tx: i18n } = useLocale();
  const { data: rules = [], isLoading } = useCareRules();
  const { data: tagData } = useGetTags({ tag_type: "customer" });
  const create = useCreateCareRule();
  const [target, setTarget] = useState(DEFAULT_RULE);
  const [days, setDays] = useState("30");
  const tags = tagData?.data.tags ?? [];
  const usedTags = new Set(rules.map((rule) => rule.tag?.id).filter(Boolean));
  const hasDefault = rules.some((rule) => rule.is_default);
  const freeTags = tags.filter((tag) => !usedTags.has(tag.id));
  const parsed = Number(days);
  const valid = Number.isInteger(parsed) && parsed >= 1 && parsed <= 3650;
  const targetTaken = target === DEFAULT_RULE && hasDefault;

  // Quy tắc mặc định đã có thì gợi ý luôn tag đầu tiên còn trống
  useEffect(() => {
    if (target === DEFAULT_RULE && hasDefault && freeTags.length > 0)
      setTarget(freeTags[0].id);
  }, [target, hasDefault, freeTags]);

  if (isLoading) return <Skeleton className="h-24 w-full" />;
  return (
    <div className="space-y-3">
      {rules.length === 0 ? (
        <p className="text-muted-foreground rounded-lg border border-dashed p-4 text-sm">
          {i18n("Chưa có quy tắc nào, nên chưa khách nào có hạn chăm sóc. Thêm một quy tắc mặc định để bắt đầu.")}
        </p>
      ) : (
        <ul className="divide-y rounded-lg border">
          {rules.map((rule) => (
            <RuleRow key={rule.id} rule={rule} />
          ))}
        </ul>
      )}
      {(!hasDefault || freeTags.length > 0) && (
        <div className="flex flex-wrap items-end gap-2">
          <div className="space-y-1">
            <Label className="text-xs">{i18n("Áp cho")}</Label>
            <Select value={target} onValueChange={setTarget}>
              <SelectTrigger className="h-9 w-52">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {!hasDefault && (
                  <SelectItem value={DEFAULT_RULE}>
                    {i18n("Mọi khách (mặc định)")}
                  </SelectItem>
                )}
                {freeTags.map((tag) => (
                  <SelectItem key={tag.id} value={tag.id}>
                    {i18n("Khách có tag")} {tag.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label className="text-xs">{i18n("Liên hệ lại sau (ngày)")}</Label>
            <Input
              type="number"
              min={1}
              max={3650}
              value={days}
              onChange={(event) => setDays(event.target.value)}
              className="h-9 w-28"
            />
          </div>
          <Button
            type="button"
            disabled={!valid || targetTaken || create.isPending}
            onClick={() => {
              const tag = tags.find((item) => item.id === target);
              create.mutate({
                name: tag ? `Khách ${tag.name}` : "Mặc định",
                interval_days: parsed,
                tag_id: tag ? tag.id : null,
              });
            }}
          >
            <Plus className="size-4" /> {i18n("Thêm quy tắc")}
          </Button>
        </div>
      )}
      <p className="text-muted-foreground text-xs">
        {i18n("Khách khớp nhiều quy tắc thì lấy khoảng ngắn nhất. Mỗi lần đổi quy tắc, hạn của khách được tính lại, trừ khách đang có ngày do nhân viên tự hẹn.")}
      </p>
    </div>
  );
}

function PersonSelect({
  value,
  exclude,
  onChange,
  disabled,
  label,
}: {
  value: string | null;
  exclude: string | null;
  onChange: (value: string | null) => void;
  disabled: boolean;
  label: string;
}) {
  const { tx: i18n } = useLocale();
  const { data: people = [] } = useTaskAssignees();
  return (
    <Select
      value={value ?? NONE}
      disabled={disabled}
      onValueChange={(next) => onChange(next === NONE ? null : next)}
    >
      <SelectTrigger className="h-8 w-44 text-xs" aria-label={i18n(label)}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={NONE}>{i18n("Chưa chọn")}</SelectItem>
        {people
          .filter((person) => person.id !== exclude)
          .map((person) => (
            <SelectItem key={person.id} value={person.id}>
              {person.name}
            </SelectItem>
          ))}
      </SelectContent>
    </Select>
  );
}

function GroupRow({ group }: { group: CareGroup }) {
  const { tx: i18n } = useLocale();
  const update = useUpdateCareGroup();
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2 px-3 py-2.5">
      <div className="min-w-0 flex-1">
        <div className="truncate text-sm font-medium">{group.name}</div>
        <div className="text-muted-foreground text-xs">
          {group.member_count} {i18n("thành viên ·")} {group.customer_count} {i18n("khách")}
          {group.waiting_tasks > 0 &&
            i18n(" · {waiting_tasks} việc chờ nhận", { waiting_tasks: asText(group.waiting_tasks) })}
          {group.overdue_customers > 0 &&
            i18n(" · {overdue_customers} khách quá hạn", { overdue_customers: asText(group.overdue_customers) })}
          {group.risk_customers > 0 && i18n(" · {risk_customers} rủi ro", { risk_customers: asText(group.risk_customers) })}
        </div>
      </div>
      <div className="flex items-center gap-2">
        <span className="text-muted-foreground text-xs">{i18n("Trưởng nhóm")}</span>
        <PersonSelect
          label={i18n("Trưởng nhóm của {name}", { name: asText(group.name) })}
          value={group.leader?.id ?? null}
          exclude={group.deputy?.id ?? null}
          disabled={update.isPending}
          onChange={(leader_id) =>
            update.mutate({ id: group.id, payload: { leader_id } })
          }
        />
      </div>
      <div className="flex items-center gap-2">
        <span className="text-muted-foreground text-xs">{i18n("Phó nhóm")}</span>
        <PersonSelect
          label={i18n("Phó nhóm của {name}", { name: asText(group.name) })}
          value={group.deputy?.id ?? null}
          exclude={group.leader?.id ?? null}
          disabled={update.isPending}
          onChange={(deputy_id) =>
            update.mutate({ id: group.id, payload: { deputy_id } })
          }
        />
      </div>
    </li>
  );
}

function GroupsSection() {
  const { tx: i18n } = useLocale();
  const { data: groups = [], isLoading } = useCareGroups();
  if (isLoading) return <Skeleton className="h-24 w-full" />;
  if (groups.length === 0)
    return (
      <p className="text-muted-foreground rounded-lg border border-dashed p-4 text-sm">
        {i18n("Doanh nghiệp chưa có nhóm nào. Tạo nhóm và thêm thành viên trong mục Phòng ban, rồi quay lại đây đặt trưởng nhóm.")}
      </p>
    );
  return (
    <ul className="divide-y rounded-lg border">
      {groups.map((group) => (
        <GroupRow key={group.id} group={group} />
      ))}
    </ul>
  );
}

const LEVELS: { value: HealthRule["level"]; label: string }[] = [
  { value: "attention", label: "Cần chú ý" },
  { value: "risk", label: "Rủi ro" },
];
const ANY_SEGMENT = "__any";

function signalLabel(signals: HealthSignal[], key: string) {
  return signals.find((signal) => signal.key === key)?.label ?? key;
}

function thresholdHint(signals: HealthSignal[], key: string) {
  const signal = signals.find((item) => item.key === key);
  if (!signal) return { before: "", after: "" };
  return {
    before: signal.recent ? "trong vòng" : "từ",
    after: signal.unit,
  };
}

function HealthRulesSection() {
  const { tx: i18n } = useLocale();
  const { data, isLoading } = useHealthRules();
  const { data: tagData } = useGetTags({ tag_type: "customer" });
  const preview = usePreviewHealthRules();
  const save = useSaveHealthRules();
  const reset = useResetHealthRules();
  const [draft, setDraft] = useState<HealthRule[] | null>(null);
  const [dirty, setDirty] = useState(false);
  const [result, setResult] = useState<HealthPreview | null>(null);
  const [signal, setSignal] = useState("");
  const [threshold, setThreshold] = useState("30");
  const [level, setLevel] = useState<HealthRule["level"]>("attention");
  const [segment, setSegment] = useState(ANY_SEGMENT);
  const tags = tagData?.data.tags ?? [];

  // Nạp từ máy chủ khi chưa có chỉnh sửa dở
  useEffect(() => {
    if (data && !dirty) setDraft(data.rules);
  }, [data, dirty]);
  useEffect(() => {
    if (data && !signal && data.signals.length > 0) setSignal(data.signals[0].key);
  }, [data, signal]);

  if (isLoading || !data || !draft) return <Skeleton className="h-32 w-full" />;

  const change = (next: HealthRule[]) => {
    setDraft(next);
    setDirty(true);
    setResult(null);
  };
  const patch = (index: number, changes: Partial<HealthRule>) =>
    change(draft.map((rule, i) => (i === index ? { ...rule, ...changes } : rule)));
  const parsed = Number(threshold);
  const validNew = Number.isInteger(parsed) && parsed >= 1 && parsed <= 3650 && signal;
  const busy = save.isPending || reset.isPending;

  return (
    <div className="space-y-3">
      {!data.customized && !dirty && (
        <p className="text-muted-foreground rounded-lg border border-dashed p-3 text-xs">
          {i18n("Đang dùng bộ quy tắc mặc định theo kiểu khách hàng của doanh nghiệp. Sửa bất kỳ dòng nào rồi lưu để chuyển sang bộ riêng.")}
        </p>
      )}
      {draft.length === 0 ? (
        <p className="text-muted-foreground rounded-lg border border-dashed p-4 text-sm">
          {i18n("Chưa có quy tắc nào nên mọi khách đều ở mức Ổn. Thêm quy tắc bên dưới.")}
        </p>
      ) : (
        <ul className="divide-y rounded-lg border">
          {draft.map((rule, index) => (
            <li
              key={rule.id ?? `${rule.signal}-${index}`}
              className="flex flex-wrap items-center gap-x-3 gap-y-2 px-3 py-2.5"
            >
              <div className="min-w-0 flex-1 basis-56">
                <div className="truncate text-sm font-medium">
                  {signalLabel(data.signals, rule.signal)}
                </div>
                <div className="text-muted-foreground text-xs">
                  {rule.tag_id
                    ? i18n("Chỉ khách có tag {v0}", { v0: asText(rule.tag_name ?? tags.find((tag) => tag.id === rule.tag_id)?.name ?? "") })
                    : i18n("Mọi khách")}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-muted-foreground text-xs">
                  {thresholdHint(data.signals, rule.signal).before}
                </span>
                <Input
                  type="number"
                  min={1}
                  max={3650}
                  value={rule.threshold}
                  onChange={(event) =>
                    patch(index, { threshold: Number(event.target.value) || 1 })
                  }
                  className="h-8 w-20 text-right"
                  aria-label={i18n("Ngưỡng của quy tắc {v0}", { v0: asText(signalLabel(data.signals, rule.signal)) })}
                />
                <span className="text-muted-foreground text-xs">
                  {thresholdHint(data.signals, rule.signal).after}
                </span>
              </div>
              <Select
                value={rule.level}
                onValueChange={(value) =>
                  patch(index, { level: value as HealthRule["level"] })
                }
              >
                <SelectTrigger
                  className={cn(
                    "h-8 w-32 text-xs",
                    rule.level === "risk" && "text-red-600",
                  )}
                  aria-label={i18n("Mức kết quả")}
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {LEVELS.map((item) => (
                    <SelectItem key={item.value} value={item.value}>
                      {i18n(item.label)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Switch
                checked={rule.active}
                onCheckedChange={(checked) => patch(index, { active: checked })}
                aria-label={i18n("Bật quy tắc")}
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-8"
                onClick={() => change(draft.filter((_, i) => i !== index))}
                aria-label={i18n("Xóa quy tắc")}
              >
                <Trash2 className="size-4" />
              </Button>
            </li>
          ))}
        </ul>
      )}

      <div className="flex flex-wrap items-end gap-2">
        <div className="space-y-1">
          <Label className="text-xs">{i18n("Tín hiệu")}</Label>
          <Select value={signal} onValueChange={setSignal}>
            <SelectTrigger className="h-9 w-72">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {data.signals.map((item) => (
                <SelectItem key={item.key} value={item.key}>
                  {i18n(item.label)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1">
          <Label className="text-xs">{i18n("Ngưỡng")}</Label>
          <Input
            type="number"
            min={1}
            max={3650}
            value={threshold}
            onChange={(event) => setThreshold(event.target.value)}
            className="h-9 w-24"
          />
        </div>
        <div className="space-y-1">
          <Label className="text-xs">{i18n("Mức")}</Label>
          <Select value={level} onValueChange={(v) => setLevel(v as HealthRule["level"])}>
            <SelectTrigger className="h-9 w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {LEVELS.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {i18n(item.label)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1">
          <Label className="text-xs">{i18n("Áp cho")}</Label>
          <Select value={segment} onValueChange={setSegment}>
            <SelectTrigger className="h-9 w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ANY_SEGMENT}>{i18n("Mọi khách")}</SelectItem>
              {tags.map((tag) => (
                <SelectItem key={tag.id} value={tag.id}>
                  {i18n("Khách có tag")} {tag.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <Button
          type="button"
          variant="outline"
          disabled={!validNew}
          onClick={() =>
            change([
              ...draft,
              {
                signal,
                threshold: parsed,
                level,
                tag_id: segment === ANY_SEGMENT ? null : segment,
                active: true,
              },
            ])
          }
        >
          <Plus className="size-4" /> {i18n("Thêm quy tắc")}
        </Button>
      </div>

      <div className="flex flex-wrap items-center gap-2 border-t pt-3">
        <Button
          type="button"
          variant="outline"
          disabled={preview.isPending}
          onClick={() =>
            preview.mutate(draft, { onSuccess: (value) => setResult(value) })
          }
        >
          {i18n("Xem thử")}
        </Button>
        <Button
          type="button"
          disabled={!dirty || busy}
          onClick={() =>
            save.mutate(draft, {
              onSuccess: () => {
                setDirty(false);
                setResult(null);
              },
            })
          }
        >
          {i18n("Lưu quy tắc")}
        </Button>
        {(data.customized || dirty) && (
          <Button
            type="button"
            variant="ghost"
            disabled={busy}
            onClick={() => {
              if (!window.confirm("Bỏ các quy tắc đã chỉnh và dùng bộ mặc định?"))
                return;
              reset.mutate(undefined, {
                onSuccess: () => {
                  setDirty(false);
                  setResult(null);
                },
              });
            }}
          >
            {i18n("Về bộ mặc định")}
          </Button>
        )}
        {dirty && (
          <span className="text-muted-foreground text-xs">
            {i18n("Có thay đổi chưa lưu")}
          </span>
        )}
      </div>

      {result && (
        <div className="bg-muted/40 space-y-2 rounded-lg border p-3 text-sm">
          <div className="flex flex-wrap gap-x-5 gap-y-1">
            <span>
              <b className="text-red-600">{result.counts.risk}</b> {i18n("rủi ro")}
            </span>
            <span>
              <b className="text-amber-600">{result.counts.attention}</b> {i18n("cần chú ý")}
            </span>
            <span>
              <b>{result.counts.ok}</b> {i18n("ổn")}
            </span>
          </div>
          <p className="text-muted-foreground text-xs">
            {i18n("So với hiện tại:")} {result.to_worse} {i18n("khách xấu đi,")} {result.to_better}{" "}
            {i18n("khách tốt lên.")}
            {result.sampled &&
              i18n(" Chỉ xem thử trên {v0} khách đầu tiên trong tổng {total}.", { v0: asText(result.counts.risk + result.counts.attention + result.counts.ok), total: asText(result.total) })}{" "}
            {i18n("Lưu quy tắc không gửi cảnh báo hàng loạt: chỉ khách chuyển sang rủi ro sau đó mới báo trưởng nhóm.")}
          </p>
          {result.examples.length > 0 && (
            <ul className="space-y-0.5 text-xs">
              {result.examples.map((example) => (
                <li key={example.id}>
                  <span className="font-medium">{example.name}</span>
                  <span className="text-muted-foreground">
                    {" "}
                    · {example.reasons.join("; ")}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

function ToggleRow({
  title,
  desc,
  checked,
  disabled,
  onChange,
}: {
  title: string;
  desc: string;
  checked: boolean;
  disabled: boolean;
  onChange: (checked: boolean) => void;
}) {
  const { tx: i18n } = useLocale();
  return (
    <div className="flex items-start justify-between gap-4 px-3 py-3">
      <div className="min-w-0">
        <div className="text-sm font-medium">{i18n(title)}</div>
        <p className="text-muted-foreground mt-0.5 text-xs">{i18n(desc)}</p>
      </div>
      <Switch
        checked={checked}
        disabled={disabled}
        onCheckedChange={onChange}
        aria-label={i18n(title)}
      />
    </div>
  );
}

function AccessSection() {
  const { tx: i18n } = useLocale();
  const { data: settings, isLoading } = useCareSettings();
  const update = useUpdateCareSettings();
  if (isLoading || !settings) return <Skeleton className="h-24 w-full" />;
  return (
    <div className="divide-y rounded-lg border">
      <ToggleRow
        title={i18n("Nhân viên chỉ thấy khách và việc của nhóm mình")}
        desc="Khách của nhóm khác coi như không tồn tại (danh sách, tìm kiếm, hồ sơ). Khách chưa có nhóm ai cũng thấy để còn nhận về chăm sóc. Việc thì thấy việc của nhóm mình, của đồng đội, được giao cho mình hoặc do mình tạo. Quản trị viên luôn thấy tất cả. Chưa áp dụng cho ticket, cuộc gọi và hội thoại."
        checked={settings.restrict_to_group}
        disabled={update.isPending}
        onChange={(checked) => update.mutate({ restrict_to_group: checked })}
      />
      <ToggleRow
        title={i18n("Chat tự giao ưu tiên nhóm phụ trách")}
        desc="Khi chia chat theo hàng đợi hoặc ca trực, chat của khách đã có nhóm phụ trách được giao cho thành viên sẵn sàng của nhóm đó trước. Nhóm không ai sẵn sàng thì giao như thường, chat không bị kẹt."
        checked={settings.chat_prefer_owner_group}
        disabled={update.isPending}
        onChange={(checked) =>
          update.mutate({ chat_prefer_owner_group: checked })
        }
      />
    </div>
  );
}

function ThresholdSection() {
  const { tx: i18n } = useLocale();
  const { data: settings, isLoading } = useCareSettings();
  const update = useUpdateCareSettings();
  const [alertMinutes, setAlertMinutes] = useState("");
  const [dueHours, setDueHours] = useState("");
  useEffect(() => {
    if (!settings) return;
    setAlertMinutes(String(settings.unclaimed_alert_minutes));
    setDueHours(String(Math.round(settings.task_due_minutes / 60)));
  }, [settings]);
  if (isLoading || !settings) return <Skeleton className="h-16 w-full" />;
  const minutes = Number(alertMinutes);
  const hours = Number(dueHours);
  const valid =
    Number.isInteger(minutes) &&
    minutes >= 5 &&
    minutes <= 10080 &&
    Number.isInteger(hours) &&
    hours >= 1 &&
    hours <= 168;
  const changed =
    minutes !== settings.unclaimed_alert_minutes ||
    hours * 60 !== settings.task_due_minutes;
  return (
    <div className="flex flex-wrap items-end gap-3">
      <div className="space-y-1">
        <Label className="text-xs">
          {i18n("Báo trưởng nhóm khi việc chưa ai nhận sau (phút)")}
        </Label>
        <Input
          type="number"
          min={5}
          max={10080}
          value={alertMinutes}
          onChange={(event) => setAlertMinutes(event.target.value)}
          className="h-9 w-32"
        />
      </div>
      <div className="space-y-1">
        <Label className="text-xs">
          {i18n("Hạn của việc chăm sóc (giờ làm việc)")}
        </Label>
        <Input
          type="number"
          min={1}
          max={168}
          value={dueHours}
          onChange={(event) => setDueHours(event.target.value)}
          className="h-9 w-32"
        />
      </div>
      <Button
        type="button"
        disabled={!valid || !changed || update.isPending}
        onClick={() =>
          update.mutate({
            unclaimed_alert_minutes: minutes,
            task_due_minutes: hours * 60,
          })
        }
      >
        {i18n("Lưu")}
      </Button>
    </div>
  );
}

const OCCASION_KINDS: { key: OccasionKind; label: string; hint: string }[] = [
  { key: "birthday", label: "Sinh nhật", hint: "Của khách lẻ hoặc từng đầu mối" },
  { key: "founding_day", label: "Ngày thành lập", hint: "Của công ty" },
  {
    key: "customer_since",
    label: "Ngày thành khách hàng",
    hint: "Kỷ niệm số năm đồng hành",
  },
  {
    key: "contract_end",
    label: "Hết hạn hợp đồng",
    hint: "Cần thời gian để trao đổi gia hạn",
  },
  { key: "custom", label: "Dịp khác", hint: "Ngày nhân viên tự đặt cho khách" },
];

function OccasionSection() {
  const { tx: i18n } = useLocale();
  const { data: settings, isLoading } = useCareSettings();
  const update = useUpdateCareSettings();
  const [lead, setLead] = useState<Record<string, string>>({});
  const [quiet, setQuiet] = useState("");
  useEffect(() => {
    if (!settings) return;
    setLead(
      Object.fromEntries(
        Object.entries(settings.occasion_lead_days).map(([kind, days]) => [
          kind,
          String(days),
        ]),
      ),
    );
    setQuiet(String(settings.occasion_quiet_days));
  }, [settings]);
  if (isLoading || !settings) return <Skeleton className="h-40 w-full" />;
  const inRange = (value: string, max: number) =>
    value !== "" &&
    Number.isInteger(Number(value)) &&
    Number(value) >= 0 &&
    Number(value) <= max;
  const valid =
    OCCASION_KINDS.every((kind) => inRange(lead[kind.key] ?? "", 90)) &&
    inRange(quiet, 60);
  const changed =
    OCCASION_KINDS.some(
      (kind) => Number(lead[kind.key]) !== settings.occasion_lead_days[kind.key],
    ) || Number(quiet) !== settings.occasion_quiet_days;
  return (
    <div className="space-y-3">
      <div className="divide-y rounded-lg border">
        {OCCASION_KINDS.map((kind) => (
          <div
            key={kind.key}
            className="flex items-center justify-between gap-4 px-3 py-2.5"
          >
            <div className="min-w-0">
              <div className="text-sm font-medium">{i18n(kind.label)}</div>
              <p className="text-muted-foreground text-xs">{i18n(kind.hint)}</p>
            </div>
            <div className="flex shrink-0 items-center gap-2 text-xs">
              <span className="text-muted-foreground">{i18n("Tạo việc trước")}</span>
              <Input
                type="number"
                min={0}
                max={90}
                value={lead[kind.key] ?? ""}
                onChange={(event) =>
                  setLead((current) => ({
                    ...current,
                    [kind.key]: event.target.value,
                  }))
                }
                className="h-8 w-20"
                aria-label={i18n("Số ngày tạo việc trước {label}", { label: asText(kind.label) })}
              />
              <span className="text-muted-foreground">{i18n("ngày")}</span>
            </div>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap items-end gap-3">
        <div className="space-y-1">
          <Label className="text-xs">
            {i18n("Việc định kỳ nhường khi sắp có dịp trong (ngày, 0 là không nhường)")}
          </Label>
          <Input
            type="number"
            min={0}
            max={60}
            value={quiet}
            onChange={(event) => setQuiet(event.target.value)}
            className="h-9 w-32"
          />
        </div>
        <Button
          type="button"
          disabled={!valid || !changed || update.isPending}
          onClick={() =>
            update.mutate({
              occasion_lead_days: Object.fromEntries(
                OCCASION_KINDS.map((kind) => [kind.key, Number(lead[kind.key])]),
              ),
              occasion_quiet_days: Number(quiet),
            })
          }
        >
          {i18n("Lưu")}
        </Button>
      </div>
      <p className="text-muted-foreground text-xs">
        {i18n("Từng dịp có thể đặt số ngày riêng trong hồ sơ khách. Việc chúc mừng (sinh nhật, ngày thành lập, ngày thành khách hàng) quá ngày 7 hôm mà chưa làm thì tự hủy; việc hết hạn hợp đồng thì giữ tới khi xử lý.")}
      </p>
    </div>
  );
}

export function CustomerCareSettings() {
  const { tx: i18n } = useLocale();
  return (
    <div className="space-y-8">
      <Section
        title={i18n("Kiểu khách hàng")}
        desc="Chọn theo cách doanh nghiệp bán hàng. Đổi sang công ty không làm mất dữ liệu: hồ sơ hiện có trở thành đầu mối."
      >
        <ModeSection />
      </Section>
      <Section
        title={i18n("Quy tắc chăm sóc định kỳ")}
        desc="Khách quá số ngày này mà chưa ai liên hệ thì hệ thống tự tạo việc trong hàng chờ của nhóm phụ trách."
      >
        <RulesSection />
      </Section>
      <Section
        title={i18n("Dịp chăm sóc")}
        desc="Sinh nhật, ngày thành lập, hết hạn hợp đồng và các ngày đáng nhớ nhập trong hồ sơ khách. Tới gần ngày, hệ thống tạo việc cho nhóm phụ trách để lần liên hệ có lý do. Khách sắp có dịp thì việc định kỳ dời tới sau dịp, không liên hệ hai lần sát nhau; xong việc của dịp cũng tính là đã liên hệ."
      >
        <OccasionSection />
      </Section>
      <Section
        title={i18n("Tình trạng khách hàng")}
        desc="Khách được xếp Ổn, Cần chú ý hoặc Rủi ro theo các quy tắc dưới đây, kèm lý do đọc được. Quy tắc có tag chỉ áp cho khách mang tag đó, ví dụ ngưỡng chặt hơn cho khách VIP."
      >
        <HealthRulesSection />
      </Section>
      <Section
        title={i18n("Nhóm phụ trách")}
        desc="Trưởng nhóm được báo khi việc của nhóm chưa ai nhận và khi khách của nhóm đánh giá thấp. Phó nhóm nhận cùng thông báo."
      >
        <GroupsSection />
      </Section>
      <Section
        title={i18n("Quyền xem và chia chat")}
        desc="Giới hạn theo nhóm và cách chat tự giao nhắm tới nhóm phụ trách."
      >
        <AccessSection />
      </Section>
      <Section
        title={i18n("Ngưỡng")}
        desc="Thời gian chờ trước khi báo trưởng nhóm, và hạn xử lý của mỗi việc chăm sóc."
      >
        <ThresholdSection />
      </Section>
    </div>
  );
}
