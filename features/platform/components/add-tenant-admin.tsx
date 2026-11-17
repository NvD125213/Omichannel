"use client";


import { useLocale } from "@/contexts/locale-context";
import { UserPlus } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useCreateTenantAdmin } from "@/hooks/platform/use-platform";

/** Tạo tài khoản admin-partner (level Manager) cho doanh nghiệp đã có, kể cả doanh nghiệp chưa có ai. */
export function AddTenantAdminDialog({
  tenantId,
  tenantName,
}: {
  tenantId: string;
  tenantName: string;
}) {
  const { tx: i18n } = useLocale();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ username: "", fullname: "", email: "", password: "" });
  const create = useCreateTenantAdmin(tenantId);

  const valid =
    form.username.trim().length >= 3 &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim()) &&
    form.password.length >= 6;

  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((current) => ({ ...current, [key]: e.target.value }));

  const submit = async () => {
    const res = (await create.mutateAsync({
      username: form.username.trim(),
      email: form.email.trim(),
      password: form.password,
      ...(form.fullname.trim() ? { fullname: form.fullname.trim() } : {}),
    })) as { status_code: number };
    if (res.status_code < 400) {
      setForm({ username: "", fullname: "", email: "", password: "" });
      setOpen(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm">
          <UserPlus className="size-4" /> {i18n("Thêm tài khoản quản trị")}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{i18n("Thêm tài khoản quản trị")}</DialogTitle>
          <DialogDescription>
            {i18n("Tài khoản có vai trò admin-partner của")} <span className="font-medium">{tenantName}</span>{i18n(": quản lý nhân viên, kênh chat và cài đặt của doanh nghiệp này.")}
          </DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="ta-username">{i18n("Tên đăng nhập")}</Label>
            <Input id="ta-username" autoComplete="off" value={form.username} onChange={set("username")} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="ta-fullname">{i18n("Họ tên")}</Label>
            <Input id="ta-fullname" value={form.fullname} onChange={set("fullname")} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="ta-email">Email</Label>
            <Input id="ta-email" type="email" autoComplete="off" value={form.email} onChange={set("email")} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="ta-password">{i18n("Mật khẩu")}</Label>
            <Input
              id="ta-password"
              type="password"
              autoComplete="new-password"
              placeholder={i18n("Tối thiểu 6 ký tự")}
              value={form.password}
              onChange={set("password")}
            />
          </div>
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => setOpen(false)}>
            {i18n("Hủy")}
          </Button>
          <Button type="button" disabled={!valid || create.isPending} onClick={() => void submit()}>
            {create.isPending ? i18n("Đang tạo...") : i18n("Tạo tài khoản")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
