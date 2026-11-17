"use client";



import { asText } from "@/lib/i18n/translate";
import { useLocale } from "@/contexts/locale-context";
import { Pencil, Plus, Tags, Trash2 } from "lucide-react";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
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

const TYPES = [
  { value: "text", label: "Văn bản" },
  { value: "number", label: "Số" },
  { value: "currency", label: "Tiền tệ" },
  { value: "percent", label: "Phần trăm" },
  { value: "link", label: "Liên kết" },
  { value: "date", label: "Ngày" },
  { value: "list", label: "Danh sách chọn" },
  { value: "checkbox", label: "Hộp kiểm" },
];

const MODELS = [
  { value: 0, label: "Hội thoại", help: "Thông tin gắn vào từng hội thoại, ví dụ mã đơn hàng." },
  { value: 1, label: "Khách hàng", help: "Thông tin gắn vào hồ sơ khách trong kênh chat, ví dụ gói dịch vụ." },
];

const slug = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/gi, "d")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 50);

function AttributeDialog({
  tenantId,
  model,
  item,
  onClose,
}: {
  tenantId: string;
  model: number;
  item: any | null;
  onClose: () => void;
}) {
  const { tx: i18n } = useLocale();
  const [name, setName] = useState<string>(item?.attribute_display_name ?? "");
  const [key, setKey] = useState<string>(item?.attribute_key ?? "");
  const [keyTouched, setKeyTouched] = useState(!!item);
  const [type, setType] = useState<string>(item?.attribute_display_type ?? "text");
  const [description, setDescription] = useState<string>(item?.attribute_description ?? "");
  const [values, setValues] = useState<string>((item?.attribute_values ?? []).join("\n"));
  const create = useCreateConfigItem(tenantId, "custom-attributes");
  const update = useUpdateConfigItem(tenantId, "custom-attributes");
  const pending = create.isPending || update.isPending;
  const options = values.split("\n").map((v) => v.trim()).filter(Boolean);
  const valid =
    name.trim() && /^[a-z0-9_]{1,50}$/.test(key) && (type !== "list" || options.length > 0);

  const submit = async () => {
    const common = {
      attribute_display_name: name.trim(),
      attribute_description: description.trim() || undefined,
      ...(type === "list" ? { attribute_values: options } : {}),
    };
    const res = item
      ? await update.mutateAsync({ id: item.id, payload: common })
      : await create.mutateAsync({
          ...common,
          attribute_key: key,
          attribute_display_type: type,
          attribute_model: model,
        });
    if (res.status_code < 400) onClose();
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{item ? i18n("Sửa thuộc tính") : i18n("Thêm thuộc tính")}</DialogTitle>
          <DialogDescription>
            {i18n("Khóa và kiểu dữ liệu không đổi được sau khi tạo.")}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="attr-name">{i18n("Tên hiển thị")}</Label>
            <Input
              id="attr-name"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (!keyTouched) setKey(slug(e.target.value));
              }}
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="attr-key">{i18n("Khóa")}</Label>
              <Input
                id="attr-key"
                value={key}
                disabled={!!item}
                onChange={(e) => {
                  setKeyTouched(true);
                  setKey(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ""));
                }}
              />
            </div>
            <div className="space-y-1.5">
              <Label>{i18n("Kiểu dữ liệu")}</Label>
              <Select value={type} onValueChange={setType} disabled={!!item}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TYPES.map((t) => (
                    <SelectItem key={t.value} value={t.value}>
                      {i18n(t.label)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          {type === "list" && (
            <div className="space-y-1.5">
              <Label htmlFor="attr-values">{i18n("Các lựa chọn (mỗi dòng một giá trị)")}</Label>
              <Textarea id="attr-values" rows={4} value={values} onChange={(e) => setValues(e.target.value)} />
            </div>
          )}
          <div className="space-y-1.5">
            <Label htmlFor="attr-desc">{i18n("Mô tả")}</Label>
            <Input id="attr-desc" value={description} onChange={(e) => setDescription(e.target.value)} />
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

function AttributeList({ tenantId, model, canEdit }: { tenantId: string; model: number; canEdit: boolean }) {
  const { tx: i18n } = useLocale();
  const { data, isLoading } = useConfigItems<any>(tenantId, "custom-attributes", { attribute_model: model });
  const remove = useDeleteConfigItem(tenantId, "custom-attributes");
  const [editing, setEditing] = useState<any | null>(null);
  const [open, setOpen] = useState(false);
  const [deleting, setDeleting] = useState<any | null>(null);
  const items = data?.items ?? [];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-muted-foreground text-sm">{MODELS.find((m) => m.value === model)?.help}</p>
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
        <Skeleton className="h-32 w-full" />
      ) : data?.error ? (
        <p className="text-destructive text-sm">{data.error}</p>
      ) : items.length === 0 ? (
        <EmptyData icon={Tags} title={i18n("Chưa có thuộc tính")} description={i18n("Bấm Thêm để tạo mới.")} showButton={false} />
      ) : (
        <ul className="divide-y rounded-lg border">
          {items.map((item) => (
            <li key={item.id} className="flex items-center gap-3 p-3">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium">{item.attribute_display_name}</p>
                <p className="text-muted-foreground text-xs">
                  <code>{item.attribute_key}</code>
                  {item.attribute_description ? ` · ${item.attribute_description}` : ""}
                </p>
              </div>
              <Badge variant="outline">
                {i18n(TYPES.find((t) => t.value === String(item.attribute_display_type))?.label) ??
                  String(item.attribute_display_type)}
              </Badge>
              {canEdit && (
                <div className="flex shrink-0 gap-1">
                  <Button
                    size="icon"
                    variant="ghost"
                    className="size-8"
                    aria-label={i18n("Sửa {attribute_display_name}", { attribute_display_name: asText(item.attribute_display_name) })}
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
                    aria-label={i18n("Xóa {attribute_display_name}", { attribute_display_name: asText(item.attribute_display_name) })}
                    onClick={() => setDeleting(item)}
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      {open && (
        <AttributeDialog
          key={editing?.id ?? "new"}
          tenantId={tenantId}
          model={model}
          item={editing}
          onClose={() => setOpen(false)}
        />
      )}
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(value) => !value && setDeleting(null)}
        title={i18n("Xóa thuộc tính")}
        description={
          <span>
            {i18n("Xóa")} <span className="font-semibold">{deleting?.attribute_display_name}</span>{i18n("? Giá trị đã nhập cho thuộc tính này sẽ không còn hiển thị.")}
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

export function CustomAttributeSettings() {
  const { tx: i18n } = useLocale();
  const { data: currentUser } = useMe();
  const tenantId = currentUser?.tenant_id ?? "";
  const { hasPermission } = useAuth();
  const canEdit = hasPermission(PERMISSIONS.MANAGE_CUSTOM_ATTRIBUTES);

  return (
    <div className="space-y-4">
    <SettingsGuide
      id="custom-attribute"
      title={i18n("Hướng dẫn: thêm trường thông tin riêng")}
      steps={[
        { title: "Chọn nơi gắn thuộc tính", body: "Hội thoại cho thông tin theo từng cuộc trò chuyện (mã đơn hàng); Khách hàng cho thông tin theo người (gói dịch vụ)." },
        { title: "Đặt tên và kiểu dữ liệu", body: "Khóa tự sinh từ tên và không đổi được sau khi tạo. Kiểu Danh sách chọn cho phép nhân viên chọn từ các giá trị cố định." },
        { title: "Dùng trong quy tắc tự động", body: "Thuộc tính tạo ở đây nhân viên điền được trong hội thoại và có thể làm điều kiện lọc." },
      ]}
      example={
        <div className="flex items-center justify-between gap-2 text-xs">
          <div>
            <p className="text-sm font-medium">{i18n("Mã đơn hàng")}</p>
            <p className="text-muted-foreground"><code>ma_don_hang</code> {i18n("· Mã đơn gần nhất của khách")}</p>
          </div>
          <span className="rounded-full border px-2 py-0.5">{i18n("Văn bản")}</span>
        </div>
      }
      exampleCaption="Một thuộc tính mẫu"
    />
    <Tabs defaultValue="0">
      <TabsList>
        {MODELS.map((m) => (
          <TabsTrigger key={m.value} value={String(m.value)}>
            {i18n(m.label)}
          </TabsTrigger>
        ))}
      </TabsList>
      {MODELS.map((m) => (
        <TabsContent key={m.value} value={String(m.value)} className="pt-4">
          <AttributeList tenantId={tenantId} model={m.value} canEdit={canEdit} />
        </TabsContent>
      ))}
    </Tabs>
    </div>
  );
}
