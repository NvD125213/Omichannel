"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Ban,
  Check,
  Copy,
  Crown,
  Link2,
  Loader2,
  LogOut,
  MoreHorizontal,
  Search,
  Shield,
  ShieldOff,
  Trash2,
  UserMinus,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useLocale } from "@/contexts/locale-context";
import { asText } from "@/lib/i18n/translate";
import type {
  ZaloGroupActionBody,
  ZaloGroupApi,
  ZaloGroupDetail,
  ZaloGroupMember,
  ZaloGroupRole,
  ZaloGroupSettings,
  ZaloUserBrief,
} from "@/services/chatwoot/zalo-personal";

const ROLE_LABEL: Record<ZaloGroupRole, string> = {
  owner: "Trưởng nhóm",
  deputy: "Phó nhóm",
  member: "Thành viên",
};

const SETTING_LABELS: { key: keyof ZaloGroupSettings; label: string }[] = [
  { key: "joinAppr", label: "Duyệt thành viên mới trước khi vào nhóm" },
  { key: "lockSendMsg", label: "Chỉ trưởng, phó nhóm được nhắn tin" },
  { key: "blockName", label: "Chỉ trưởng, phó nhóm được đổi tên và ảnh nhóm" },
  { key: "setTopicOnly", label: "Chỉ trưởng, phó nhóm được ghim tin" },
  { key: "lockCreatePost", label: "Chỉ trưởng, phó nhóm được tạo ghi chú, nhắc hẹn" },
  { key: "lockCreatePoll", label: "Chỉ trưởng, phó nhóm được tạo bình chọn" },
  { key: "lockViewMember", label: "Ẩn danh sách thành viên với thành viên thường" },
  { key: "enableMsgHistory", label: "Thành viên mới xem được tin cũ" },
  { key: "signAdminMsg", label: "Đánh dấu tin của trưởng, phó nhóm" },
];

const initials = (name: string | null) =>
  (name ?? "?")
    .split(/\s+/)
    .filter(Boolean)
    .slice(-2)
    .map((part) => part[0])
    .join("")
    .toUpperCase() || "?";

export interface ZaloGroupPanelProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  api: ZaloGroupApi;
  /** Khóa cache riêng cho nhóm này */
  queryKey: readonly unknown[];
  /** Quyền của người xem; Private: chủ hộp thư có cả hai */
  canManageMembers: boolean;
  canAdmin: boolean;
  /** Sau khi rời hoặc giải tán */
  onLeft?: () => void;
}

type Confirm =
  | { kind: "remove" | "block" | "deputy" | "undeputy"; member: ZaloGroupMember }
  | { kind: "transfer"; member: ZaloGroupMember }
  | { kind: "leave" | "disperse" };

/** Bảng thông tin nhóm Zalo cá nhân: thành viên, chờ duyệt, link mời, cài đặt. */
export function ZaloGroupPanel({
  open,
  onOpenChange,
  api,
  queryKey,
  canManageMembers,
  canAdmin,
  onLeft,
}: ZaloGroupPanelProps) {
  const { tx: i18n } = useLocale();
  const queryClient = useQueryClient();
  const [pages, setPages] = useState(1);
  const [search, setSearch] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState<Confirm | null>(null);
  const [typedName, setTypedName] = useState("");
  const [adding, setAdding] = useState(false);
  const [tab, setTab] = useState("members");

  const detail = useQuery({
    queryKey: [...queryKey, "detail", pages],
    enabled: open,
    staleTime: 15_000,
    queryFn: async () => {
      // Gộp các trang đã tải; mỗi trang 50 người
      let merged: ZaloGroupDetail | null = null;
      for (let page = 0; page < pages; page += 1) {
        const res = await api.detail(page * 50);
        if (res.status_code >= 400) throw new Error(res.message);
        merged = merged ? { ...res.data, members: [...merged.members, ...res.data.members] } : res.data;
        if (!res.data.has_more) break;
      }
      return merged as ZaloGroupDetail;
    },
    retry: false,
  });

  const group = detail.data;
  const myRole = group?.my_role ?? "member";
  // Zalo chỉ cho trưởng/phó nhóm quản lý; quyền trong hệ thống và vai trò của tài khoản trong nhóm đều phải có
  const zaloAdmin = myRole === "owner" || myRole === "deputy";
  const isOwner = myRole === "owner";
  const memberOps = canManageMembers && zaloAdmin;
  const adminOps = canAdmin && isOwner;

  const refresh = () => queryClient.invalidateQueries({ queryKey: [...queryKey] });

  const run = async (body: ZaloGroupActionBody, after?: () => void) => {
    setBusy(true);
    try {
      const res = await api.act(body);
      if (res.status_code >= 400) {
        toast.error(res.message);
        return false;
      }
      toast.success(res.message);
      after?.();
      await refresh();
      return true;
    } catch (error: any) {
      toast.error(error?.response?.data?.message ?? i18n("Thao tác thất bại"));
      return false;
    } finally {
      setBusy(false);
    }
  };

  const members = useMemo(() => {
    const list = group?.members ?? [];
    const term = search.trim().toLowerCase();
    return term ? list.filter((m) => (m.name ?? "").toLowerCase().includes(term)) : list;
  }, [group?.members, search]);

  const confirmAction = async () => {
    if (!confirm) return;
    let ok = false;
    switch (confirm.kind) {
      case "remove":
        ok = await run({ action: "remove_members", user_ids: [confirm.member.id] });
        break;
      case "block":
        ok = await run({ action: "block_members", user_ids: [confirm.member.id] });
        break;
      case "deputy":
        ok = await run({ action: "add_deputies", user_ids: [confirm.member.id] });
        break;
      case "undeputy":
        ok = await run({ action: "remove_deputies", user_ids: [confirm.member.id] });
        break;
      case "transfer":
        ok = await run({ action: "transfer_owner", user_id: confirm.member.id, confirm_name: typedName });
        break;
      case "leave":
        ok = await run({ action: "leave", confirm_name: typedName }, onLeft);
        break;
      case "disperse":
        ok = await run({ action: "disperse", confirm_name: typedName }, onLeft);
        break;
    }
    if (ok) {
      setConfirm(null);
      setTypedName("");
    }
  };

  const needsName = confirm && ["transfer", "leave", "disperse"].includes(confirm.kind);
  const confirmText: Record<Confirm["kind"], { title: string; body: string; button: string }> = {
    remove: { title: "Mời ra khỏi nhóm", body: "Người này sẽ bị xóa khỏi nhóm trên Zalo.", button: "Mời ra" },
    block: {
      title: "Chặn khỏi nhóm",
      body: "Người này bị xóa khỏi nhóm và không vào lại được bằng link mời cho tới khi được bỏ chặn.",
      button: "Chặn",
    },
    deputy: { title: "Đặt làm phó nhóm", body: "Phó nhóm được duyệt, mời ra và quản lý thành viên.", button: "Đặt làm phó nhóm" },
    undeputy: { title: "Gỡ phó nhóm", body: "Người này trở lại làm thành viên thường.", button: "Gỡ" },
    transfer: {
      title: "Chuyển quyền trưởng nhóm",
      body: "Tài khoản sẽ thành phó nhóm và mất quyền trưởng nhóm. Không lấy lại được nếu trưởng nhóm mới không trả.",
      button: "Chuyển quyền",
    },
    leave: {
      title: "Rời nhóm",
      body: "Tài khoản Zalo sẽ rời nhóm và không nhận tin của nhóm nữa. Lịch sử đã lưu vẫn giữ.",
      button: "Rời nhóm",
    },
    disperse: {
      title: "Giải tán nhóm",
      body: "Nhóm bị xóa trên Zalo với mọi thành viên. Không hoàn tác được.",
      button: "Giải tán",
    },
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="flex w-full flex-col gap-0 p-0 sm:max-w-md">
        <SheetHeader className="border-b p-4">
          {group ? (
            <div className="flex items-center gap-3 pr-6">
              <Avatar className="size-12">
                {group.avatar && <AvatarImage src={group.avatar} alt="" />}
                <AvatarFallback>
                  <Users className="size-5" />
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <SheetTitle className="truncate">{group.name ?? i18n("Nhóm Zalo")}</SheetTitle>
                <SheetDescription className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span>{i18n("{n} thành viên", { n: asText(group.total_members) })}</span>
                  <Badge variant="outline" className="gap-1 text-[10px] font-normal">
                    {myRole === "owner" ? <Crown className="size-3" /> : myRole === "deputy" ? <Shield className="size-3" /> : null}
                    {i18n("Tài khoản là {role}", { role: asText(ROLE_LABEL[myRole].toLowerCase()) })}
                  </Badge>
                </SheetDescription>
              </div>
            </div>
          ) : (
            <>
              <SheetTitle>{i18n("Thông tin nhóm")}</SheetTitle>
              <SheetDescription>{i18n("Đang tải từ Zalo...")}</SheetDescription>
            </>
          )}
        </SheetHeader>

        {detail.isLoading ? (
          <div className="space-y-3 p-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-10 w-full" />
            ))}
          </div>
        ) : detail.isError || !group ? (
          <div className="space-y-3 p-4 text-sm">
            <p>{(detail.error as Error)?.message ?? i18n("Không đọc được thông tin nhóm")}</p>
            <Button size="sm" variant="outline" onClick={() => void detail.refetch()}>
              {i18n("Thử lại")}
            </Button>
          </div>
        ) : (
          <Tabs value={tab} onValueChange={setTab} className="flex min-h-0 flex-1 flex-col">
            <TabsList className="mx-4 mt-3 flex h-auto w-auto">
              <TabsTrigger value="members" className="flex-1 px-1.5 text-xs">{i18n("Thành viên")}</TabsTrigger>
              <TabsTrigger value="pending" className="flex-1 px-1.5 text-xs" disabled={!zaloAdmin}>
                {i18n("Chờ duyệt")}
                {group.pending_count > 0 && (
                  <span className="ml-1 rounded-full bg-amber-500/20 px-1.5 text-[10px] text-amber-700 dark:text-amber-300">
                    {group.pending_count}
                  </span>
                )}
              </TabsTrigger>
              <TabsTrigger value="link" className="flex-1 px-1.5 text-xs">{i18n("Link mời")}</TabsTrigger>
              <TabsTrigger value="settings" className="flex-1 px-1.5 text-xs">{i18n("Cài đặt")}</TabsTrigger>
            </TabsList>

            {!zaloAdmin && (
              <p className="mx-4 mt-3 rounded-lg border border-amber-500/40 bg-amber-500/10 p-2 text-xs">
                {i18n("Tài khoản Zalo này là thành viên thường nên Zalo chỉ cho thêm người (nếu nhóm cho phép) và rời nhóm.")}
              </p>
            )}

            <TabsContent value="members" className="flex min-h-0 flex-1 flex-col gap-2 px-4 pt-3">
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Search className="text-muted-foreground absolute top-2.5 left-2.5 size-4" />
                  <Input
                    className="pl-8"
                    value={search}
                    placeholder={i18n("Tìm trong {n} người đã tải", { n: asText(group.members.length) })}
                    onChange={(event) => setSearch(event.target.value)}
                  />
                </div>
                {canManageMembers && (
                  <Button variant="outline" onClick={() => setAdding(true)}>
                    <UserPlus className="size-4" />
                    {i18n("Thêm")}
                  </Button>
                )}
              </div>
              {group.listed_members === 0 && (
                <p className="text-muted-foreground text-sm">
                  {i18n("Nhóm ẩn danh sách thành viên với tài khoản này.")}
                </p>
              )}
              <ul className="-mx-1 min-h-0 flex-1 divide-y overflow-y-auto">
                {members.map((member) => {
                  // Zalo: phó nhóm chỉ mời ra thành viên thường; trưởng nhóm làm được với mọi người trừ chính mình
                  const canRemove = memberOps && (isOwner || member.role === "member");
                  const hasActions = !member.is_me && member.role !== "owner" && (canRemove || adminOps);
                  return (
                  <li key={member.id} className="flex items-center gap-3 px-1 py-2">
                    <Avatar className="size-9">
                      {member.avatar && <AvatarImage src={member.avatar} alt="" />}
                      <AvatarFallback className="text-xs">{initials(member.name)}</AvatarFallback>
                    </Avatar>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">
                        {member.name ?? i18n("Thành viên")}
                        {member.is_me && <span className="text-muted-foreground font-normal"> ({i18n("tài khoản này")})</span>}
                      </p>
                      {member.role !== "member" && (
                        <Badge variant="outline" className="mt-0.5 gap-1 text-[10px]">
                          {member.role === "owner" ? <Crown className="size-3" /> : <Shield className="size-3" />}
                          {i18n(ROLE_LABEL[member.role])}
                        </Badge>
                      )}
                    </div>
                    {hasActions && (
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button size="icon" variant="ghost" className="size-8" aria-label={i18n("Thao tác")}>
                            <MoreHorizontal className="size-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          {adminOps && member.role === "member" && (
                            <DropdownMenuItem onClick={() => setConfirm({ kind: "deputy", member })}>
                              <Shield className="size-4" />
                              {i18n("Đặt làm phó nhóm")}
                            </DropdownMenuItem>
                          )}
                          {adminOps && member.role === "deputy" && (
                            <DropdownMenuItem onClick={() => setConfirm({ kind: "undeputy", member })}>
                              <ShieldOff className="size-4" />
                              {i18n("Gỡ phó nhóm")}
                            </DropdownMenuItem>
                          )}
                          {adminOps && (
                            <DropdownMenuItem onClick={() => setConfirm({ kind: "transfer", member })}>
                              <Crown className="size-4" />
                              {i18n("Chuyển quyền trưởng nhóm")}
                            </DropdownMenuItem>
                          )}
                          {canRemove && (
                            <>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem onClick={() => setConfirm({ kind: "remove", member })}>
                                <UserMinus className="size-4" />
                                {i18n("Mời ra khỏi nhóm")}
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                className="text-destructive"
                                onClick={() => setConfirm({ kind: "block", member })}
                              >
                                <Ban className="size-4 text-destructive" />
                                {i18n("Chặn khỏi nhóm")}
                              </DropdownMenuItem>
                            </>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    )}
                  </li>
                  );
                })}
              </ul>
              {group.has_more && !search && (
                <Button variant="ghost" size="sm" disabled={detail.isFetching} onClick={() => setPages((p) => p + 1)}>
                  {detail.isFetching && <Loader2 className="size-4 animate-spin" />}
                  {i18n("Tải thêm thành viên")}
                </Button>
              )}
            </TabsContent>

            <TabsContent value="pending" className="min-h-0 flex-1 overflow-y-auto px-4 pt-3">
              {tab === "pending" && (
                <PendingList api={api} queryKey={queryKey} canReview={memberOps} onRun={run} busy={busy} />
              )}
            </TabsContent>

            <TabsContent value="link" className="px-4 pt-3">
              {tab === "link" && <LinkBlock api={api} queryKey={queryKey} canChange={memberOps} onRun={run} busy={busy} />}
            </TabsContent>

            <TabsContent value="settings" className="min-h-0 flex-1 space-y-5 overflow-y-auto px-4 pt-3 pb-6">
              <RenameBlock group={group} canRename={canManageMembers && (zaloAdmin || !group.settings.blockName)} onRun={run} busy={busy} />
              <SettingsBlock group={group} canChange={adminOps} onRun={run} busy={busy} />
              <div className="space-y-2 rounded-lg border border-red-500/30 p-3">
                <p className="text-sm font-medium text-red-600 dark:text-red-400">{i18n("Vùng nguy hiểm")}</p>
                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={!canAdmin || busy}
                    onClick={() => {
                      setTypedName("");
                      setConfirm({ kind: "leave" });
                    }}
                  >
                    <LogOut className="size-4" />
                    {i18n("Rời nhóm")}
                  </Button>
                  {isOwner && (
                    <Button
                      size="sm"
                      variant="destructive"
                      disabled={!canAdmin || busy}
                      onClick={() => {
                        setTypedName("");
                        setConfirm({ kind: "disperse" });
                      }}
                    >
                      <Trash2 className="size-4" />
                      {i18n("Giải tán nhóm")}
                    </Button>
                  )}
                </div>
                {!canAdmin && (
                  <p className="text-muted-foreground text-xs">{i18n("Bạn chưa có quyền quản trị nhóm.")}</p>
                )}
              </div>
            </TabsContent>
          </Tabs>
        )}

        <Dialog open={confirm !== null} onOpenChange={(value) => !value && !busy && setConfirm(null)}>
          <DialogContent className="sm:max-w-md">
            {confirm && (
              <>
                <DialogHeader>
                  <DialogTitle>{i18n(confirmText[confirm.kind].title)}</DialogTitle>
                  <DialogDescription>
                    {"member" in confirm && (
                      <span className="text-foreground font-medium">{confirm.member.name ?? i18n("Thành viên")}: </span>
                    )}
                    {i18n(confirmText[confirm.kind].body)}
                  </DialogDescription>
                </DialogHeader>
                {needsName && (
                  <div className="space-y-1.5">
                    <Label htmlFor="zalo-group-confirm">
                      {i18n("Gõ lại tên nhóm để xác nhận:")} <span className="font-semibold">{group?.name}</span>
                    </Label>
                    <Input id="zalo-group-confirm" value={typedName} onChange={(e) => setTypedName(e.target.value)} />
                  </div>
                )}
                <DialogFooter>
                  <Button variant="ghost" disabled={busy} onClick={() => setConfirm(null)}>
                    {i18n("Hủy")}
                  </Button>
                  <Button
                    variant={["block", "transfer", "leave", "disperse", "remove"].includes(confirm.kind) ? "destructive" : "default"}
                    disabled={busy || (needsName ? typedName.trim() !== (group?.name ?? "").trim() : false)}
                    onClick={() => void confirmAction()}
                  >
                    {busy && <Loader2 className="size-4 animate-spin" />}
                    {i18n(confirmText[confirm.kind].button)}
                  </Button>
                </DialogFooter>
              </>
            )}
          </DialogContent>
        </Dialog>

        <AddMembersDialog
          open={adding}
          onOpenChange={setAdding}
          api={api}
          channelId={group?.channel_id}
          busy={busy}
          onAdd={(ids) => run({ action: "add_members", user_ids: ids }, () => setAdding(false))}
        />
      </SheetContent>
    </Sheet>
  );
}

type RunFn = (body: ZaloGroupActionBody, after?: () => void) => Promise<boolean>;

function PendingList({
  api,
  queryKey,
  canReview,
  onRun,
  busy,
}: {
  api: ZaloGroupApi;
  queryKey: readonly unknown[];
  canReview: boolean;
  onRun: RunFn;
  busy: boolean;
}) {
  const { tx: i18n } = useLocale();
  const pending = useQuery({
    queryKey: [...queryKey, "pending"],
    queryFn: async () => {
      const res = await api.pending();
      if (res.status_code >= 400) throw new Error(res.message);
      return res.data.users;
    },
    retry: false,
  });
  if (pending.isLoading) return <Skeleton className="h-16 w-full" />;
  if (pending.isError) return <p className="text-sm">{(pending.error as Error).message}</p>;
  const users = pending.data ?? [];
  if (!users.length) return <p className="text-muted-foreground text-sm">{i18n("Không có yêu cầu nào đang chờ.")}</p>;
  return (
    <div className="space-y-2">
      {canReview && users.length > 1 && (
        <Button size="sm" variant="outline" disabled={busy} onClick={() => void onRun({ action: "approve_pending", user_ids: users.map((u) => u.id) })}>
          <Check className="size-4" />
          {i18n("Duyệt tất cả ({n})", { n: asText(users.length) })}
        </Button>
      )}
      <ul className="divide-y">
        {users.map((user) => (
          <li key={user.id} className="flex items-center gap-3 py-2">
            <Avatar className="size-9">
              {user.avatar && <AvatarImage src={user.avatar} alt="" />}
              <AvatarFallback className="text-xs">{initials(user.name)}</AvatarFallback>
            </Avatar>
            <p className="min-w-0 flex-1 truncate text-sm">{user.name ?? user.id}</p>
            {canReview && (
              <div className="flex gap-1">
                <Button size="sm" disabled={busy} onClick={() => void onRun({ action: "approve_pending", user_ids: [user.id] })}>
                  {i18n("Duyệt")}
                </Button>
                <Button
                  size="icon"
                  variant="ghost"
                  className="size-8"
                  aria-label={i18n("Từ chối")}
                  disabled={busy}
                  onClick={() => void onRun({ action: "reject_pending", user_ids: [user.id] })}
                >
                  <X className="size-4" />
                </Button>
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

function LinkBlock({
  api,
  queryKey,
  canChange,
  onRun,
  busy,
}: {
  api: ZaloGroupApi;
  queryKey: readonly unknown[];
  canChange: boolean;
  onRun: RunFn;
  busy: boolean;
}) {
  const { tx: i18n } = useLocale();
  const link = useQuery({
    queryKey: [...queryKey, "link"],
    queryFn: async () => {
      const res = await api.link();
      if (res.status_code >= 400) throw new Error(res.message);
      return res.data;
    },
    retry: false,
  });
  if (link.isLoading) return <Skeleton className="h-16 w-full" />;
  if (link.isError) return <p className="text-sm">{(link.error as Error).message}</p>;
  const data = link.data;
  return (
    <div className="space-y-3">
      {data?.enabled && data.link ? (
        <div className="flex gap-2">
          <Input readOnly value={data.link} />
          <Button
            variant="outline"
            size="icon"
            aria-label={i18n("Sao chép")}
            onClick={() => {
              void navigator.clipboard.writeText(data.link ?? "");
              toast.success(i18n("Đã sao chép link mời"));
            }}
          >
            <Copy className="size-4" />
          </Button>
        </div>
      ) : (
        <p className="text-muted-foreground text-sm">{i18n("Nhóm đang tắt link mời.")}</p>
      )}
      {canChange && (
        <Button
          size="sm"
          variant={data?.enabled ? "outline" : "default"}
          disabled={busy}
          onClick={() => void onRun({ action: data?.enabled ? "disable_link" : "enable_link" })}
        >
          <Link2 className="size-4" />
          {data?.enabled ? i18n("Tắt link mời") : i18n("Bật link mời")}
        </Button>
      )}
    </div>
  );
}

function RenameBlock({ group, canRename, onRun, busy }: { group: ZaloGroupDetail; canRename: boolean; onRun: RunFn; busy: boolean }) {
  const { tx: i18n } = useLocale();
  const [name, setName] = useState(group.name ?? "");
  const changed = name.trim() && name.trim() !== (group.name ?? "").trim();
  return (
    <div className="space-y-1.5">
      <Label htmlFor="zalo-group-name">{i18n("Tên nhóm")}</Label>
      <div className="flex gap-2">
        <Input id="zalo-group-name" value={name} maxLength={100} disabled={!canRename} onChange={(e) => setName(e.target.value)} />
        <Button disabled={!canRename || !changed || busy} onClick={() => void onRun({ action: "rename", name: name.trim() })}>
          {i18n("Lưu")}
        </Button>
      </div>
    </div>
  );
}

function SettingsBlock({ group, canChange, onRun, busy }: { group: ZaloGroupDetail; canChange: boolean; onRun: RunFn; busy: boolean }) {
  const { tx: i18n } = useLocale();
  const [draft, setDraft] = useState<ZaloGroupSettings>(group.settings);
  const changed = SETTING_LABELS.some(({ key }) => draft[key] !== group.settings[key]);
  return (
    <div className="space-y-2">
      <p className="text-sm font-medium">{i18n("Quyền trong nhóm")}</p>
      {!canChange && <p className="text-muted-foreground text-xs">{i18n("Chỉ trưởng nhóm đổi được các cài đặt này.")}</p>}
      <ul className="space-y-2">
        {SETTING_LABELS.map(({ key, label }) => (
          <li key={key} className="flex items-center justify-between gap-3">
            <span className="text-sm">{i18n(label)}</span>
            <Switch
              checked={draft[key]}
              disabled={!canChange || busy}
              onCheckedChange={(value) => setDraft((prev) => ({ ...prev, [key]: value }))}
            />
          </li>
        ))}
      </ul>
      {canChange && (
        <Button
          size="sm"
          disabled={!changed || busy}
          onClick={() => {
            const settings: Partial<ZaloGroupSettings> = {};
            SETTING_LABELS.forEach(({ key }) => {
              if (draft[key] !== group.settings[key]) settings[key] = draft[key];
            });
            void onRun({ action: "update_settings", settings });
          }}
        >
          {i18n("Lưu cài đặt")}
        </Button>
      )}
    </div>
  );
}

function AddMembersDialog({
  open,
  onOpenChange,
  api,
  channelId,
  busy,
  onAdd,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  api: ZaloGroupApi;
  channelId?: string;
  busy: boolean;
  onAdd: (ids: string[]) => Promise<boolean>;
}) {
  const { tx: i18n } = useLocale();
  const [phone, setPhone] = useState("");
  const [finding, setFinding] = useState(false);
  const [found, setFound] = useState<ZaloUserBrief[]>([]);

  const find = async () => {
    setFinding(true);
    try {
      const res = await api.findUser(phone.trim(), channelId);
      if (res.status_code >= 400) {
        toast.error(res.message);
        return;
      }
      setFound((prev) => (prev.some((u) => u.id === res.data.id) ? prev : [...prev, res.data]));
      setPhone("");
    } catch (error: any) {
      toast.error(error?.response?.data?.message ?? i18n("Không tìm được"));
    } finally {
      setFinding(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(value) => {
        if (busy) return;
        if (!value) setFound([]);
        onOpenChange(value);
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{i18n("Thêm thành viên")}</DialogTitle>
          <DialogDescription>
            {i18n("Tìm theo số điện thoại đăng ký Zalo. Người đã chặn tìm qua số điện thoại sẽ không hiện.")}
          </DialogDescription>
        </DialogHeader>
        <div className="flex gap-2">
          <Input
            value={phone}
            inputMode="tel"
            placeholder="0912 345 678"
            onChange={(e) => setPhone(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && phone.trim()) void find();
            }}
          />
          <Button variant="outline" disabled={!phone.trim() || finding} onClick={() => void find()}>
            {finding ? <Loader2 className="size-4 animate-spin" /> : <Search className="size-4" />}
            {i18n("Tìm")}
          </Button>
        </div>
        {found.length > 0 && (
          <ul className="divide-y rounded-lg border">
            {found.map((user) => (
              <li key={user.id} className="flex items-center gap-3 p-2">
                <Avatar className="size-8">
                  {user.avatar && <AvatarImage src={user.avatar} alt="" />}
                  <AvatarFallback className="text-xs">{initials(user.name)}</AvatarFallback>
                </Avatar>
                <span className="min-w-0 flex-1 truncate text-sm">{user.name ?? user.id}</span>
                <Button
                  size="icon"
                  variant="ghost"
                  className="size-7"
                  aria-label={i18n("Bỏ")}
                  onClick={() => setFound((prev) => prev.filter((u) => u.id !== user.id))}
                >
                  <X className="size-4" />
                </Button>
              </li>
            ))}
          </ul>
        )}
        <DialogFooter>
          <Button
            disabled={!found.length || busy}
            onClick={async () => {
              if (await onAdd(found.map((u) => u.id))) setFound([]);
            }}
          >
            {busy && <Loader2 className="size-4 animate-spin" />}
            {i18n("Thêm {n} người vào nhóm", { n: asText(found.length) })}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
