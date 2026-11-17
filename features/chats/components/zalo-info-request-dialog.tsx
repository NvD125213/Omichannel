"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ClipboardList, Loader2, Send } from "lucide-react";
import { useEffect, useState } from "react";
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
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { PERMISSIONS } from "@/constants/permission";
import { useAuth } from "@/contexts/auth-context";
import { useLocale } from "@/contexts/locale-context";
import {
  getZaloConversationInfo,
  getZaloInboxCapabilities,
  requestZaloUserInfo,
  type ZaloSharedInfo,
} from "@/services/chatwoot/zalo-oa";
import { ZaloCustomerSave } from "./zalo-customer-save";

const FIELDS: { key: keyof ZaloSharedInfo; label: string }[] = [
  { key: "name", label: "Họ tên" },
  { key: "phone", label: "Số điện thoại" },
  { key: "address", label: "Địa chỉ" },
  { key: "ward", label: "Phường/xã" },
  { key: "district", label: "Quận/huyện" },
  { key: "city", label: "Tỉnh/thành" },
];

/** Inbox có phải Zalo OA đã cấp quyền và người dùng có quyền gửi tin không. Kết quả theo inbox nên cache lâu. */
export function useCanRequestZaloInfo(tenantId: string, inboxId?: number) {
  const { hasPermission } = useAuth();
  const allowed = hasPermission(PERMISSIONS.SEND_MESSAGING_MESSAGE);
  const { data } = useQuery({
    queryKey: ["zalo-inbox-capabilities", tenantId, inboxId],
    queryFn: () => getZaloInboxCapabilities(tenantId, inboxId as number),
    enabled: allowed && !!tenantId && typeof inboxId === "number" && inboxId > 0,
    staleTime: 10 * 60 * 1000,
    retry: false,
  });
  return allowed && data?.status_code === 200 && data.data?.zalo_oa === true;
}

interface ZaloInfoRequestDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tenantId: string;
  conversationId: number;
}

export function ZaloInfoRequestDialog({
  open,
  onOpenChange,
  tenantId,
  conversationId,
}: ZaloInfoRequestDialogProps) {
  const { tx: i18n } = useLocale();
  const queryClient = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ["zalo-conversation-info", tenantId, conversationId],
    queryFn: () => getZaloConversationInfo(tenantId, conversationId),
    enabled: open && !!tenantId,
    staleTime: 30 * 1000,
    retry: false,
  });
  const info = data?.status_code === 200 ? data.data : undefined;
  const loadError = data && data.status_code !== 200 ? data.message : null;
  const limits = info?.limits ?? { title: 100, subtitle: 500 };

  const [title, setTitle] = useState("");
  const [subtitle, setSubtitle] = useState("");
  // Thẻ đi tới khách nên giữ nguyên tiếng Việt, không dịch theo ngôn ngữ giao diện của nhân viên
  useEffect(() => {
    if (info?.defaults) {
      setTitle((current) => current || info.defaults.title);
      setSubtitle((current) => current || info.defaults.subtitle);
    }
  }, [info?.defaults]);

  const send = useMutation({
    mutationFn: () =>
      requestZaloUserInfo(tenantId, conversationId, {
        title: title.trim(),
        subtitle: subtitle.trim(),
      }),
    onSuccess: (res) => {
      if (res.status_code >= 400) {
        toast.error(i18n(res.message));
        return;
      }
      toast.success(i18n("Đã gửi yêu cầu chia sẻ thông tin cho khách"));
      queryClient.invalidateQueries({ queryKey: ["zalo-conversation-info", tenantId, conversationId] });
      onOpenChange(false);
    },
    onError: () => toast.error(i18n("Chưa gửi được. Bạn thử lại nhé.")),
  });

  const shared = info?.shared_info ?? {};
  const sharedFields = FIELDS.filter(({ key }) => shared[key]);
  const canSend =
    !!info && !send.isPending && title.trim().length > 0 && subtitle.trim().length > 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ClipboardList className="size-4" aria-hidden />
            {i18n("Xin thông tin khách qua Zalo")}
          </DialogTitle>
          <DialogDescription>
            {i18n(
              "Khách nhận một thẻ trong Zalo, bấm vào là gửi được họ tên, số điện thoại và địa chỉ trên tài khoản Zalo mà không phải gõ lại. Thông tin khách gửi sẽ hiện trong hội thoại.",
            )}
          </DialogDescription>
        </DialogHeader>

        {isLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-9 w-full" />
            <Skeleton className="h-20 w-full" />
          </div>
        ) : loadError ? (
          <p className="text-destructive text-sm">{i18n(loadError)}</p>
        ) : (
          <div className="space-y-4">
            <div className="rounded-lg border p-3">
              <p className="mb-2 text-xs font-medium text-muted-foreground">
                {i18n("Khách đã chia sẻ với OA")}
              </p>
              {sharedFields.length > 0 ? (
                <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
                  {sharedFields.map(({ key, label }) => (
                    <div key={key} className="contents">
                      <dt className="text-muted-foreground">{i18n(label)}</dt>
                      <dd className="min-w-0 break-words">{shared[key]}</dd>
                    </div>
                  ))}
                </dl>
              ) : (
                <p className="text-sm text-muted-foreground">
                  {i18n("Khách chưa chia sẻ thông tin nào với OA.")}
                </p>
              )}
            </div>

            {sharedFields.length > 0 && info?.customer ? (
              <ZaloCustomerSave
                plan={info.customer}
                tenantId={tenantId}
                conversationId={conversationId}
              />
            ) : null}

            <div className="space-y-1.5">
              <div className="flex items-baseline justify-between">
                <Label htmlFor="zalo-info-title">{i18n("Tiêu đề thẻ")}</Label>
                <span className="text-xs tabular-nums text-muted-foreground">
                  {title.length}/{limits.title}
                </span>
              </div>
              <Input
                id="zalo-info-title"
                value={title}
                maxLength={limits.title}
                onChange={(event) => setTitle(event.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <div className="flex items-baseline justify-between">
                <Label htmlFor="zalo-info-subtitle">{i18n("Lời nhắn")}</Label>
                <span className="text-xs tabular-nums text-muted-foreground">
                  {subtitle.length}/{limits.subtitle}
                </span>
              </div>
              <Textarea
                id="zalo-info-subtitle"
                value={subtitle}
                maxLength={limits.subtitle}
                rows={3}
                onChange={(event) => setSubtitle(event.target.value)}
              />
              <p className="text-xs text-muted-foreground">
                {i18n(
                  "Ảnh của thẻ là ảnh bìa của OA. Zalo chỉ cho gửi khi khách vừa nhắn cho OA gần đây.",
                )}
              </p>
            </div>
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {i18n("Hủy")}
          </Button>
          <Button disabled={!canSend} onClick={() => send.mutate()}>
            {send.isPending ? (
              <Loader2 className="size-4 animate-spin" aria-hidden />
            ) : (
              <Send className="size-4" aria-hidden />
            )}
            {i18n("Gửi yêu cầu")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
