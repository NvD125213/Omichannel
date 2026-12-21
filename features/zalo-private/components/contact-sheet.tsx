"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Ban, Bell, BellOff, Pencil, Phone, Pin, PinOff, Share2, UserMinus, UserPlus, Check, X, Loader2, Cake } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { useLocale } from "@/contexts/locale-context";
import { getZaloProfile, privateFriendAction, setPrivateThreadPrefs, type FriendAction, type PrivateThread } from "@/services/zalo-private";
import { KEYS, PeerAvatar } from "../shared";

/** Hồ sơ người trong cuộc trò chuyện 1-1 và các việc với người đó. */
export function ContactSheet({
  open,
  onOpenChange,
  channelId,
  thread,
  fallbackName,
  onShare,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  channelId: string;
  thread: PrivateThread;
  fallbackName: string;
  onShare: () => void;
}) {
  const { tx: i18n } = useLocale();
  const queryClient = useQueryClient();
  const userId = thread.thread_id ?? "";
  const [alias, setAlias] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const profile = useQuery({
    queryKey: KEYS.profile(channelId, userId),
    enabled: open && !!userId,
    staleTime: 60_000,
    queryFn: async () => {
      const res = await getZaloProfile(channelId, userId);
      if (res.status_code >= 400) throw new Error(res.message);
      return res.data;
    },
    retry: false,
  });
  const p = profile.data;

  const act = async (action: FriendAction, extra?: { alias?: string; message?: string }) => {
    setBusy(action);
    try {
      const res = await privateFriendAction(channelId, action, userId, extra);
      if (res.status_code >= 400) toast.error(res.message);
      else toast.success(res.message);
      await queryClient.invalidateQueries({ queryKey: KEYS.profile(channelId, userId) });
      queryClient.invalidateQueries({ queryKey: KEYS.directory(channelId) });
      queryClient.invalidateQueries({ queryKey: KEYS.requests(channelId) });
    } catch (error: any) {
      toast.error(error?.response?.data?.message ?? i18n("Thao tác thất bại"));
    } finally {
      setBusy(null);
    }
  };

  const prefs = async (value: { pinned?: boolean; muted?: boolean }) => {
    const res = await setPrivateThreadPrefs(thread.id, value);
    if (res.status_code >= 400) toast.error(res.message);
    queryClient.invalidateQueries({ queryKey: KEYS.threads });
  };

  const name = p?.alias || p?.name || fallbackName;
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="flex w-full flex-col gap-0 overflow-y-auto p-0 sm:max-w-sm">
        <div className="from-primary/20 to-primary/5 relative h-24 bg-gradient-to-br">
          {p?.cover && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={p.cover} alt="" className="h-full w-full object-cover" />
          )}
        </div>
        <SheetHeader className="-mt-10 items-center px-4 pb-2 text-center">
          <PeerAvatar name={name} avatar={p?.avatar} className="ring-background size-20 ring-4" />
          <SheetTitle className="text-lg">{name}</SheetTitle>
          <SheetDescription className="flex flex-wrap items-center justify-center gap-1.5">
            {p?.alias && p.name && <span>{p.name}</span>}
            {p && (
              <Badge variant="outline" className="text-[11px]">
                {p.blocked
                  ? i18n("Đã chặn")
                  : p.is_friend
                    ? i18n("Bạn bè")
                    : p.requested_by_me
                      ? i18n("Đã gửi lời mời")
                      : p.requested_me
                        ? i18n("Đang chờ bạn đồng ý")
                        : i18n("Người lạ")}
              </Badge>
            )}
          </SheetDescription>
        </SheetHeader>

        {profile.isLoading ? (
          <div className="space-y-2 p-4">
            <Skeleton className="h-9 w-full" />
            <Skeleton className="h-20 w-full" />
          </div>
        ) : profile.isError ? (
          <p className="p-4 text-sm">{(profile.error as Error).message}</p>
        ) : p ? (
          <div className="space-y-4 p-4">
            <div className="grid grid-cols-2 gap-2">
              {p.requested_me ? (
                <>
                  <Button size="sm" disabled={!!busy} onClick={() => void act("accept")}>
                    <Check className="size-4" />
                    {i18n("Đồng ý kết bạn")}
                  </Button>
                  <Button size="sm" variant="outline" disabled={!!busy} onClick={() => void act("reject")}>
                    <X className="size-4" />
                    {i18n("Từ chối")}
                  </Button>
                </>
              ) : p.is_friend ? (
                <Button size="sm" variant="outline" disabled={!!busy} onClick={() => void act("remove")}>
                  <UserMinus className="size-4" />
                  {i18n("Hủy kết bạn")}
                </Button>
              ) : p.requested_by_me ? (
                <Button size="sm" variant="outline" disabled={!!busy} onClick={() => void act("undo")}>
                  <X className="size-4" />
                  {i18n("Thu hồi lời mời")}
                </Button>
              ) : (
                <Button size="sm" disabled={!!busy} onClick={() => void act("send")}>
                  <UserPlus className="size-4" />
                  {i18n("Kết bạn")}
                </Button>
              )}
              <Button size="sm" variant="outline" onClick={onShare}>
                <Share2 className="size-4" />
                {i18n("Chia sẻ")}
              </Button>
              <Button size="sm" variant="outline" onClick={() => void prefs({ pinned: !thread.pinned })}>
                {thread.pinned ? <PinOff className="size-4" /> : <Pin className="size-4" />}
                {thread.pinned ? i18n("Bỏ ghim") : i18n("Ghim")}
              </Button>
              <Button size="sm" variant="outline" onClick={() => void prefs({ muted: !thread.muted })}>
                {thread.muted ? <Bell className="size-4" /> : <BellOff className="size-4" />}
                {thread.muted ? i18n("Bật chuông") : i18n("Tắt chuông")}
              </Button>
            </div>

            <dl className="space-y-2 text-sm">
              {p.phone && (
                <div className="flex items-center gap-2">
                  <Phone className="text-muted-foreground size-4" />
                  <dd>{p.phone}</dd>
                </div>
              )}
              {p.dob && (
                <div className="flex items-center gap-2">
                  <Cake className="text-muted-foreground size-4" />
                  <dd>{p.dob}</dd>
                </div>
              )}
              {p.status && <p className="text-muted-foreground italic">“{p.status}”</p>}
            </dl>

            {p.is_friend && (
              <div className="space-y-1.5">
                <p className="text-sm font-medium">{i18n("Biệt danh")}</p>
                {alias === null ? (
                  <div className="flex items-center gap-2">
                    <span className="text-muted-foreground min-w-0 flex-1 truncate text-sm">{p.alias ?? i18n("Chưa đặt")}</span>
                    <Button size="sm" variant="ghost" onClick={() => setAlias(p.alias ?? "")}>
                      <Pencil className="size-3.5" />
                      {i18n("Sửa")}
                    </Button>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <Input value={alias} maxLength={50} autoFocus onChange={(e) => setAlias(e.target.value)} />
                    <Button
                      size="sm"
                      disabled={!!busy}
                      onClick={async () => {
                        await act(alias.trim() ? "alias" : "remove_alias", alias.trim() ? { alias: alias.trim() } : undefined);
                        setAlias(null);
                      }}
                    >
                      {busy === "alias" || busy === "remove_alias" ? <Loader2 className="size-4 animate-spin" /> : i18n("Lưu")}
                    </Button>
                  </div>
                )}
              </div>
            )}

            <div className="border-t pt-3">
              <Button
                size="sm"
                variant="ghost"
                className={p.blocked ? "" : "text-destructive hover:text-destructive"}
                disabled={!!busy}
                onClick={() => void act(p.blocked ? "unblock" : "block")}
              >
                <Ban className="size-4" />
                {p.blocked ? i18n("Bỏ chặn") : i18n("Chặn người này")}
              </Button>
            </div>
          </div>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}
