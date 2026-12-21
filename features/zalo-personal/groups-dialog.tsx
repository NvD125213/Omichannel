"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, MessageCircle, Plus, Search, Users, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { fold } from "@/components/mention/mention-textarea";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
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
import { Switch } from "@/components/ui/switch";
import { useLocale } from "@/contexts/locale-context";
import { asText } from "@/lib/i18n/translate";
import {
  listZaloChannelFriends,
  listZaloChannelGroups,
  openZaloChannelConversation,
  setZaloGroupSync,
  type ZaloApiBody,
  type ZaloUserBrief,
} from "@/services/chatwoot/zalo-personal";

const initials = (name: string | null) =>
  (name ?? "?")
    .split(/\s+/)
    .filter(Boolean)
    .slice(-2)
    .map((p) => p[0])
    .join("")
    .toUpperCase() || "?";

/** Tạo nhóm Zalo mới: đặt tên và thêm người theo số điện thoại. Dùng chung cho hai chế độ. */
export function CreateZaloGroupDialog({
  open,
  onOpenChange,
  findUser,
  create,
  onCreated,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  findUser: (phone: string) => Promise<ZaloApiBody<ZaloUserBrief>>;
  create: (name: string, userIds: string[]) => Promise<ZaloApiBody<{ group_id: string; failed: string[] }>>;
  onCreated?: () => void;
}) {
  const { tx: i18n } = useLocale();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [people, setPeople] = useState<ZaloUserBrief[]>([]);
  const [busy, setBusy] = useState(false);

  const find = async () => {
    setBusy(true);
    try {
      const res = await findUser(phone.trim());
      if (res.status_code >= 400) {
        toast.error(res.message);
        return;
      }
      setPeople((prev) => (prev.some((p) => p.id === res.data.id) ? prev : [...prev, res.data]));
      setPhone("");
    } catch (error: any) {
      toast.error(error?.response?.data?.message ?? i18n("Không tìm được"));
    } finally {
      setBusy(false);
    }
  };

  const close = (value: boolean) => {
    if (busy) return;
    if (!value) {
      setName("");
      setPhone("");
      setPeople([]);
    }
    onOpenChange(value);
  };

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{i18n("Tạo nhóm Zalo")}</DialogTitle>
          <DialogDescription>
            {i18n("Tài khoản Zalo này sẽ là trưởng nhóm. Zalo cần ít nhất hai người khác để tạo nhóm.")}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="zalo-new-group-name">{i18n("Tên nhóm")}</Label>
            <Input id="zalo-new-group-name" value={name} maxLength={100} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="zalo-new-group-phone">{i18n("Thêm người theo số điện thoại")}</Label>
            <div className="flex gap-2">
              <Input
                id="zalo-new-group-phone"
                inputMode="tel"
                value={phone}
                placeholder="0912 345 678"
                onChange={(e) => setPhone(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && phone.trim()) void find();
                }}
              />
              <Button variant="outline" disabled={!phone.trim() || busy} onClick={() => void find()}>
                {busy ? <Loader2 className="size-4 animate-spin" /> : <Search className="size-4" />}
                {i18n("Tìm")}
              </Button>
            </div>
          </div>
          {people.length > 0 && (
            <ul className="divide-y rounded-lg border">
              {people.map((person) => (
                <li key={person.id} className="flex items-center gap-3 p-2">
                  <Avatar className="size-8">
                    {person.avatar && <AvatarImage src={person.avatar} alt="" />}
                    <AvatarFallback className="text-xs">{initials(person.name)}</AvatarFallback>
                  </Avatar>
                  <span className="min-w-0 flex-1 truncate text-sm">{person.name ?? person.id}</span>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="size-7"
                    aria-label={i18n("Bỏ")}
                    onClick={() => setPeople((prev) => prev.filter((p) => p.id !== person.id))}
                  >
                    <X className="size-4" />
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </div>
        <DialogFooter>
          <Button
            disabled={people.length < 2 || busy}
            onClick={async () => {
              setBusy(true);
              try {
                const res = await create(name.trim(), people.map((p) => p.id));
                if (res.status_code >= 400) {
                  toast.error(res.message);
                  return;
                }
                const failed = res.data?.failed?.length ?? 0;
                toast.success(
                  failed
                    ? i18n("Đã tạo nhóm; {n} người Zalo không cho thêm vào nhóm", { n: asText(failed) })
                    : i18n("Đã tạo nhóm Zalo"),
                );
                setBusy(false);
                close(false);
                onCreated?.();
              } catch (error: any) {
                toast.error(error?.response?.data?.message ?? i18n("Chưa tạo được nhóm"));
              } finally {
                setBusy(false);
              }
            }}
          >
            {busy && <Loader2 className="size-4 animate-spin" />}
            {i18n("Tạo nhóm với {n} người", { n: asText(people.length) })}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** Danh bạ của một tài khoản Zalo dùng chung: bạn bè và nhóm; nhắn trước cho người chưa có hội thoại, bật/tắt đồng bộ nhóm. */
export function ZaloChannelGroupsDialog({
  open,
  onOpenChange,
  tenantId,
  channelId,
  channelName,
  canManage,
  onCreateGroup,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tenantId: string;
  channelId: string;
  channelName: string | null;
  canManage: boolean;
  onCreateGroup?: () => void;
}) {
  const { tx: i18n } = useLocale();
  const queryClient = useQueryClient();
  const router = useRouter();
  const [term, setTerm] = useState("");
  const [tab, setTab] = useState<"friends" | "groups">("friends");
  const [saving, setSaving] = useState<string | null>(null);
  const [opening, setOpening] = useState<string | null>(null);
  const key = ["zalo-personal", "groups", tenantId, channelId];
  const friendsQuery = useQuery({
    queryKey: ["zalo-personal", "friends", tenantId, channelId],
    enabled: open && !!tenantId && tab === "friends",
    staleTime: 5 * 60_000,
    queryFn: async () => {
      const res = await listZaloChannelFriends(tenantId, channelId);
      if (res.status_code >= 400) throw new Error(res.message);
      return res.data;
    },
    retry: false,
  });
  const friendItems = useMemo(() => {
    const q = fold(term.trim());
    const digits = term.replace(/\D/g, "");
    return (friendsQuery.data ?? []).filter(
      (f) => !q || fold(f.name ?? "").includes(q) || (digits.length >= 3 && (f.phone ?? "").includes(digits)),
    );
  }, [friendsQuery.data, term]);

  const openChat = async (type: "user" | "group", id: string) => {
    setOpening(`${type}:${id}`);
    try {
      const res = await openZaloChannelConversation(tenantId, channelId, type, id);
      if (res.status_code >= 400) {
        toast.error(res.message);
        return;
      }
      onOpenChange(false);
      router.push(`/chats?conversation_id=${res.data.conversation_id}`);
    } catch (error: any) {
      toast.error(error?.response?.data?.message ?? i18n("Không mở được hội thoại"));
    } finally {
      setOpening(null);
    }
  };
  const groups = useQuery({
    queryKey: key,
    enabled: open && !!tenantId,
    queryFn: async () => {
      const res = await listZaloChannelGroups(tenantId, channelId);
      if (res.status_code >= 400) throw new Error(res.message);
      return res.data;
    },
    retry: false,
  });
  const items = useMemo(() => {
    const q = fold(term.trim());
    const list = groups.data?.items ?? [];
    return q ? list.filter((g) => fold(g.name ?? "").includes(q)) : list;
  }, [groups.data, term]);
  const syncing = (groups.data?.items ?? []).filter((g) => g.sync_enabled).length;

  const toggle = async (groupId: string, enabled: boolean) => {
    setSaving(groupId);
    try {
      const res = await setZaloGroupSync(tenantId, channelId, groupId, enabled);
      if (res.status_code >= 400) toast.error(res.message);
      else toast.success(res.message);
      await queryClient.invalidateQueries({ queryKey: key });
    } catch (error: any) {
      toast.error(error?.response?.data?.message ?? i18n("Chưa lưu được"));
    } finally {
      setSaving(null);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[85vh] flex-col sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {i18n("Danh bạ Zalo")}
            {channelName ? ` · ${channelName}` : ""}
          </DialogTitle>
          <DialogDescription>
            {tab === "friends"
              ? i18n("Nhắn trước cho bạn bè chưa có hội thoại: hệ thống tạo hội thoại trong hộp thư rồi mở trang Trò chuyện.")
              : i18n("Bật nhóm nào thì tin nhắn mới của nhóm đó vào hộp thư. Nhóm trên {n} thành viên mặc định tắt.", {
                  n: asText(groups.data?.auto_max_members ?? 200),
                })}
          </DialogDescription>
        </DialogHeader>
        <div className="bg-muted flex gap-1 rounded-lg p-1">
          {(["friends", "groups"] as const).map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => setTab(value)}
              className={cn(
                "flex-1 rounded-md py-1.5 text-sm font-medium",
                tab === value ? "bg-background shadow-sm" : "text-muted-foreground",
              )}
            >
              {value === "friends" ? i18n("Bạn bè") : i18n("Nhóm")}
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="text-muted-foreground absolute top-2.5 left-2.5 size-4" />
            <Input
              className="pl-8"
              value={term}
              placeholder={String(tab === "friends" ? i18n("Tìm theo tên hoặc số điện thoại") : i18n("Tìm nhóm"))}
              onChange={(e) => setTerm(e.target.value)}
            />
          </div>
          {onCreateGroup && tab === "groups" && (
            <Button variant="outline" onClick={onCreateGroup}>
              <Plus className="size-4" />
              {i18n("Tạo nhóm")}
            </Button>
          )}
        </div>
        {tab === "friends" ? (
          friendsQuery.isLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-11 w-full" />
              ))}
            </div>
          ) : friendsQuery.isError ? (
            <p className="text-sm">{(friendsQuery.error as Error).message}</p>
          ) : (
            <ul className="-mx-1 min-h-0 flex-1 divide-y overflow-y-auto">
              {friendItems.map((friend) => (
                <li key={friend.id} className="flex items-center gap-3 px-1 py-2">
                  <Avatar className="size-9">
                    {friend.avatar && <AvatarImage src={friend.avatar} alt="" />}
                    <AvatarFallback className="text-xs">{initials(friend.name)}</AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{friend.name ?? friend.id}</p>
                    {friend.phone && <p className="text-muted-foreground text-xs">{friend.phone}</p>}
                  </div>
                  <Button size="sm" variant="outline" disabled={opening !== null} onClick={() => void openChat("user", friend.id)}>
                    {opening === `user:${friend.id}` ? <Loader2 className="size-3.5 animate-spin" /> : <MessageCircle className="size-3.5" />}
                    {i18n("Nhắn tin")}
                  </Button>
                </li>
              ))}
              {friendItems.length === 0 && (
                <li className="text-muted-foreground py-6 text-center text-sm">{i18n("Không có bạn bè nào")}</li>
              )}
            </ul>
          )
        ) : groups.isLoading ? (
          <div className="space-y-2">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-11 w-full" />
            ))}
          </div>
        ) : groups.isError ? (
          <p className="text-sm">{(groups.error as Error).message}</p>
        ) : (
          <>
            <p className="text-muted-foreground text-xs">
              {i18n("Đang đồng bộ {a}/{b} nhóm", { a: asText(syncing), b: asText(groups.data?.items.length ?? 0) })}
            </p>
            <ul className="-mx-1 min-h-0 flex-1 divide-y overflow-y-auto">
              {items.map((group) => (
                <li key={group.id} className="flex items-center gap-3 px-1 py-2">
                  <Avatar className="size-9">
                    {group.avatar && <AvatarImage src={group.avatar} alt="" />}
                    <AvatarFallback>
                      <Users className="size-4" />
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{group.name ?? i18n("Nhóm Zalo")}</p>
                    <p className="text-muted-foreground text-xs">
                      {group.total_members != null ? i18n("{n} thành viên", { n: asText(group.total_members) }) : ""}
                      {group.sync_manual ? ` · ${i18n("đã chỉnh tay")}` : ""}
                    </p>
                  </div>
                  {saving === group.id && <Loader2 className="text-muted-foreground size-4 animate-spin" />}
                  <Button
                    size="icon"
                    variant="ghost"
                    className="size-8"
                    aria-label={i18n("Mở hội thoại nhóm")}
                    title={String(i18n("Mở hội thoại nhóm"))}
                    disabled={opening !== null}
                    onClick={() =>
                      group.conversation_id
                        ? (onOpenChange(false), router.push(`/chats?conversation_id=${group.conversation_id}`))
                        : void openChat("group", group.id)
                    }
                  >
                    {opening === `group:${group.id}` ? <Loader2 className="size-4 animate-spin" /> : <MessageCircle className="size-4" />}
                  </Button>
                  <Switch
                    checked={group.sync_enabled}
                    disabled={!canManage || saving !== null}
                    aria-label={i18n("Đồng bộ {name}", { name: asText(group.name ?? "") })}
                    onCheckedChange={(value) => void toggle(group.id, value)}
                  />
                </li>
              ))}
              {items.length === 0 && (
                <li className="text-muted-foreground py-6 text-center text-sm">{i18n("Không có nhóm nào")}</li>
              )}
            </ul>
          </>
        )}
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            {i18n("Đóng")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
