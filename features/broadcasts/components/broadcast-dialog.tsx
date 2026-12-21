"use client";



import { asText } from "@/lib/i18n/translate";
import { useLocale } from "@/contexts/locale-context";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { toast } from "sonner";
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
import { Textarea } from "@/components/ui/textarea";
import {
  useListTenantInboxes,
  useListTenantLabels,
} from "@/hooks/chatwoot/use-chatwoot";
import {
  broadcastService,
  type BroadcastAudience,
  type BroadcastRecipient,
} from "@/services/broadcast/service";

const ALL = "__all__";

/** API kênh và nhãn bọc dữ liệu khác nhau theo phiên bản Chatwoot. */
function findRows(value: unknown): Record<string, unknown>[] {
  if (Array.isArray(value)) return value as Record<string, unknown>[];
  if (value && typeof value === "object") {
    for (const child of Object.values(value)) {
      const rows = findRows(child);
      if (rows.length > 0) return rows;
    }
  }
  return [];
}

export function BroadcastDialog({
  open,
  onOpenChange,
  tenantId,
  recipients,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tenantId: string;
  /** Có sẵn khi chọn từ danh sách chat, bỏ qua bước lọc người nhận */
  recipients?: BroadcastRecipient[];
}) {
  const { tx: i18n } = useLocale();
  const queryClient = useQueryClient();
  const [name, setName] = useState("");
  const [content, setContent] = useState("");
  const [inboxId, setInboxId] = useState(ALL);
  const [label, setLabel] = useState(ALL);
  const [status, setStatus] = useState<BroadcastAudience["status"]>("all");
  const [scheduledAt, setScheduledAt] = useState("");
  const [count, setCount] = useState<number | null>(recipients?.length ?? null);
  const [sample, setSample] = useState<string[]>([]);
  const [isConfirming, setIsConfirming] = useState(false);

  const { data: inboxData } = useListTenantInboxes(tenantId);
  const { data: labelData } = useListTenantLabels(tenantId);
  const inboxes = useMemo(() => findRows(inboxData), [inboxData]);
  const labels = useMemo(() => findRows(labelData), [labelData]);

  const audience: BroadcastAudience = {
    status,
    ...(inboxId !== ALL ? { inbox_id: Number(inboxId) } : {}),
    ...(label !== ALL ? { label } : {}),
  };

  const preview = useMutation({
    mutationFn: () => broadcastService.preview(audience),
    onSuccess: (response) => {
      if (response.status_code >= 400) {
        toast.error(response.message);
        return;
      }
      setCount(response.data.count);
      setSample(response.data.sample);
    },
    onError: () => toast.error(i18n("Chưa đếm được người nhận. Bạn thử lại nhé.")),
  });

  const create = useMutation({
    mutationFn: () =>
      broadcastService.create({
        name: name.trim(),
        content: content.trim(),
        ...(recipients ? { recipients } : { audience }),
        ...(scheduledAt
          ? { scheduled_at: new Date(scheduledAt).toISOString() }
          : {}),
      }),
    onSuccess: (response) => {
      if (response.status_code >= 400) {
        toast.error(response.message);
        setIsConfirming(false);
        return;
      }
      toast.success(scheduledAt ? "Đã hẹn giờ gửi" : "Đã bắt đầu gửi");
      void queryClient.invalidateQueries({ queryKey: ["broadcasts"] });
      onOpenChange(false);
    },
    onError: () => toast.error(i18n("Chưa tạo được đợt gửi. Bạn thử lại nhé.")),
  });

  const changeAudience = (apply: () => void) => {
    apply();
    setCount(null);
    setSample([]);
  };

  const isReady = name.trim() && content.trim() && count;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{i18n("Nhắn hàng loạt")}</DialogTitle>
          <DialogDescription>
            {i18n("Mỗi khách nhận một tin, gửi lần lượt khoảng 1 tin mỗi giây.")}
          </DialogDescription>
        </DialogHeader>

        {isConfirming ? (
          <div className="space-y-3 text-sm">
            <p>
              {i18n("Sẽ gửi cho")} <strong>{count} {i18n("khách")}</strong>
              {scheduledAt ? i18n(" vào giờ đã hẹn") : i18n(" ngay bây giờ")}{i18n(". Tin đã gửi không thu hồi được.")}
            </p>
            <p className="bg-muted rounded-md p-3 whitespace-pre-wrap">
              {content.replaceAll("{{ten}}", sample[0] ?? "Lan")}
            </p>
            <p className="text-muted-foreground text-xs">
              {i18n("Zalo và Facebook có thể từ chối tin gửi cho khách đã lâu không tương tác. Tin bị từ chối sẽ tính vào số lỗi.")}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="broadcast-name">{i18n("Tên đợt gửi")}</Label>
              <Input
                id="broadcast-name"
                value={name}
                maxLength={150}
                placeholder={i18n("Khuyến mãi tháng 11")}
                onChange={(event) => setName(event.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="broadcast-content">{i18n("Nội dung")}</Label>
              <Textarea
                id="broadcast-content"
                rows={4}
                maxLength={2000}
                value={content}
                placeholder={i18n("Chào {{ten}}, bên em có ưu đãi...")}
                onChange={(event) => setContent(event.target.value)}
              />
              <p className="text-muted-foreground text-xs">
                {i18n("Dùng")} {"{{ten}}"} {i18n("để chèn tên khách.")}
              </p>
            </div>

            {!recipients && (
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="space-y-2">
                  <Label>{i18n("Kênh")}</Label>
                  <Select
                    value={inboxId}
                    onValueChange={(value) =>
                      changeAudience(() => setInboxId(value))
                    }
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={ALL}>{i18n("Tất cả kênh")}</SelectItem>
                      {inboxes.map((inbox) => (
                        <SelectItem key={String(inbox.id)} value={String(inbox.id)}>
                          {String(inbox.name ?? inbox.id)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>{i18n("Nhãn")}</Label>
                  <Select
                    value={label}
                    onValueChange={(value) =>
                      changeAudience(() => setLabel(value))
                    }
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={ALL}>{i18n("Tất cả nhãn")}</SelectItem>
                      {labels.map((item) => (
                        <SelectItem key={String(item.id)} value={String(item.title)}>
                          {String(item.title)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>{i18n("Trạng thái")}</Label>
                  <Select
                    value={status}
                    onValueChange={(value) =>
                      changeAudience(() =>
                        setStatus(value as BroadcastAudience["status"]),
                      )
                    }
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">{i18n("Tất cả")}</SelectItem>
                      <SelectItem value="open">{i18n("Đang mở")}</SelectItem>
                      <SelectItem value="pending">{i18n("Chờ xử lý")}</SelectItem>
                      <SelectItem value="resolved">{i18n("Đã giải quyết")}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="broadcast-time">{i18n("Hẹn giờ (để trống là gửi ngay)")}</Label>
              <Input
                id="broadcast-time"
                type="datetime-local"
                value={scheduledAt}
                onChange={(event) => setScheduledAt(event.target.value)}
              />
            </div>

            <div className="flex items-center justify-between gap-3 rounded-md border px-3 py-2 text-sm">
              <span>
                {count === null
                  ? i18n("Chưa đếm người nhận")
                  : i18n("{count} khách sẽ nhận tin", { count: asText(count) })}
                {sample.length > 0 && (
                  <span className="text-muted-foreground block truncate text-xs">
                    {sample.join(", ")}
                  </span>
                )}
              </span>
              {!recipients && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={preview.isPending}
                  onClick={() => preview.mutate()}
                >
                  {preview.isPending ? i18n("Đang đếm...") : i18n("Đếm người nhận")}
                </Button>
              )}
            </div>
          </div>
        )}

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() =>
              isConfirming ? setIsConfirming(false) : onOpenChange(false)
            }
          >
            {isConfirming ? i18n("Quay lại") : i18n("Hủy")}
          </Button>
          {isConfirming ? (
            <Button
              type="button"
              disabled={create.isPending}
              onClick={() => create.mutate()}
            >
              {create.isPending ? i18n("Đang tạo...") : i18n("Gửi cho {count} khách", { count: asText(count) })}
            </Button>
          ) : (
            <Button
              type="button"
              disabled={!isReady}
              onClick={() => setIsConfirming(true)}
            >
              {i18n("Tiếp tục")}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
