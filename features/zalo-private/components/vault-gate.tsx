"use client";

import { Check, Copy, KeyRound, Loader2, Lock, ShieldCheck, TriangleAlert } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useLocale } from "@/contexts/locale-context";
import { usePrivateVault } from "../vault";

const MIN_PASSWORD = 8;

function Card({ icon: Icon, title, children }: { icon: typeof Lock; title: string; children: React.ReactNode }) {
  return (
    <div className="bg-card mx-auto w-full max-w-md space-y-4 rounded-2xl border p-6">
      <div className="flex items-center gap-3">
        <span className="flex size-10 items-center justify-center rounded-full bg-blue-500/15 text-blue-600 dark:text-blue-400">
          <Icon className="size-5" />
        </span>
        <h2 className="text-lg font-semibold">{title}</h2>
      </div>
      {children}
    </div>
  );
}

function PasswordPair({
  password,
  confirm,
  setPassword,
  setConfirm,
  label,
}: {
  password: string;
  confirm: string;
  setPassword: (v: string) => void;
  setConfirm: (v: string) => void;
  label: string;
}) {
  const { tx: i18n } = useLocale();
  return (
    <div className="space-y-3">
      <div className="space-y-1.5">
        <Label htmlFor="vault-password">{i18n(label)}</Label>
        <Input
          id="vault-password"
          type="password"
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <p className="text-muted-foreground text-xs">
          {i18n("Tối thiểu {n} ký tự. Không dùng lại mật khẩu đăng nhập.", { n: String(MIN_PASSWORD) })}
        </p>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="vault-confirm">{i18n("Nhập lại")}</Label>
        <Input
          id="vault-confirm"
          type="password"
          autoComplete="new-password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
        />
      </div>
    </div>
  );
}

const pairValid = (password: string, confirm: string) => password.length >= MIN_PASSWORD && password === confirm;

/** Hiện mã khôi phục đúng một lần. */
function RecoveryCode({ code, onDone }: { code: string; onDone: () => void }) {
  const { tx: i18n } = useLocale();
  const [saved, setSaved] = useState(false);
  return (
    <Card icon={KeyRound} title={i18n("Lưu mã khôi phục")}>
      <p className="text-sm">
        {i18n("Quên mật khẩu hộp thư thì chỉ mã này mở lại được tin đã lưu. Hệ thống không giữ bản nào và không ai cấp lại được.")}
      </p>
      <div className="flex items-center gap-2 rounded-lg border bg-muted/40 p-3">
        <code className="flex-1 font-mono text-base tracking-wider break-all">{code}</code>
        <Button
          size="icon"
          variant="ghost"
          aria-label={i18n("Sao chép")}
          onClick={() => {
            void navigator.clipboard.writeText(code);
            toast.success(i18n("Đã sao chép mã khôi phục"));
          }}
        >
          <Copy className="size-4" />
        </Button>
      </div>
      <label className="flex cursor-pointer items-start gap-2 text-sm">
        <Checkbox checked={saved} onCheckedChange={(v) => setSaved(v === true)} />
        <span>{i18n("Tôi đã chép mã này vào nơi an toàn.")}</span>
      </label>
      <Button className="w-full" disabled={!saved} onClick={onDone}>
        <Check className="size-4" />
        {i18n("Tiếp tục")}
      </Button>
    </Card>
  );
}

function CreateVault({ onCreated }: { onCreated: (code: string) => void }) {
  const { tx: i18n } = useLocale();
  const vault = usePrivateVault();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <Card icon={ShieldCheck} title={i18n("Tạo hộp thư Zalo riêng")}>
      <ul className="text-muted-foreground list-disc space-y-1 pl-5 text-sm">
        <li>{i18n("Tin Zalo của bạn được mã hóa bằng khóa chỉ trình duyệt của bạn mở được.")}</li>
        <li>{i18n("Quản trị viên doanh nghiệp, Super Admin và người vận hành máy chủ không đọc được tin đã lưu.")}</li>
        <li>{i18n("Tin riêng không vào hộp thư chung, tìm kiếm, báo cáo hay AI.")}</li>
      </ul>
      <PasswordPair
        password={password}
        confirm={confirm}
        setPassword={setPassword}
        setConfirm={setConfirm}
        label="Mật khẩu hộp thư"
      />
      <Button
        className="w-full"
        disabled={!pairValid(password, confirm) || busy}
        onClick={async () => {
          setBusy(true);
          try {
            onCreated(await vault.create(password));
          } catch (error: any) {
            toast.error(error?.message ?? i18n("Không tạo được hộp thư"));
          } finally {
            setBusy(false);
          }
        }}
      >
        {busy && <Loader2 className="size-4 animate-spin" />}
        {i18n("Tạo hộp thư")}
      </Button>
      <p className="text-muted-foreground text-xs">
        {i18n("Lưu ý: để nhận tin khi bạn không mở trang, máy chủ giữ phiên Zalo và thấy tin mới trong khoảnh khắc trước khi mã hóa. Người có toàn quyền máy chủ cố ý can thiệp vẫn có thể đọc tin mới.")}
      </p>
    </Card>
  );
}

function UnlockVault({ onRecreated }: { onRecreated: (code: string) => void }) {
  const { tx: i18n } = useLocale();
  const vault = usePrivateVault();
  const [mode, setMode] = useState<"password" | "recovery" | "reset">("password");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [resetOk, setResetOk] = useState(false);
  const [busy, setBusy] = useState(false);

  const attempt = async (work: () => Promise<void>) => {
    setBusy(true);
    try {
      await work();
    } catch (error: any) {
      toast.error(error?.message ?? i18n("Không mở được hộp thư"));
    } finally {
      setBusy(false);
    }
  };

  if (mode === "recovery") {
    return (
      <Card icon={KeyRound} title={i18n("Mở bằng mã khôi phục")}>
        <div className="space-y-1.5">
          <Label htmlFor="vault-code">{i18n("Mã khôi phục")}</Label>
          <Input id="vault-code" value={code} placeholder="XXXXX-XXXXX-XXXXX-XXXXX-XXXXX" onChange={(e) => setCode(e.target.value)} />
        </div>
        <PasswordPair
          password={newPassword}
          confirm={confirm}
          setPassword={setNewPassword}
          setConfirm={setConfirm}
          label="Mật khẩu hộp thư mới"
        />
        <Button
          className="w-full"
          disabled={!code.trim() || !pairValid(newPassword, confirm) || busy}
          onClick={() => void attempt(() => vault.recover(code, newPassword))}
        >
          {busy && <Loader2 className="size-4 animate-spin" />}
          {i18n("Mở và đặt mật khẩu mới")}
        </Button>
        <div className="flex justify-between text-sm">
          <button type="button" className="text-primary hover:underline" onClick={() => setMode("password")}>
            {i18n("Dùng mật khẩu")}
          </button>
          <button type="button" className="text-muted-foreground hover:underline" onClick={() => setMode("reset")}>
            {i18n("Mất cả mã khôi phục?")}
          </button>
        </div>
      </Card>
    );
  }

  if (mode === "reset") {
    return (
      <Card icon={TriangleAlert} title={i18n("Tạo lại hộp thư")}>
        <p className="text-sm">
          {i18n("Không ai mở lại được tin cũ khi đã mất cả mật khẩu lẫn mã khôi phục. Tạo lại sẽ gỡ tài khoản Zalo đang nối và xóa hẳn mọi tin đã lưu; tin gốc vẫn còn trong ứng dụng Zalo của bạn.")}
        </p>
        <PasswordPair
          password={newPassword}
          confirm={confirm}
          setPassword={setNewPassword}
          setConfirm={setConfirm}
          label="Mật khẩu hộp thư mới"
        />
        <label className="flex cursor-pointer items-start gap-2 text-sm">
          <Checkbox checked={resetOk} onCheckedChange={(v) => setResetOk(v === true)} />
          <span>{i18n("Tôi hiểu tin đã lưu sẽ bị xóa.")}</span>
        </label>
        <Button
          className="w-full"
          variant="destructive"
          disabled={!pairValid(newPassword, confirm) || !resetOk || busy}
          onClick={() => void attempt(async () => onRecreated(await vault.create(newPassword, true)))}
        >
          {busy && <Loader2 className="size-4 animate-spin" />}
          {i18n("Xóa và tạo hộp thư mới")}
        </Button>
        <button type="button" className="text-primary text-sm hover:underline" onClick={() => setMode("password")}>
          {i18n("Quay lại")}
        </button>
      </Card>
    );
  }

  return (
    <Card icon={Lock} title={i18n("Mở hộp thư Zalo riêng")}>
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (password) void attempt(() => vault.unlock(password));
        }}
      >
        <div className="space-y-1.5">
          <Label htmlFor="vault-unlock">{i18n("Mật khẩu hộp thư")}</Label>
          <Input
            id="vault-unlock"
            type="password"
            autoComplete="current-password"
            autoFocus
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
        <Button type="submit" className="w-full" disabled={!password || busy}>
          {busy && <Loader2 className="size-4 animate-spin" />}
          {i18n("Mở khóa")}
        </Button>
      </form>
      <p className="text-muted-foreground text-xs">
        {i18n("Khóa chỉ mở trong tab này; đóng tab là phải nhập lại.")}
      </p>
      <button type="button" className="text-primary text-sm hover:underline" onClick={() => setMode("recovery")}>
        {i18n("Quên mật khẩu? Dùng mã khôi phục")}
      </button>
    </Card>
  );
}

/** Chặn nội dung cho tới khi hộp thư được mở khóa. */
export function VaultGate({ children }: { children: React.ReactNode }) {
  const { tx: i18n } = useLocale();
  const vault = usePrivateVault();
  const [recovery, setRecovery] = useState<string | null>(null);

  if (recovery) return <RecoveryCode code={recovery} onDone={() => setRecovery(null)} />;
  if (vault.status === "loading") {
    return (
      <div className="text-muted-foreground flex items-center justify-center gap-2 py-16 text-sm">
        <Loader2 className="size-4 animate-spin" />
        {i18n("Đang tải...")}
      </div>
    );
  }
  if (vault.status === "error") return <p className="py-16 text-center text-sm">{vault.error}</p>;
  if (vault.status === "none") return <CreateVault onCreated={setRecovery} />;
  if (vault.status === "locked") return <UnlockVault onRecreated={setRecovery} />;
  return <>{children}</>;
}
