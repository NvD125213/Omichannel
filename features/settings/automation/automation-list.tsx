"use client";



import { asText } from "@/lib/i18n/translate";
import { useLocale } from "@/contexts/locale-context";
import { Pencil, Plus, Trash2, Workflow } from "lucide-react";
import { useState } from "react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { EmptyData } from "@/components/empty-data";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { SettingsGuide } from "@/components/settings-guide";
import { PERMISSIONS } from "@/constants/permission";
import { useAuth } from "@/contexts/auth-context";
import {
  useConfigItems,
  useCreateConfigItem,
  useDeleteConfigItem,
  useUpdateConfigItem,
} from "@/hooks/chatwoot/use-config-resources";
import { useMe } from "@/hooks/user/use-me";
import { ActionEditor, ConditionEditor, useSourceOptions, type SourceOptions } from "./rule-editor";
import {
  EVENTS,
  actionDef,
  conditionDef,
  isValidRows,
  newAction,
  rowsFromActions,
  rowsFromConditions,
  toActionsPayload,
  toConditionsPayload,
  type ActionRow,
  type ConditionRow,
} from "./rule-schema";

type Kind = "automation-rules" | "macros";

const COPY: Record<Kind, { noun: string; empty: string; hint: string }> = {
  "automation-rules": {
    noun: "quy tắc tự động",
    empty: "Chưa có quy tắc tự động",
    hint: "Tự giao việc, gắn nhãn hoặc trả lời khi có hội thoại hay tin nhắn thỏa điều kiện.",
  },
  macros: {
    noun: "macro",
    empty: "Chưa có macro",
    hint: "Chuỗi thao tác nhân viên bấm một lần trong hội thoại: giao việc, gắn nhãn, trả lời mẫu...",
  },
};

function describe(actions: ActionRow[], sources: SourceOptions) {
  return actions
    .map((a) => {
      const def = actionDef(a.name);
      const pool = def?.source ? sources[def.source] : (def?.values ?? []);
      const shown = a.params.map((p) => pool.find((o) => o.value === p)?.label ?? p).join(", ");
      return `${def?.label ?? a.name}${shown ? `: ${shown}` : ""}`;
    })
    .join(" → ");
}

function RuleDialog({
  kind,
  tenantId,
  item,
  sources,
  onClose,
}: {
  kind: Kind;
  tenantId: string;
  item: any | null;
  sources: SourceOptions;
  onClose: () => void;
}) {
  const { tx: i18n } = useLocale();
  const isRule = kind === "automation-rules";
  const [name, setName] = useState<string>(item?.name ?? "");
  const [description, setDescription] = useState<string>(item?.description ?? "");
  const [event, setEvent] = useState<string>(item?.event_name ?? EVENTS[0].value);
  const [visibility, setVisibility] = useState<string>(item?.visibility ?? "global");
  const [conditions, setConditions] = useState<ConditionRow[]>(rowsFromConditions(item?.conditions));
  const [actions, setActions] = useState<ActionRow[]>(
    item?.actions?.length ? rowsFromActions(item.actions) : [newAction()],
  );
  const create = useCreateConfigItem(tenantId, kind);
  const update = useUpdateConfigItem(tenantId, kind);
  const pending = create.isPending || update.isPending;
  const valid =
    name.trim().length > 0 &&
    isValidRows(actions) &&
    (!isRule || conditions.every((c) => c.values.some((v) => v.trim())));

  const submit = async () => {
    const payload: Record<string, unknown> = {
      name: name.trim(),
      actions: toActionsPayload(actions),
    };
    if (isRule) {
      payload.description = description.trim() || undefined;
      payload.event_name = event;
      payload.conditions = toConditionsPayload(conditions);
      if (!item) payload.active = true;
    } else {
      payload.visibility = visibility;
    }
    const res = item
      ? await update.mutateAsync({ id: item.id, payload })
      : await create.mutateAsync(payload);
    if (res.status_code < 400) onClose();
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>
            {item ? i18n("Sửa") : i18n("Thêm")} {COPY[kind].noun}
          </DialogTitle>
          <DialogDescription>{i18n(COPY[kind].hint)}</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="rule-name">{i18n("Tên")}</Label>
              <Input id="rule-name" value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            {isRule ? (
              <div className="space-y-1.5">
                <Label>{i18n("Khi nào chạy")}</Label>
                <Select value={event} onValueChange={setEvent}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {EVENTS.map((e) => (
                      <SelectItem key={e.value} value={e.value}>
                        {i18n(e.label)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            ) : (
              <div className="space-y-1.5">
                <Label>{i18n("Ai dùng được")}</Label>
                <Select value={visibility} onValueChange={setVisibility}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="global">{i18n("Mọi nhân viên")}</SelectItem>
                    <SelectItem value="personal">{i18n("Chỉ mình tôi")}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>
          {isRule && (
            <>
              <div className="space-y-1.5">
                <Label htmlFor="rule-desc">{i18n("Mô tả")}</Label>
                <Input id="rule-desc" value={description} onChange={(e) => setDescription(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>{i18n("Điều kiện (tất cả phải đúng)")}</Label>
                <ConditionEditor rows={conditions} onChange={setConditions} sources={sources} />
              </div>
            </>
          )}
          <div className="space-y-2">
            <Label>{i18n("Hành động")}</Label>
            <ActionEditor rows={actions} onChange={setActions} sources={sources} />
          </div>
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            {i18n("Hủy")}
          </Button>
          <Button type="button" disabled={!valid || pending} onClick={() => void submit()}>
            {pending ? i18n("Đang lưu...") : i18n("Lưu")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function RuleList({ kind, tenantId, canEdit }: { kind: Kind; tenantId: string; canEdit: boolean }) {
  const { tx: i18n } = useLocale();
  const { data, isLoading } = useConfigItems<any>(tenantId, kind);
  const sources = useSourceOptions(tenantId);
  const update = useUpdateConfigItem(tenantId, kind);
  const remove = useDeleteConfigItem(tenantId, kind);
  const [editing, setEditing] = useState<any | null>(null);
  const [open, setOpen] = useState(false);
  const [deleting, setDeleting] = useState<any | null>(null);
  const items = data?.items ?? [];
  const isRule = kind === "automation-rules";

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-muted-foreground text-sm">{i18n(COPY[kind].hint)}</p>
        {canEdit && (
          <Button
            size="sm"
            className="shrink-0"
            onClick={() => {
              setEditing(null);
              setOpen(true);
            }}
          >
            <Plus className="size-4" /> {i18n("Thêm")}
          </Button>
        )}
      </div>
      {isLoading ? (
        <Skeleton className="h-40 w-full" />
      ) : data?.error ? (
        <p className="text-destructive text-sm">{data.error}</p>
      ) : items.length === 0 ? (
        <EmptyData icon={Workflow} title={COPY[kind].empty} description={i18n("Bấm Thêm để tạo mới.")} showButton={false} />
      ) : (
        <ul className="divide-y rounded-lg border">
          {items.map((item) => {
            const conds: ConditionRow[] = rowsFromConditions(item.conditions);
            return (
              <li key={item.id} className="flex items-start gap-3 p-3">
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-medium">{item.name}</p>
                    {!isRule && (
                      <Badge variant="outline">
                        {item.visibility === "personal" ? i18n("Cá nhân") : i18n("Dùng chung")}
                      </Badge>
                    )}
                    {isRule && (
                      <Badge variant="outline">
                        {i18n(EVENTS.find((e) => e.value === item.event_name)?.label) ?? item.event_name}
                      </Badge>
                    )}
                  </div>
                  {isRule && conds.length > 0 && (
                    <p className="text-muted-foreground text-xs">
                      {i18n("Nếu")}{" "}
                      {conds
                        .map((c) => `${conditionDef(c.key)?.label ?? c.key} ${c.values.join(", ")}`)
                        .join(" và ")}
                    </p>
                  )}
                  <p className="text-muted-foreground text-xs">
                    {describe(rowsFromActions(item.actions), sources)}
                  </p>
                </div>
                {isRule && (
                  <Switch
                    checked={item.active !== false}
                    disabled={!canEdit || update.isPending}
                    aria-label={i18n("Bật/tắt {name}", { name: asText(item.name) })}
                    onCheckedChange={(active) =>
                      update.mutate({ id: item.id, payload: { active } })
                    }
                  />
                )}
                {canEdit && (
                  <div className="flex shrink-0 gap-1">
                    <Button
                      size="icon"
                      variant="ghost"
                      className="size-8"
                      aria-label={i18n("Sửa {name}", { name: asText(item.name) })}
                      onClick={() => {
                        setEditing(item);
                        setOpen(true);
                      }}
                    >
                      <Pencil className="size-4" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="size-8"
                      aria-label={i18n("Xóa {name}", { name: asText(item.name) })}
                      onClick={() => setDeleting(item)}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {open && (
        <RuleDialog
          key={editing?.id ?? "new"}
          kind={kind}
          tenantId={tenantId}
          item={editing}
          sources={sources}
          onClose={() => setOpen(false)}
        />
      )}
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(value) => !value && setDeleting(null)}
        title={i18n("Xóa {noun}", { noun: asText(COPY[kind].noun) })}
        description={
          <span>
            {i18n("Xóa")} <span className="font-semibold">{deleting?.name}</span>?
          </span>
        }
        confirmText={i18n("Xóa")}
        cancelText={i18n("Hủy")}
        confirmVariant="destructive"
        onConfirm={async () => {
          if (deleting) await remove.mutateAsync(deleting.id);
          setDeleting(null);
        }}
      />
    </div>
  );
}

export function AutomationSettings() {
  const { tx: i18n } = useLocale();
  const { data: currentUser } = useMe();
  const tenantId = currentUser?.tenant_id ?? "";
  const { hasPermission } = useAuth();
  const canEdit = hasPermission(PERMISSIONS.MANAGE_AUTOMATION);

  return (
    <div className="space-y-4">
    <SettingsGuide
      id="automation"
      title={i18n("Hướng dẫn: tự động hóa việc lặp lại")}
      steps={[
        { title: "Quy tắc tự động chạy một mình", body: "Chọn khi nào chạy (hội thoại mới, tin nhắn mới...), thêm điều kiện, rồi chọn việc cần làm." },
        { title: "Macro là nút bấm cho nhân viên", body: "Gộp nhiều thao tác (giao việc, gắn nhãn, trả lời) thành một lần bấm trong hội thoại." },
        { title: "Bật thử trước khi dùng thật", body: "Mỗi quy tắc có công tắc bật/tắt. Nên tạo, bật thử với một kênh rồi mới mở rộng." },
      ]}
      example={
        <div className="space-y-1.5 text-xs">
          <p className="text-sm font-medium">{i18n("Khách mới từ website")}</p>
          <p className="text-muted-foreground">{i18n("Khi: có hội thoại mới")}</p>
          <p className="text-muted-foreground">{i18n("Nếu: Kênh chat là Website bán hàng")}</p>
          <p>{i18n("Giao cho đội Kinh doanh → Gắn nhãn: khách mới")}</p>
        </div>
      }
      exampleCaption="Một quy tắc mẫu"
    />
    <Tabs defaultValue="automation-rules">
      <TabsList>
        <TabsTrigger value="automation-rules">{i18n("Quy tắc tự động")}</TabsTrigger>
        <TabsTrigger value="macros">Macro</TabsTrigger>
      </TabsList>
      <TabsContent value="automation-rules" className="pt-4">
        <RuleList kind="automation-rules" tenantId={tenantId} canEdit={canEdit} />
      </TabsContent>
      <TabsContent value="macros" className="pt-4">
        <RuleList kind="macros" tenantId={tenantId} canEdit={canEdit} />
      </TabsContent>
    </Tabs>
    </div>
  );
}
