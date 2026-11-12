"use client";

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
  return (
    <section className="space-y-3">
      <div>
        <h4 className="text-sm font-semibold">{title}</h4>
        <p className="text-muted-foreground text-sm">{desc}</p>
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
              {mode.label}
              {active && (
                <Badge variant="secondary" className="text-[11px]">
                  Đang dùng
                </Badge>
              )}
            </div>
            <p className="text-muted-foreground mt-1 text-xs">{mode.hint}</p>
          </button>
        );
      })}
    </div>
  );
}

function RuleRow({ rule }: { rule: CareRule }) {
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
            ? "Áp cho mọi khách"
            : `Áp cho khách có tag ${rule.tag?.name ?? ""}`}
        </div>
      </div>
      <div className="flex items-center gap-2 text-sm">
        <span className="text-muted-foreground text-xs">Liên hệ lại sau</span>
        <Input
          type="number"
          min={1}
          max={3650}
          value={days}
          onChange={(event) => setDays(event.target.value)}
          className="h-8 w-20 text-right"
          aria-label={`Số ngày của quy tắc ${rule.name}`}
        />
        <span className="text-muted-foreground text-xs">ngày</span>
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
            Lưu
          </Button>
        )}
      </div>
      <Switch
        checked={rule.is_active}
        disabled={busy}
        onCheckedChange={(checked) =>
          update.mutate({ id: rule.id, payload: { is_active: checked } })
        }
        aria-label={`Bật quy tắc ${rule.name}`}
      />
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="size-8"
        disabled={busy}
        onClick={() => remove.mutate(rule.id)}
        aria-label={`Xóa quy tắc ${rule.name}`}
      >
        <Trash2 className="size-4" />
      </Button>
    </li>
  );
}

function RulesSection() {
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
          Chưa có quy tắc nào, nên chưa khách nào có hạn chăm sóc. Thêm một quy
          tắc mặc định để bắt đầu.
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
            <Label className="text-xs">Áp cho</Label>
            <Select value={target} onValueChange={setTarget}>
              <SelectTrigger className="h-9 w-52">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {!hasDefault && (
                  <SelectItem value={DEFAULT_RULE}>
                    Mọi khách (mặc định)
                  </SelectItem>
                )}
                {freeTags.map((tag) => (
                  <SelectItem key={tag.id} value={tag.id}>
                    Khách có tag {tag.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Liên hệ lại sau (ngày)</Label>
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
            <Plus className="size-4" /> Thêm quy tắc
          </Button>
        </div>
      )}
      <p className="text-muted-foreground text-xs">
        Khách khớp nhiều quy tắc thì lấy khoảng ngắn nhất. Mỗi lần đổi quy tắc,
        hạn của khách được tính lại, trừ khách đang có ngày do nhân viên tự hẹn.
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
  const { data: people = [] } = useTaskAssignees();
  return (
    <Select
      value={value ?? NONE}
      disabled={disabled}
      onValueChange={(next) => onChange(next === NONE ? null : next)}
    >
      <SelectTrigger className="h-8 w-44 text-xs" aria-label={label}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={NONE}>Chưa chọn</SelectItem>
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
  const update = useUpdateCareGroup();
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2 px-3 py-2.5">
      <div className="min-w-0 flex-1">
        <div className="truncate text-sm font-medium">{group.name}</div>
        <div className="text-muted-foreground text-xs">
          {group.member_count} thành viên · {group.customer_count} khách
          {group.waiting_tasks > 0 &&
            ` · ${group.waiting_tasks} việc chờ nhận`}
        </div>
      </div>
      <div className="flex items-center gap-2">
        <span className="text-muted-foreground text-xs">Trưởng nhóm</span>
        <PersonSelect
          label={`Trưởng nhóm của ${group.name}`}
          value={group.leader?.id ?? null}
          exclude={group.deputy?.id ?? null}
          disabled={update.isPending}
          onChange={(leader_id) =>
            update.mutate({ id: group.id, payload: { leader_id } })
          }
        />
      </div>
      <div className="flex items-center gap-2">
        <span className="text-muted-foreground text-xs">Phó nhóm</span>
        <PersonSelect
          label={`Phó nhóm của ${group.name}`}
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
  const { data: groups = [], isLoading } = useCareGroups();
  if (isLoading) return <Skeleton className="h-24 w-full" />;
  if (groups.length === 0)
    return (
      <p className="text-muted-foreground rounded-lg border border-dashed p-4 text-sm">
        Doanh nghiệp chưa có nhóm nào. Tạo nhóm và thêm thành viên trong mục
        Phòng ban, rồi quay lại đây đặt trưởng nhóm.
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

function ThresholdSection() {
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
          Báo trưởng nhóm khi việc chưa ai nhận sau (phút)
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
          Hạn của việc chăm sóc (giờ làm việc)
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
        Lưu
      </Button>
    </div>
  );
}

export function CustomerCareSettings() {
  return (
    <div className="space-y-8">
      <Section
        title="Kiểu khách hàng"
        desc="Chọn theo cách doanh nghiệp bán hàng. Đổi sang công ty không làm mất dữ liệu: hồ sơ hiện có trở thành đầu mối."
      >
        <ModeSection />
      </Section>
      <Section
        title="Quy tắc chăm sóc định kỳ"
        desc="Khách quá số ngày này mà chưa ai liên hệ thì hệ thống tự tạo việc trong hàng chờ của nhóm phụ trách."
      >
        <RulesSection />
      </Section>
      <Section
        title="Nhóm phụ trách"
        desc="Trưởng nhóm được báo khi việc của nhóm chưa ai nhận và khi khách của nhóm đánh giá thấp. Phó nhóm nhận cùng thông báo."
      >
        <GroupsSection />
      </Section>
      <Section
        title="Ngưỡng"
        desc="Thời gian chờ trước khi báo trưởng nhóm, và hạn xử lý của mỗi việc chăm sóc."
      >
        <ThresholdSection />
      </Section>
    </div>
  );
}
