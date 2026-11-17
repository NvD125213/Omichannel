"use client";



import { asText } from "@/lib/i18n/translate";
import { useLocale } from "@/contexts/locale-context";
import { MessageSquareText, Pencil, Plus, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { EmptyData } from "@/components/empty-data";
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
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { SettingsGuide } from "@/components/settings-guide";
import { PERMISSIONS } from "@/constants/permission";
import { useAuth } from "@/contexts/auth-context";
import {
  useCannedResponses,
  useCreateCannedResponse,
  useDeleteCannedResponse,
  useUpdateCannedResponse,
} from "@/hooks/chatwoot/use-canned-responses";
import { useMe } from "@/hooks/user/use-me";
import type { CannedResponse } from "@/services/chatwoot/canned-responses";

function CannedResponseDialog({
  tenantId,
  item,
  onClose,
}: {
  tenantId: string;
  item: CannedResponse | null;
  onClose: () => void;
}) {
  const { tx: i18n } = useLocale();
  const [shortCode, setShortCode] = useState(item?.short_code ?? "");
  const [content, setContent] = useState(item?.content ?? "");
  const create = useCreateCannedResponse(tenantId);
  const update = useUpdateCannedResponse(tenantId);
  const isPending = create.isPending || update.isPending;
  const code = shortCode.trim();
  const text = content.trim();

  const submit = async () => {
    const payload = { short_code: code, content: text };
    const response = item
      ? await update.mutateAsync({ id: item.id, payload })
      : await create.mutateAsync(payload);
    if (response.status_code < 400) onClose();
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {item ? i18n("Sửa câu trả lời mẫu") : i18n("Thêm câu trả lời mẫu")}
          </DialogTitle>
          <DialogDescription>
            {i18n("Gõ dấu / rồi mã rút gọn trong ô chat để chèn nội dung.")}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="canned-short-code">{i18n("Mã rút gọn")}</Label>
            <Input
              id="canned-short-code"
              placeholder="chao-hoi"
              value={shortCode}
              onChange={(event) =>
                setShortCode(event.target.value.replace(/\s/g, "-"))
              }
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="canned-content">{i18n("Nội dung")}</Label>
            <Textarea
              id="canned-content"
              rows={5}
              value={content}
              onChange={(event) => setContent(event.target.value)}
            />
          </div>
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            {i18n("Hủy")}
          </Button>
          <Button
            type="button"
            disabled={isPending || !code || !text}
            onClick={() => void submit()}
          >
            {isPending ? i18n("Đang lưu...") : i18n("Lưu")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function CannedResponseList() {
  const { tx: i18n } = useLocale();
  const { data: currentUser } = useMe();
  const tenantId = currentUser?.tenant_id ?? "";
  const { hasPermission } = useAuth();
  const canEdit = hasPermission(PERMISSIONS.MANAGE_CANNED_RESPONSES);

  const { data, isLoading } = useCannedResponses(tenantId);
  const remove = useDeleteCannedResponse(tenantId);
  const [search, setSearch] = useState("");
  const [dialogItem, setDialogItem] = useState<CannedResponse | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleting, setDeleting] = useState<CannedResponse | null>(null);

  const items = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    return (data ?? []).filter(
      (item) =>
        !keyword ||
        item.short_code.toLowerCase().includes(keyword) ||
        item.content.toLowerCase().includes(keyword),
    );
  }, [data, search]);

  const openDialog = (item: CannedResponse | null) => {
    setDialogItem(item);
    setDialogOpen(true);
  };

  return (
    <div className="space-y-4">
      <SettingsGuide
        id="canned-response"
        title={i18n("Hướng dẫn: soạn sẵn câu trả lời")}
        steps={[
          { title: "Bấm Thêm mẫu", body: "Đặt mã rút gọn ngắn, dễ nhớ (vd: chao-hoi) và soạn nội dung." },
          { title: "Dùng trong ô chat", body: "Nhân viên gõ dấu / rồi mã rút gọn để chèn nguyên nội dung vào tin nhắn." },
        ]}
        example={
          <div className="space-y-1 text-xs">
            <p className="text-sm font-medium">/chao-hoi</p>
            <p className="text-muted-foreground">{i18n("Xin chào anh/chị, em có thể hỗ trợ gì ạ?")}</p>
          </div>
        }
        exampleCaption="Một mẫu"
      />
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <Input
          className="sm:max-w-xs"
          placeholder={i18n("Tìm theo mã hoặc nội dung...")}
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        {canEdit && (
          <Button size="sm" onClick={() => openDialog(null)}>
            <Plus className="size-4" />
            {i18n("Thêm mẫu")}
          </Button>
        )}
      </div>

      {isLoading ? (
        <Skeleton className="h-40 w-full" />
      ) : items.length === 0 ? (
        <EmptyData
          icon={MessageSquareText}
          title={i18n("Chưa có câu trả lời mẫu")}
          description={i18n("Tạo mẫu để nhân viên chèn nhanh khi chat.")}
          showButton={false}
        />
      ) : (
        <ul className="divide-y rounded-lg border">
          {items.map((item) => (
            <li key={item.id} className="flex items-start gap-3 p-3">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium">/{item.short_code}</p>
                <p className="text-muted-foreground line-clamp-2 text-sm whitespace-pre-line">
                  {item.content}
                </p>
              </div>
              {canEdit && (
                <div className="flex shrink-0 gap-1">
                  <Button
                    size="icon"
                    variant="ghost"
                    className="size-8"
                    aria-label={i18n("Sửa {short_code}", { short_code: asText(item.short_code) })}
                    onClick={() => openDialog(item)}
                  >
                    <Pencil className="size-4" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="size-8"
                    aria-label={i18n("Xóa {short_code}", { short_code: asText(item.short_code) })}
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

      {dialogOpen && (
        <CannedResponseDialog
          key={dialogItem?.id ?? "new"}
          tenantId={tenantId}
          item={dialogItem}
          onClose={() => setDialogOpen(false)}
        />
      )}

      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={i18n("Xóa câu trả lời mẫu")}
        description={
          <span>
            {i18n("Xóa mẫu")} <span className="font-semibold">/{deleting?.short_code}</span>
            ?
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
