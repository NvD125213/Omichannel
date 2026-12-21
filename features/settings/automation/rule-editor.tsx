"use client";


import { useLocale } from "@/contexts/locale-context";
import { Plus, Trash2 } from "lucide-react";
import { useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  useListChatwootAgents,
  useListTenantInboxes,
  useListTenantLabels,
  useListTenantTeams,
} from "@/hooks/chatwoot/use-chatwoot";
import { extractItems } from "@/services/chatwoot/config-resources";
import {
  ACTIONS,
  CONDITIONS,
  actionDef,
  conditionDef,
  newAction,
  newCondition,
  type ActionRow,
  type ConditionRow,
  type Option,
  type OptionSource,
} from "./rule-schema";

export type SourceOptions = Record<OptionSource, Option[]>;

/** Lấy nhân viên, đội, kênh, nhãn của doanh nghiệp cho các ô chọn. Nhân viên và đội dùng UUID nội bộ. */
export function useSourceOptions(tenantId: string): SourceOptions {
  const agents = useListChatwootAgents(tenantId);
  const teams = useListTenantTeams(tenantId);
  const inboxes = useListTenantInboxes(tenantId);
  const labels = useListTenantLabels(tenantId);
  return useMemo(() => {
    const map = (res: any, value: (i: any) => unknown, label: (i: any) => unknown) =>
      extractItems<any>(res)
        .filter((i) => value(i) !== undefined && value(i) !== null)
        .map((i) => ({ value: String(value(i)), label: String(label(i) ?? value(i)) }));
    return {
      agent: map(agents.data, (i) => i.id, (i) => i.name ?? i.email),
      team: map(teams.data, (i) => i.id, (i) => i.name),
      inbox: map(inboxes.data, (i) => i.id, (i) => i.name),
      label: map(labels.data, (i) => i.title, (i) => i.title),
    };
  }, [agents.data, teams.data, inboxes.data, labels.data]);
}

function OptionSelect({
  value,
  options,
  onChange,
  placeholder,
}: {
  value: string;
  options: Option[];
  onChange: (value: string) => void;
  placeholder: string;
}) {
  const { tx: i18n } = useLocale();
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className="w-full">
        <SelectValue placeholder={i18n(placeholder)} />
      </SelectTrigger>
      <SelectContent>
        {options.length === 0 ? (
          <div className="text-muted-foreground px-2 py-1.5 text-sm">
            {i18n("Chưa có dữ liệu")}
          </div>
        ) : (
          options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {i18n(option.label)}
            </SelectItem>
          ))
        )}
      </SelectContent>
    </Select>
  );
}

export function ConditionEditor({
  rows,
  onChange,
  sources,
}: {
  rows: ConditionRow[];
  onChange: (rows: ConditionRow[]) => void;
  sources: SourceOptions;
}) {
  const { tx: i18n } = useLocale();
  const patch = (index: number, change: Partial<ConditionRow>) =>
    onChange(rows.map((row, i) => (i === index ? { ...row, ...change } : row)));

  return (
    <div className="space-y-2">
      {rows.map((row, index) => {
        const def = conditionDef(row.key) ?? CONDITIONS[0];
        const options = def.values ?? (def.source ? sources[def.source] : null);
        return (
          <div key={index} className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_8rem_1.4fr_auto]">
            <OptionSelect
              value={row.key}
              placeholder={i18n("Điều kiện")}
              options={CONDITIONS.map((c) => ({ value: c.key, label: c.label }))}
              onChange={(key) =>
                patch(index, {
                  key,
                  operator: conditionDef(key)?.operators[0].value ?? "equal_to",
                  values: [],
                })
              }
            />
            <OptionSelect
              value={row.operator}
              placeholder={i18n("So sánh")}
              options={def.operators}
              onChange={(operator) => patch(index, { operator })}
            />
            {options ? (
              <OptionSelect
                value={row.values[0] ?? ""}
                placeholder={i18n("Chọn giá trị")}
                options={options}
                onChange={(value) => patch(index, { values: [value] })}
              />
            ) : (
              <Input
                placeholder={i18n("Nhập nội dung")}
                value={row.values[0] ?? ""}
                onChange={(event) => patch(index, { values: [event.target.value] })}
              />
            )}
            <Button
              type="button"
              size="icon"
              variant="ghost"
              aria-label={i18n("Xóa điều kiện")}
              onClick={() => onChange(rows.filter((_, i) => i !== index))}
            >
              <Trash2 className="size-4" />
            </Button>
          </div>
        );
      })}
      <Button type="button" size="sm" variant="outline" onClick={() => onChange([...rows, newCondition()])}>
        <Plus className="size-4" /> {i18n("Thêm điều kiện")}
      </Button>
    </div>
  );
}

export function ActionEditor({
  rows,
  onChange,
  sources,
}: {
  rows: ActionRow[];
  onChange: (rows: ActionRow[]) => void;
  sources: SourceOptions;
}) {
  const { tx: i18n } = useLocale();
  const patch = (index: number, change: Partial<ActionRow>) =>
    onChange(rows.map((row, i) => (i === index ? { ...row, ...change } : row)));

  return (
    <div className="space-y-2">
      {rows.map((row, index) => {
        const def = actionDef(row.name) ?? ACTIONS[0];
        const options = def.values ?? (def.source ? sources[def.source] : []);
        return (
          <div key={index} className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_1.6fr_auto]">
            <OptionSelect
              value={row.name}
              placeholder={i18n("Hành động")}
              options={ACTIONS.map((a) => ({ value: a.name, label: a.label }))}
              onChange={(name) => patch(index, { name, params: [] })}
            />
            <div>
              {def.input === "select" && (
                <OptionSelect
                  value={row.params[0] ?? ""}
                  placeholder={i18n("Chọn")}
                  options={options}
                  onChange={(value) => patch(index, { params: [value] })}
                />
              )}
              {def.input === "labels" && (
                <div className="flex flex-wrap gap-1.5 rounded-md border p-2">
                  {options.length === 0 && (
                    <span className="text-muted-foreground text-sm">{i18n("Chưa có nhãn nào")}</span>
                  )}
                  {options.map((option) => {
                    const active = row.params.includes(option.value);
                    return (
                      <Button
                        key={option.value}
                        type="button"
                        size="sm"
                        variant={active ? "default" : "outline"}
                        className="h-7"
                        onClick={() =>
                          patch(index, {
                            params: active
                              ? row.params.filter((p) => p !== option.value)
                              : [...row.params, option.value],
                          })
                        }
                      >
                        {i18n(option.label)}
                      </Button>
                    );
                  })}
                </div>
              )}
              {def.input === "text" && (
                <Textarea
                  rows={2}
                  placeholder={i18n("Nội dung tin nhắn")}
                  value={row.params[0] ?? ""}
                  onChange={(event) => patch(index, { params: [event.target.value] })}
                />
              )}
              {def.input === "url" && (
                <Input
                  placeholder="https://..."
                  value={row.params[0] ?? ""}
                  onChange={(event) => patch(index, { params: [event.target.value] })}
                />
              )}
            </div>
            <Button
              type="button"
              size="icon"
              variant="ghost"
              aria-label={i18n("Xóa hành động")}
              disabled={rows.length <= 1}
              onClick={() => onChange(rows.filter((_, i) => i !== index))}
            >
              <Trash2 className="size-4" />
            </Button>
          </div>
        );
      })}
      <Button type="button" size="sm" variant="outline" onClick={() => onChange([...rows, newAction()])}>
        <Plus className="size-4" /> {i18n("Thêm hành động")}
      </Button>
    </div>
  );
}
