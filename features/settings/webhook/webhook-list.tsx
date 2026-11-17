"use client";



import { tr } from "@/lib/i18n/translate";
import { useLocale } from "@/contexts/locale-context";
import { Copy, Pencil, Plus, Trash2, Webhook } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { EmptyData } from "@/components/empty-data";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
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
import { Skeleton } from "@/components/ui/skeleton";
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

const EVENTS = [
  { value: "conversation_created", label: "Hội thoại mới" },
  { value: "conversation_status_changed", label: "Đổi trạng thái hội thoại" },
  { value: "conversation_updated", label: "Hội thoại được cập nhật" },
  { value: "message_created", label: "Tin nhắn mới" },
  { value: "message_updated", label: "Tin nhắn được cập nhật" },
  { value: "contact_created", label: "Khách mới" },
  { value: "contact_updated", label: "Khách được cập nhật" },
  { value: "webwidget_triggered", label: "Khách mở khung chat" },
];

const copy = async (text: string) => {
  try {
    await navigator.clipboard.writeText(text);
    toast.success(tr("Đã sao chép"));
  } catch {
    toast.error(tr("Không sao chép được"));
  }
};

function WebhookDialog({
  tenantId,
  item,
  onClose,
}: {
  tenantId: string;
  item: any | null;
  onClose: () => void;
}) {
  const { tx: i18n } = useLocale();
  const [url, setUrl] = useState<string>(item?.url ?? "");
  const [events, setEvents] = useState<string[]>(item?.subscriptions ?? ["message_created"]);
  const create = useCreateConfigItem(tenantId, "webhooks");
  const update = useUpdateConfigItem(tenantId, "webhooks");
  const pending = create.isPending || update.isPending;
  const urlChanged = !item || url.trim() !== item.url;
  const valid = /^https:\/\/\S+$/.test(url.trim()) && events.length > 0;

  const submit = async () => {
    // URL đã bị che token nên chỉ gửi lại khi người dùng nhập mới
    const payload: Record<string, unknown> = { subscriptions: events };
    if (urlChanged) payload.url = url.trim();
    const res = item
      ? await update.mutateAsync({ id: item.id, payload })
      : await create.mutateAsync(payload);
    if (res.status_code < 400) onClose();
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{item ? i18n("Sửa webhook") : i18n("Thêm webhook")}</DialogTitle>
          <DialogDescription>
            {i18n("Hệ thống gửi POST JSON tới địa chỉ này mỗi khi có sự kiện bạn chọn.")}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="webhook-url">{i18n("Địa chỉ nhận (https)")}</Label>
            <Input
              id="webhook-url"
              placeholder="https://may-chu-cua-ban.vn/hook"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
            />
            {item && !urlChanged && (
              <p className="text-muted-foreground text-xs">
                {i18n("Giữ nguyên địa chỉ cũ. Nhập địa chỉ mới nếu muốn đổi.")}
              </p>
            )}
          </div>
          <div className="space-y-2">
            <Label>{i18n("Sự kiện")}</Label>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {EVENTS.map((event) => (
                <label key={event.value} className="flex cursor-pointer items-center gap-2 text-sm">
                  <Checkbox
                    checked={events.includes(event.value)}
                    onCheckedChange={(checked) =>
                      setEvents((current) =>
                        checked ? [...current, event.value] : current.filter((v) => v !== event.value),
                      )
                    }
                  />
                  {i18n(event.label)}
                </label>
              ))}
            </div>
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

export function WebhookSettings() {
  const { tx: i18n } = useLocale();
  const { data: currentUser } = useMe();
  const tenantId = currentUser?.tenant_id ?? "";
  const { hasPermission } = useAuth();
  const canEdit = hasPermission(PERMISSIONS.MANAGE_WEBHOOKS);
  const { data, isLoading } = useConfigItems<any>(tenantId, "webhooks");
  const remove = useDeleteConfigItem(tenantId, "webhooks");
  const [editing, setEditing] = useState<any | null>(null);
  const [open, setOpen] = useState(false);
  const [deleting, setDeleting] = useState<any | null>(null);
  const items = data?.items ?? [];

  return (
    <div className="space-y-4">
      <SettingsGuide
        id="webhook"
        title={i18n("Hướng dẫn: gửi sự kiện sang hệ thống khác")}
        steps={[
          { title: "Chuẩn bị địa chỉ nhận", body: "Hệ thống của bạn (CRM, ERP, bot) cần một địa chỉ https nhận dữ liệu POST dạng JSON." },
          { title: "Thêm webhook và chọn sự kiện", body: "Chỉ chọn sự kiện cần thiết, ví dụ Tin nhắn mới, để tránh nhận dữ liệu thừa." },
          { title: "Xác thực người gửi", body: "Sao chép khóa ký và dùng nó kiểm tra chữ ký trên mỗi yêu cầu, để chắc dữ liệu đến từ OmniHub." },
        ]}
        example={
          <div className="space-y-1.5 text-xs">
            <p className="text-sm font-medium">https://crm.congty.vn/hook</p>
            <div className="flex flex-wrap gap-1">
              <span className="rounded-full border px-2 py-0.5">{i18n("Tin nhắn mới")}</span>
              <span className="rounded-full border px-2 py-0.5">{i18n("Hội thoại mới")}</span>
            </div>
            <p className="text-muted-foreground">{i18n("Sao chép khóa ký")}</p>
          </div>
        }
        exampleCaption="Một webhook mẫu"
      />
      <div className="flex items-center justify-between gap-3">
        <p className="text-muted-foreground text-sm">
          {i18n("Đẩy sự kiện hội thoại sang hệ thống của bạn (CRM, ERP, bot riêng). Mỗi yêu cầu có chữ ký HMAC-SHA256 để hệ thống nhận xác thực, tính bằng khóa ký của webhook.")}
        </p>
        {canEdit && (
          <Button
            size="sm"
            className="shrink-0"
            onClick={() => {
              setEditing(null);
              setOpen(true);
            }}
          >
            <Plus className="size-4" /> {i18n("Thêm webhook")}
          </Button>
        )}
      </div>
      {isLoading ? (
        <Skeleton className="h-32 w-full" />
      ) : data?.error ? (
        <p className="text-destructive text-sm">{data.error}</p>
      ) : items.length === 0 ? (
        <EmptyData icon={Webhook} title={i18n("Chưa có webhook")} description={i18n("Bấm Thêm webhook để kết nối hệ thống ngoài.")} showButton={false} />
      ) : (
        <ul className="divide-y rounded-lg border">
          {items.map((item) => (
            <li key={item.id} className="flex items-start gap-3 p-3">
              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="truncate text-sm font-medium">{item.url}</p>
                  {item.system && <Badge variant="secondary">{i18n("Hệ thống")}</Badge>}
                </div>
                {!item.system && (
                  <>
                    <div className="flex flex-wrap gap-1">
                      {(item.subscriptions ?? []).map((s: string) => (
                        <Badge key={s} variant="outline" className="text-[10px]">
                          {i18n(EVENTS.find((e) => e.value === s)?.label) ?? s}
                        </Badge>
                      ))}
                    </div>
                    {item.secret && (
                      <button
                        type="button"
                        className="text-muted-foreground hover:text-foreground flex items-center gap-1 text-xs"
                        onClick={() => void copy(item.secret)}
                      >
                        <Copy className="size-3" /> {i18n("Sao chép khóa ký")}
                      </button>
                    )}
                  </>
                )}
              </div>
              {canEdit && !item.system && (
                <div className="flex shrink-0 gap-1">
                  <Button
                    size="icon"
                    variant="ghost"
                    className="size-8"
                    aria-label={i18n("Sửa webhook")}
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
                    aria-label={i18n("Xóa webhook")}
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
        <WebhookDialog
          key={editing?.id ?? "new"}
          tenantId={tenantId}
          item={editing}
          onClose={() => setOpen(false)}
        />
      )}
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(value) => !value && setDeleting(null)}
        title={i18n("Xóa webhook")}
        description={<span>{i18n("Hệ thống ngoài sẽ không nhận sự kiện từ webhook này nữa.")}</span>}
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
