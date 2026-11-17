"use client";

import { Plus, QrCode, RefreshCw, Trash2, TriangleAlert, UserRound, Users } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { CreateZaloGroupDialog, ZaloChannelGroupsDialog } from "@/features/zalo-personal/groups-dialog";
import { useEffect, useState } from "react";
import { ConfirmDialog } from "@/components/confirm-dialog";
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
import { PERMISSIONS } from "@/constants/permission";
import { useAuth } from "@/contexts/auth-context";
import { useLocale } from "@/contexts/locale-context";
import {
  useCreateZaloPersonal,
  useDeleteZaloPersonal,
  useReconnectZaloPersonal,
  useZaloPersonalList,
} from "@/hooks/chatwoot/use-zalo-personal";
import { useMe } from "@/hooks/user/use-me";
import { asText } from "@/lib/i18n/translate";
import { createZaloGroup, publicGroupApi } from "@/services/chatwoot/zalo-personal";
import type {
  ZaloPersonalChannel,
  ZaloPersonalLogin,
  ZaloPersonalStatus,
} from "@/services/chatwoot/zalo-personal";
import { ZaloPersonalLoginDialog } from "./zalo-personal-login-dialog";

const OK = "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300";
const WARN = "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300";
const BAD = "border-red-500/40 bg-red-500/10 text-red-700 dark:text-red-300";

const STATUS: Record<ZaloPersonalStatus, { label: string; tone: string; hint?: string }> = {
  connected: { label: "Đang kết nối", tone: OK },
  reconnecting: { label: "Đang nối lại", tone: WARN },
  displaced: {
    label: "Bị ngắt tạm thời",
    tone: WARN,
    hint: "Tài khoản vừa mở Zalo Web ở nơi khác. Hệ thống tự nối lại sau vài phút; đóng Zalo Web để kênh ổn định.",
  },
  need_login: { label: "Cần quét lại QR", tone: BAD, hint: "Phiên đăng nhập đã hết hạn. Quét lại mã QR để nhận tin tiếp." },
  new: { label: "Chưa đăng nhập", tone: WARN },
};

interface LoginTarget {
  id: string;
  name: string | null;
  initial?: ZaloPersonalLogin | null;
}

/** Tài khoản Zalo cá nhân của doanh nghiệp (chế độ dùng chung). Ẩn khi doanh nghiệp chưa bật tính năng. */
export function ZaloPersonalPanel() {
  const { tx: i18n } = useLocale();
  const { data: currentUser } = useMe();
  const tenantId = currentUser?.tenant_id ?? "";
  const { hasPermission, modules } = useAuth();
  const enabled = modules?.zalo_personal === true;
  const canManage = hasPermission(PERMISSIONS.MANAGE_ZALO_PERSONAL_CHANNEL);
  const canView = canManage || hasPermission(PERMISSIONS.VIEW_MESSAGING_INBOXES);

  const { data, isLoading } = useZaloPersonalList(tenantId, enabled && canView);
  const create = useCreateZaloPersonal(tenantId);
  const reconnect = useReconnectZaloPersonal(tenantId);
  const remove = useDeleteZaloPersonal(tenantId);

  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");
  const [accepted, setAccepted] = useState(false);
  const [login, setLogin] = useState<LoginTarget | null>(null);
  const [deleting, setDeleting] = useState<ZaloPersonalChannel | null>(null);
  const [groupsOf, setGroupsOf] = useState<ZaloPersonalChannel | null>(null);
  const [creatingIn, setCreatingIn] = useState<ZaloPersonalChannel | null>(null);
  const queryClient = useQueryClient();
  const [alsoInbox, setAlsoInbox] = useState(false);

  useEffect(() => {
    // Trang "Tạo kênh" chuyển về đây với ?zalo_personal=new
    const params = new URLSearchParams(window.location.search);
    if (params.get("zalo_personal") === "new" && enabled && canManage) {
      setAdding(true);
      window.history.replaceState(null, "", window.location.pathname);
    }
  }, [enabled, canManage]);

  if (!enabled || !canView) return null;
  if (isLoading) return <Skeleton className="h-24 w-full" />;
  const items = data?.items ?? [];
  if (!canManage && items.length === 0) return null;

  const submit = async () => {
    const res = await create.mutateAsync(name.trim());
    if (res.status_code >= 400) return;
    setAdding(false);
    setName("");
    setAccepted(false);
    setLogin({ id: res.data.id, name: res.data.name, initial: res.data.login });
  };

  return (
    <section className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold">{i18n("Zalo cá nhân")}</h3>
        {canManage && (
          <Button size="sm" variant="outline" onClick={() => setAdding(true)}>
            <Plus className="size-3.5" />
            {i18n("Thêm tài khoản Zalo")}
          </Button>
        )}
      </div>

      {data?.error ? (
        <p className="text-muted-foreground rounded-xl border p-3 text-sm">{data.error}</p>
      ) : items.length === 0 ? (
        <p className="text-muted-foreground rounded-xl border border-dashed p-3 text-sm">
          {i18n("Chưa có tài khoản Zalo cá nhân nào. Thêm tài khoản rồi quét mã QR để nhận tin vào hộp thư.")}
        </p>
      ) : (
        <ul className="divide-y rounded-xl border">
          {items.map((item) => {
            const status = STATUS[item.status] ?? STATUS.new;
            const needsQr = item.status === "need_login" || item.status === "new" || !item.has_session;
            return (
              <li key={item.id} className="space-y-2 p-3">
                <div className="flex flex-wrap items-center gap-3">
                  {item.zalo_avatar ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={item.zalo_avatar} alt="" className="size-9 shrink-0 rounded-full border object-cover" />
                  ) : (
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-blue-500/15 text-blue-600 dark:text-blue-400">
                      <UserRound className="size-5" />
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{item.name ?? i18n("Zalo cá nhân")}</p>
                    <p className="text-muted-foreground truncate text-xs">
                      {item.zalo_name ?? i18n("Chưa đăng nhập tài khoản nào")}
                    </p>
                  </div>
                  <Badge variant="outline" className={status.tone}>
                    {i18n(status.label)}
                  </Badge>
                  {(canManage || canView) && (
                    <div className="flex gap-1">
                      {item.has_session && (
                        <Button size="sm" variant="outline" onClick={() => setGroupsOf(item)}>
                          <Users className="size-3.5" />
                          {i18n("Danh bạ")}
                        </Button>
                      )}
                      {!canManage ? null : needsQr ? (
                        <Button size="sm" onClick={() => setLogin({ id: item.id, name: item.name })}>
                          <QrCode className="size-3.5" />
                          {i18n("Quét mã QR")}
                        </Button>
                      ) : (
                        item.status !== "connected" && (
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={reconnect.isPending}
                            onClick={() => reconnect.mutate(item.id)}
                          >
                            <RefreshCw className="size-3.5" />
                            {i18n("Nối lại ngay")}
                          </Button>
                        )
                      )}
                      {canManage && (
                        <Button
                          size="icon"
                          variant="ghost"
                          className="size-8"
                          aria-label={i18n("Xóa {v0}", { v0: asText(item.name ?? "Zalo") })}
                          onClick={() => {
                            setAlsoInbox(false);
                            setDeleting(item);
                          }}
                        >
                          <Trash2 className="size-4" />
                        </Button>
                      )}
                    </div>
                  )}
                </div>
                {status.hint && <p className="text-muted-foreground text-xs">{i18n(status.hint)}</p>}
              </li>
            );
          })}
        </ul>
      )}

      <Dialog open={adding} onOpenChange={(open) => !create.isPending && setAdding(open)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{i18n("Thêm tài khoản Zalo cá nhân")}</DialogTitle>
            <DialogDescription>
              {i18n("Tài khoản Zalo của doanh nghiệp, nhiều nhân viên cùng trả lời trong hộp thư chung.")}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="zalo-personal-name">{i18n("Tên kênh")}</Label>
              <Input
                id="zalo-personal-name"
                value={name}
                maxLength={100}
                placeholder={i18n("Ví dụ: Zalo bán hàng")}
                onChange={(event) => setName(event.target.value)}
              />
            </div>
            <div className="flex gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-xs leading-relaxed">
              <TriangleAlert className="mt-0.5 size-4 shrink-0 text-amber-600" />
              <div className="space-y-1">
                <p>{i18n("Đây là kênh không chính thức của Zalo. Tài khoản có thể bị Zalo hạn chế hoặc khóa.")}</p>
                <p>{i18n("Khi đã nối, không mở Zalo Web bằng tài khoản này ở trình duyệt khác. Ứng dụng Zalo trên điện thoại vẫn dùng bình thường.")}</p>
              </div>
            </div>
            <label className="flex cursor-pointer items-start gap-2 text-sm">
              <Checkbox checked={accepted} onCheckedChange={(value) => setAccepted(value === true)} />
              <span>{i18n("Tôi hiểu rủi ro và có quyền dùng tài khoản Zalo này.")}</span>
            </label>
          </div>
          <DialogFooter>
            <Button variant="ghost" disabled={create.isPending} onClick={() => setAdding(false)}>
              {i18n("Hủy")}
            </Button>
            <Button disabled={!name.trim() || !accepted || create.isPending} onClick={() => void submit()}>
              <QrCode className="size-4" />
              {i18n("Tạo kênh và lấy mã QR")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ZaloPersonalLoginDialog
        tenantId={tenantId}
        channelId={login?.id ?? null}
        channelName={login?.name}
        initial={login?.initial}
        onClose={() => setLogin(null)}
      />

      {groupsOf && (
        <ZaloChannelGroupsDialog
          open
          onOpenChange={(value) => !value && setGroupsOf(null)}
          tenantId={tenantId}
          channelId={groupsOf.id}
          channelName={groupsOf.name}
          canManage={canManage}
          onCreateGroup={hasPermission(PERMISSIONS.MANAGE_ZALO_GROUP_MEMBERS) ? () => setCreatingIn(groupsOf) : undefined}
        />
      )}
      {creatingIn && (
        <CreateZaloGroupDialog
          open
          onOpenChange={(value) => !value && setCreatingIn(null)}
          findUser={(phone) => publicGroupApi(tenantId, 0).findUser(phone, creatingIn.id)}
          create={(name, ids) => createZaloGroup(tenantId, creatingIn.id, name, ids)}
          onCreated={() => queryClient.invalidateQueries({ queryKey: ["zalo-personal", "groups", tenantId, creatingIn.id] })}
        />
      )}

      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={i18n("Gỡ tài khoản Zalo")}
        description={
          <div className="space-y-3">
            <p>
              {i18n("Đăng xuất Zalo khỏi hệ thống và ngừng nhận tin từ")}{" "}
              <span className="font-semibold">{deleting?.name ?? "Zalo"}</span>.
            </p>
            <label className="flex cursor-pointer items-start gap-2 text-sm">
              <Checkbox checked={alsoInbox} onCheckedChange={(value) => setAlsoInbox(value === true)} />
              <span>{i18n("Xóa luôn hộp thư và các hội thoại của kênh này. Bỏ chọn để giữ lại lịch sử.")}</span>
            </label>
          </div>
        }
        confirmText={i18n("Gỡ")}
        cancelText={i18n("Hủy")}
        confirmVariant="destructive"
        loading={remove.isPending}
        onConfirm={async () => {
          if (deleting) await remove.mutateAsync({ id: deleting.id, deleteInbox: alsoInbox });
          setDeleting(null);
        }}
      />
    </section>
  );
}
