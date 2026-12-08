"use client";



import { asText } from "@/lib/i18n/translate";
import { useLocale } from "@/contexts/locale-context";
import { MessageCircleMore, RefreshCw, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";
import { PERMISSIONS } from "@/constants/permission";
import { useAuth } from "@/contexts/auth-context";
import {
  useAuthorizeZaloOa,
  useDeleteZaloOa,
  useZaloOaList,
} from "@/hooks/chatwoot/use-zalo-oa";
import { useMe } from "@/hooks/user/use-me";
import type { ZaloOaConnection } from "@/services/chatwoot/zalo-oa";
import { ZaloOaHealthBlock, useZaloOaHealth } from "./zalo-oa-health";

/** Danh sách kết nối Zalo OA của doanh nghiệp. Ẩn hẳn khi chưa có kết nối nào. */
export function ZaloOaPanel() {
  const { tx: i18n } = useLocale();
  const { data: currentUser } = useMe();
  const tenantId = currentUser?.tenant_id ?? "";
  const { hasPermission } = useAuth();
  const canManage = hasPermission(PERMISSIONS.CREATE_MESSAGING_INBOX);
  const { data, isLoading, refetch } = useZaloOaList(tenantId);
  const authorize = useAuthorizeZaloOa(tenantId);
  const remove = useDeleteZaloOa(tenantId);
  const [deleting, setDeleting] = useState<ZaloOaConnection | null>(null);
  const [alsoInbox, setAlsoInbox] = useState(true);
  const { data: healthItems } = useZaloOaHealth(tenantId);

  useEffect(() => {
    // Zalo đưa người dùng quay lại với ?zalo=connected sau khi cấp quyền
    const params = new URLSearchParams(window.location.search);
    if (params.get("zalo") === "connected") {
      toast.success(i18n("Đã cấp quyền cho Zalo OA"));
      void refetch();
      window.history.replaceState(null, "", window.location.pathname);
    }
  }, [refetch, i18n]);

  const reconnect = async (item: ZaloOaConnection) => {
    const res = await authorize.mutateAsync(item.id);
    const info = (res as any).data as { reconnected: boolean; authorization_url: string | null } | undefined;
    if (res.status_code >= 400 || !info) return;
    if (info.reconnected) toast.success(i18n("Đã làm mới kết nối Zalo OA"));
    else if (info.authorization_url) window.location.assign(info.authorization_url);
  };

  if (isLoading) return <Skeleton className="h-24 w-full" />;
  const items = data?.items ?? [];
  if (data?.error || items.length === 0) return null;

  return (
    <section className="space-y-2">
      <h3 className="text-sm font-semibold">{i18n("Kết nối Zalo OA")}</h3>
      <ul className="divide-y rounded-xl border">
        {items.map((item) => {
          const connected = item.status === "connected";
          return (
            <li key={item.id}>
            <div className="flex flex-wrap items-center gap-3 p-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-blue-500/15 text-blue-600 dark:text-blue-400">
                <MessageCircleMore className="size-5" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{item.name ?? "Zalo OA"}</p>
                <p className="text-muted-foreground text-xs">
                  App ID {item.app_id}
                  {item.oa_id ? ` · OA ${item.oa_id}` : ""}
                </p>
              </div>
              <Badge
                variant="outline"
                className={
                  connected
                    ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                    : "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300"
                }
              >
                {connected ? i18n("Đã kết nối") : i18n("Cần cấp quyền")}
              </Badge>
              {canManage && (
                <div className="flex gap-1">
                  <Button
                    size="sm"
                    variant={connected ? "outline" : "default"}
                    disabled={authorize.isPending}
                    onClick={() => void reconnect(item)}
                  >
                    <RefreshCw className="size-3.5" />
                    {connected ? i18n("Kết nối lại") : i18n("Cấp quyền")}
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="size-8"
                    aria-label={i18n("Xóa {v0}", { v0: asText(item.name ?? "Zalo OA") })}
                    onClick={() => {
                      setAlsoInbox(true);
                      setDeleting(item);
                    }}
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </div>
              )}
            </div>
            <ZaloOaHealthBlock
              tenantId={tenantId}
              confId={item.id}
              health={healthItems?.find((h) => h.inbox_id === item.inbox_id)}
              canManage={canManage}
            />
            </li>
          );
        })}
      </ul>

      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={i18n("Xóa kết nối Zalo OA")}
        description={
          <div className="space-y-3">
            <p>
              {i18n("Ngừng nhận tin từ")} <span className="font-semibold">{deleting?.name ?? "Zalo OA"}</span>.
            </p>
            <label className="flex cursor-pointer items-start gap-2 text-sm">
              <Checkbox checked={alsoInbox} onCheckedChange={(v) => setAlsoInbox(v === true)} />
              <span>
                {i18n("Xóa luôn kênh chat và các hội thoại của kênh này. Bỏ chọn nếu muốn giữ lại lịch sử.")}
              </span>
            </label>
          </div>
        }
        confirmText={i18n("Xóa")}
        cancelText={i18n("Hủy")}
        confirmVariant="destructive"
        onConfirm={async () => {
          if (deleting) await remove.mutateAsync({ id: deleting.id, deleteInbox: alsoInbox });
          setDeleting(null);
        }}
      />
    </section>
  );
}
