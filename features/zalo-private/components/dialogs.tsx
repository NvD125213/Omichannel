"use client";

import { useQueryClient } from "@tanstack/react-query";
import { Check, Loader2, Plus, Search, Trash2, UserPlus, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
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
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useLocale } from "@/contexts/locale-context";
import { TicketCustomerSelect } from "@/features/tickets/ticket-list/components/ticket-customer-select";
import { asText } from "@/lib/i18n/translate";
import { cn } from "@/lib/utils";
import type { ZaloGroupApi, ZaloUserBrief } from "@/services/chatwoot/zalo-personal";
import {
  deletePrivateAccount,
  forwardPrivateMessage,
  privateFriendAction,
  privateGroupApi,
  sendPrivateToPhone,
  sharePrivateThread,
  type PrivateThread,
} from "@/services/zalo-private";
import { KEYS, initials, matches } from "../shared";
import { usePrivateVault } from "../vault";

const errorText = (error: any, fallback: string) => error?.response?.data?.message ?? error?.message ?? fallback;

export function ChangePasswordDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const { tx: i18n } = useLocale();
  const vault = usePrivateVault();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>{i18n("Đổi mật khẩu hộp thư")}</DialogTitle>
          <DialogDescription>{i18n("Mã khôi phục cũ vẫn dùng được.")}</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="vault-new">{i18n("Mật khẩu mới")}</Label>
            <Input id="vault-new" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="vault-new2">{i18n("Nhập lại")}</Label>
            <Input id="vault-new2" type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
          </div>
        </div>
        <DialogFooter>
          <Button
            disabled={password.length < 8 || password !== confirm}
            onClick={async () => {
              try {
                await vault.changePassword(password);
                toast.success(i18n("Đã đổi mật khẩu hộp thư"));
                onOpenChange(false);
                setPassword("");
                setConfirm("");
              } catch (error: any) {
                toast.error(errorText(error, "Không đổi được mật khẩu"));
              }
            }}
          >
            {i18n("Lưu")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function RemoveAccountDialog({
  open,
  onOpenChange,
  accountId,
  onRemoved,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  accountId: string;
  onRemoved: () => void;
}) {
  const { tx: i18n } = useLocale();
  const queryClient = useQueryClient();
  const [ok, setOk] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => setOk(false), [open]);
  return (
    <Dialog open={open} onOpenChange={(v) => !busy && onOpenChange(v)}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{i18n("Gỡ tài khoản Zalo")}</DialogTitle>
          <DialogDescription>
            {i18n("Hệ thống đăng xuất Zalo và xóa hẳn mọi tin đã lưu ở đây. Tin gốc vẫn còn trong ứng dụng Zalo của bạn.")}
          </DialogDescription>
        </DialogHeader>
        <label className="flex cursor-pointer items-start gap-2 text-sm">
          <Checkbox checked={ok} onCheckedChange={(v) => setOk(v === true)} />
          <span>{i18n("Tôi hiểu tin đã lưu sẽ bị xóa.")}</span>
        </label>
        <DialogFooter>
          <Button variant="ghost" disabled={busy} onClick={() => onOpenChange(false)}>
            {i18n("Hủy")}
          </Button>
          <Button
            variant="destructive"
            disabled={!ok || busy}
            onClick={async () => {
              setBusy(true);
              try {
                const res = await deletePrivateAccount(accountId);
                if (res.status_code >= 400) {
                  toast.error(res.message);
                  return;
                }
                toast.success(res.message);
                await queryClient.invalidateQueries({ queryKey: ["zalo-private"] });
                onOpenChange(false);
                onRemoved();
              } catch (error: any) {
                toast.error(errorText(error, "Không gỡ được tài khoản"));
              } finally {
                setBusy(false);
              }
            }}
          >
            {busy && <Loader2 className="size-4 animate-spin" />}
            <Trash2 className="size-4" />
            {i18n("Gỡ")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function ShareDialog({
  open,
  onOpenChange,
  thread,
  name,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  thread: PrivateThread;
  name: string;
}) {
  const { tx: i18n } = useLocale();
  const queryClient = useQueryClient();
  const [customerId, setCustomerId] = useState<string | undefined>();
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (open) setNote(String(i18n("Trao đổi qua Zalo với {name}.", { name: asText(name) })));
  }, [open, name, i18n]);
  return (
    <Dialog open={open} onOpenChange={(v) => !busy && onOpenChange(v)}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{i18n("Chia sẻ với doanh nghiệp")}</DialogTitle>
          <DialogDescription>
            {i18n("Ghi một ghi chú vào hồ sơ khách hàng để đồng nghiệp biết bạn đang trao đổi với khách qua Zalo. Tin nhắn không được chép sang; chỉ nội dung bạn viết dưới đây.")}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label>{i18n("Khách hàng")}</Label>
            <TicketCustomerSelect value={customerId} onChange={setCustomerId} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="zp-share-note">{i18n("Ghi chú")}</Label>
            <Textarea id="zp-share-note" rows={4} maxLength={2000} value={note} onChange={(e) => setNote(e.target.value)} />
          </div>
        </div>
        <DialogFooter>
          <Button
            disabled={!customerId || !note.trim() || busy}
            onClick={async () => {
              if (!customerId) return;
              setBusy(true);
              try {
                const res = await sharePrivateThread(thread.id, customerId, note.trim());
                if (res.status_code >= 400) {
                  toast.error(res.message);
                  return;
                }
                toast.success(i18n("Đã ghi vào hồ sơ {name}", { name: asText(res.data.customer_name) }));
                queryClient.invalidateQueries({ queryKey: KEYS.threads });
                onOpenChange(false);
              } catch (error: any) {
                toast.error(errorText(error, "Chưa chia sẻ được"));
              } finally {
                setBusy(false);
              }
            }}
          >
            {busy && <Loader2 className="size-4 animate-spin" />}
            {i18n("Ghi vào hồ sơ khách hàng")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function NewMessageDialog({ open, onOpenChange, channelId }: { open: boolean; onOpenChange: (v: boolean) => void; channelId: string }) {
  const { tx: i18n } = useLocale();
  const [phone, setPhone] = useState("");
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <Dialog open={open} onOpenChange={(v) => !busy && onOpenChange(v)}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{i18n("Nhắn tin theo số điện thoại")}</DialogTitle>
          <DialogDescription>{i18n("Nhắn cho một số đăng ký Zalo, kể cả chưa là bạn bè (nếu người đó cho phép người lạ nhắn tin).")}</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="zp-new-phone">{i18n("Số điện thoại")}</Label>
            <Input id="zp-new-phone" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="zp-new-text">{i18n("Tin nhắn")}</Label>
            <Textarea id="zp-new-text" rows={3} maxLength={4000} value={text} onChange={(e) => setText(e.target.value)} />
          </div>
        </div>
        <DialogFooter>
          <Button
            disabled={!phone.trim() || !text.trim() || busy}
            onClick={async () => {
              setBusy(true);
              try {
                const res = await sendPrivateToPhone(channelId, phone.trim(), text.trim());
                if (res.status_code >= 400) {
                  toast.error(res.message);
                  return;
                }
                toast.success(i18n("Đã gửi"));
                setPhone("");
                setText("");
                onOpenChange(false);
              } catch (error: any) {
                toast.error(errorText(error, "Chưa gửi được"));
              } finally {
                setBusy(false);
              }
            }}
          >
            {busy && <Loader2 className="size-4 animate-spin" />}
            {i18n("Gửi")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** Tìm người theo số điện thoại và gửi lời mời kết bạn kèm lời nhắn. */
export function AddFriendDialog({ open, onOpenChange, channelId }: { open: boolean; onOpenChange: (v: boolean) => void; channelId: string }) {
  const { tx: i18n } = useLocale();
  const queryClient = useQueryClient();
  const [phone, setPhone] = useState("");
  const [found, setFound] = useState<ZaloUserBrief | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const api = useMemo(() => privateGroupApi("", channelId), [channelId]);
  const close = (v: boolean) => {
    if (busy) return;
    if (!v) {
      setPhone("");
      setFound(null);
      setMessage("");
    }
    onOpenChange(v);
  };
  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{i18n("Thêm bạn")}</DialogTitle>
          <DialogDescription>{i18n("Tìm theo số điện thoại đăng ký Zalo rồi gửi lời mời kết bạn.")}</DialogDescription>
        </DialogHeader>
        <div className="flex gap-2">
          <Input
            inputMode="tel"
            value={phone}
            placeholder="0912 345 678"
            onChange={(e) => setPhone(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && phone.trim()) (e.currentTarget.nextElementSibling as HTMLButtonElement | null)?.click();
            }}
          />
          <Button
            variant="outline"
            disabled={!phone.trim() || busy}
            onClick={async () => {
              setBusy(true);
              try {
                const res = await api.findUser(phone.trim());
                if (res.status_code >= 400) toast.error(res.message);
                else setFound(res.data);
              } catch (error: any) {
                toast.error(errorText(error, "Không tìm được"));
              } finally {
                setBusy(false);
              }
            }}
          >
            {busy ? <Loader2 className="size-4 animate-spin" /> : <Search className="size-4" />}
            {i18n("Tìm")}
          </Button>
        </div>
        {found && (
          <div className="space-y-3">
            <div className="flex items-center gap-3 rounded-lg border p-2">
              <Avatar className="size-10">
                {found.avatar && <AvatarImage src={found.avatar} alt="" />}
                <AvatarFallback className="text-xs">{initials(found.name)}</AvatarFallback>
              </Avatar>
              <span className="text-sm font-medium">{found.name ?? found.id}</span>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="zp-friend-msg">{i18n("Lời nhắn")}</Label>
              <Input id="zp-friend-msg" maxLength={150} value={message} placeholder={i18n("Xin chào, kết bạn với mình nhé!")} onChange={(e) => setMessage(e.target.value)} />
            </div>
          </div>
        )}
        <DialogFooter>
          <Button
            disabled={!found || busy}
            onClick={async () => {
              if (!found) return;
              setBusy(true);
              try {
                const res = await privateFriendAction(channelId, "send", found.id, { message: message.trim() || undefined });
                if (res.status_code >= 400) {
                  toast.error(res.message);
                  return;
                }
                toast.success(res.message);
                queryClient.invalidateQueries({ queryKey: KEYS.requests(channelId) });
                setBusy(false);
                close(false);
              } catch (error: any) {
                toast.error(errorText(error, "Chưa gửi được lời mời"));
              } finally {
                setBusy(false);
              }
            }}
          >
            <UserPlus className="size-4" />
            {i18n("Gửi lời mời kết bạn")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export interface ForwardOption {
  key: string;
  thread_type: "user" | "group";
  thread_id: string;
  name: string;
  avatar: string | null;
}

/** Chuyển tiếp chữ của một tin tới nhiều cuộc trò chuyện hoặc bạn bè (tối đa 20). */
export function ForwardDialog({
  open,
  onOpenChange,
  threadId,
  text,
  options,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  threadId: string;
  text: string;
  options: ForwardOption[];
}) {
  const { tx: i18n } = useLocale();
  const [term, setTerm] = useState("");
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (open) {
      setPicked(new Set());
      setTerm("");
    }
  }, [open]);
  const list = useMemo(() => options.filter((o) => matches(term, o.name)).slice(0, 200), [options, term]);
  return (
    <Dialog open={open} onOpenChange={(v) => !busy && onOpenChange(v)}>
      <DialogContent className="flex max-h-[85vh] flex-col sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{i18n("Chuyển tiếp tin nhắn")}</DialogTitle>
          <DialogDescription className="line-clamp-2">{text}</DialogDescription>
        </DialogHeader>
        <div className="relative">
          <Search className="text-muted-foreground absolute top-2.5 left-2.5 size-4" />
          <Input className="pl-8" value={term} placeholder={i18n("Tìm bạn bè, nhóm")} onChange={(e) => setTerm(e.target.value)} />
        </div>
        <ul className="-mx-1 min-h-0 flex-1 overflow-y-auto">
          {list.map((option) => {
            const on = picked.has(option.key);
            return (
              <li key={option.key}>
                <button
                  type="button"
                  className={cn("hover:bg-muted flex w-full items-center gap-3 rounded-md px-2 py-1.5 text-left", on && "bg-muted")}
                  onClick={() =>
                    setPicked((prev) => {
                      const next = new Set(prev);
                      if (next.has(option.key)) next.delete(option.key);
                      else if (next.size < 20) next.add(option.key);
                      return next;
                    })
                  }
                >
                  <Avatar className="size-8">
                    {option.avatar && <AvatarImage src={option.avatar} alt="" />}
                    <AvatarFallback className="text-[10px]">{initials(option.name)}</AvatarFallback>
                  </Avatar>
                  <span className="min-w-0 flex-1 truncate text-sm">{option.name}</span>
                  {option.thread_type === "group" && <span className="text-muted-foreground text-xs">{i18n("Nhóm")}</span>}
                  <span className={cn("flex size-5 items-center justify-center rounded-full border", on && "bg-primary text-primary-foreground border-primary")}>
                    {on && <Check className="size-3" />}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
        <DialogFooter>
          <Button
            disabled={!picked.size || busy}
            onClick={async () => {
              setBusy(true);
              try {
                const targets = options
                  .filter((o) => picked.has(o.key))
                  .map((o) => ({ thread_type: o.thread_type, thread_id: o.thread_id }));
                const res = await forwardPrivateMessage(threadId, text, targets);
                if (res.status_code >= 400) {
                  toast.error(res.message);
                  return;
                }
                toast.success(res.message);
                onOpenChange(false);
              } catch (error: any) {
                toast.error(errorText(error, "Chưa chuyển tiếp được"));
              } finally {
                setBusy(false);
              }
            }}
          >
            {busy && <Loader2 className="size-4 animate-spin" />}
            {i18n("Gửi tới {n} nơi", { n: asText(picked.size) })}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

const POLL_EXPIRY: { value: string; label: string; ms: number }[] = [
  { value: "none", label: "Không hết hạn", ms: 0 },
  { value: "1d", label: "1 ngày", ms: 86_400_000 },
  { value: "3d", label: "3 ngày", ms: 3 * 86_400_000 },
  { value: "7d", label: "7 ngày", ms: 7 * 86_400_000 },
];

/** Tạo bình chọn trong nhóm Zalo (dùng chung cho Zalo riêng và nhóm của kênh dùng chung). */
export function PollDialog({ open, onOpenChange, api }: { open: boolean; onOpenChange: (v: boolean) => void; api: ZaloGroupApi }) {
  const { tx: i18n } = useLocale();
  const [question, setQuestion] = useState("");
  const [options, setOptions] = useState<string[]>(["", ""]);
  const [multi, setMulti] = useState(false);
  const [addOption, setAddOption] = useState(true);
  const [anonymous, setAnonymous] = useState(false);
  const [expiry, setExpiry] = useState("none");
  const [busy, setBusy] = useState(false);
  const filled = options.map((o) => o.trim()).filter(Boolean);
  const reset = () => {
    setQuestion("");
    setOptions(["", ""]);
    setMulti(false);
    setAddOption(true);
    setAnonymous(false);
    setExpiry("none");
  };
  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        if (busy) return;
        if (!v) reset();
        onOpenChange(v);
      }}
    >
      <DialogContent className="flex max-h-[90vh] flex-col sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{i18n("Tạo bình chọn")}</DialogTitle>
          <DialogDescription>{i18n("Bình chọn hiện trong nhóm Zalo, thành viên chọn ngay trong ứng dụng Zalo.")}</DialogDescription>
        </DialogHeader>
        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto">
          <div className="space-y-1.5">
            <Label htmlFor="zp-poll-q">{i18n("Câu hỏi")}</Label>
            <Input id="zp-poll-q" maxLength={200} value={question} onChange={(e) => setQuestion(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>{i18n("Lựa chọn")}</Label>
            {options.map((option, i) => (
              <div key={i} className="flex gap-2">
                <Input
                  value={option}
                  maxLength={100}
                  placeholder={String(i18n("Lựa chọn {n}", { n: asText(i + 1) }))}
                  onChange={(e) => setOptions((prev) => prev.map((o, j) => (j === i ? e.target.value : o)))}
                />
                {options.length > 2 && (
                  <Button size="icon" variant="ghost" aria-label={i18n("Bỏ lựa chọn")} onClick={() => setOptions((prev) => prev.filter((_, j) => j !== i))}>
                    <X className="size-4" />
                  </Button>
                )}
              </div>
            ))}
            {options.length < 20 && (
              <Button size="sm" variant="ghost" onClick={() => setOptions((prev) => [...prev, ""])}>
                <Plus className="size-4" />
                {i18n("Thêm lựa chọn")}
              </Button>
            )}
          </div>
          <div className="space-y-2 rounded-lg border p-3">
            {[
              { label: "Cho chọn nhiều phương án", value: multi, set: setMulti },
              { label: "Thành viên được thêm phương án", value: addOption, set: setAddOption },
              { label: "Ẩn người bình chọn", value: anonymous, set: setAnonymous },
            ].map((item) => (
              <label key={item.label} className="flex items-center justify-between gap-3 text-sm">
                {i18n(item.label)}
                <Switch checked={item.value} onCheckedChange={item.set} />
              </label>
            ))}
            <div className="flex items-center justify-between gap-3 text-sm">
              {i18n("Thời hạn")}
              <div className="flex gap-1">
                {POLL_EXPIRY.map((option) => (
                  <Button
                    key={option.value}
                    type="button"
                    size="sm"
                    variant={expiry === option.value ? "secondary" : "ghost"}
                    className="h-7 px-2 text-xs"
                    onClick={() => setExpiry(option.value)}
                  >
                    {i18n(option.label)}
                  </Button>
                ))}
              </div>
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button
            disabled={!question.trim() || filled.length < 2 || busy}
            onClick={async () => {
              setBusy(true);
              try {
                const ms = POLL_EXPIRY.find((o) => o.value === expiry)?.ms ?? 0;
                const res = await api.act({
                  action: "create_poll",
                  question: question.trim(),
                  options: filled,
                  allow_multi: multi,
                  allow_add_option: addOption,
                  anonymous,
                  expired_time: ms ? Date.now() + ms : undefined,
                });
                if (res.status_code >= 400) {
                  toast.error(res.message);
                  return;
                }
                toast.success(res.message);
                setBusy(false);
                reset();
                onOpenChange(false);
              } catch (error: any) {
                toast.error(errorText(error, "Chưa tạo được bình chọn"));
              } finally {
                setBusy(false);
              }
            }}
          >
            {busy && <Loader2 className="size-4 animate-spin" />}
            {i18n("Tạo bình chọn")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
