"use client";



import { tr } from "@/lib/i18n/translate";
import { useLocale } from "@/contexts/locale-context";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  disableTwoFactorApi,
  enableTwoFactorApi,
  getTwoFactorStatusApi,
  setupTwoFactorApi,
  type TwoFactorSetup,
} from "@/services/auth/two-factor";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

const STATUS_KEY = ["two-factor-status"];

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : tr("Có lỗi xảy ra");
}

export function TwoFactorSettings() {
  const { tx: i18n } = useLocale();
  const queryClient = useQueryClient();
  const { data: status, isLoading, isError } = useQuery({
    queryKey: STATUS_KEY,
    queryFn: getTwoFactorStatusApi,
  });

  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [setup, setSetup] = useState<TwoFactorSetup | null>(null);
  const [recoveryCodes, setRecoveryCodes] = useState<string[] | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  const run = async (action: () => Promise<void>) => {
    try {
      setIsBusy(true);
      await action();
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setIsBusy(false);
    }
  };

  const resetFields = () => {
    setPassword("");
    setCode("");
  };

  const startSetup = () =>
    run(async () => {
      setSetup(await setupTwoFactorApi(password));
      resetFields();
    });

  const confirmEnable = () =>
    run(async () => {
      const result = await enableTwoFactorApi(code.trim());
      setRecoveryCodes(result.recovery_codes);
      setSetup(null);
      resetFields();
      toast.success(i18n("Đã bật xác thực hai lớp"));
      await queryClient.invalidateQueries({ queryKey: STATUS_KEY });
    });

  const confirmDisable = () =>
    run(async () => {
      await disableTwoFactorApi(password, code.trim());
      resetFields();
      setRecoveryCodes(null);
      toast.success(i18n("Đã tắt xác thực hai lớp"));
      await queryClient.invalidateQueries({ queryKey: STATUS_KEY });
    });

  if (isLoading) {
    return <Loader2 className="size-5 animate-spin text-muted-foreground" />;
  }

  if (isError || !status) {
    return (
      <p className="text-sm text-destructive">
        {i18n("Không lấy được trạng thái xác thực hai lớp.")}
      </p>
    );
  }

  const passwordField = (
    <div className="space-y-2">
      <Label htmlFor="two-factor-password">{i18n("Mật khẩu hiện tại")}</Label>
      <Input
        id="two-factor-password"
        type="password"
        autoComplete="current-password"
        value={password}
        disabled={isBusy}
        onChange={(event) => setPassword(event.target.value)}
      />
    </div>
  );

  return (
    <div className="max-w-xl space-y-6">
      <div className="flex items-center justify-between rounded-lg border p-4">
        <div className="space-y-0.5">
          <p className="font-medium">{i18n("Xác thực hai lớp qua ứng dụng")}</p>
          <p className="text-sm text-muted-foreground">
            {i18n("Khi đăng nhập cần thêm mã từ Google Authenticator, Microsoft Authenticator hoặc ứng dụng tương tự.")}
          </p>
        </div>
        <Badge variant={status.enabled ? "default" : "secondary"}>
          {status.enabled ? i18n("Đang bật") : i18n("Đang tắt")}
        </Badge>
      </div>

      {recoveryCodes && (
        <div className="space-y-3 rounded-lg border p-4">
          <p className="font-medium">{i18n("Mã khôi phục")}</p>
          <p className="text-sm text-muted-foreground">
            {i18n("Lưu các mã này ở nơi an toàn. Mỗi mã dùng được một lần khi mất điện thoại và sẽ không hiển thị lại.")}
          </p>
          <div className="grid grid-cols-2 gap-2 font-mono text-sm">
            {recoveryCodes.map((item) => (
              <span key={item}>{item}</span>
            ))}
          </div>
          <Button
            type="button"
            variant="outline"
            onClick={() => setRecoveryCodes(null)}
          >
            {i18n("Tôi đã lưu")}
          </Button>
        </div>
      )}

      {status.enabled && !recoveryCodes && (
        <div className="space-y-4 rounded-lg border p-4">
          <p className="text-sm text-muted-foreground">
            {i18n("Còn")} {status.recovery_codes_left} {i18n("mã khôi phục. Để tắt, nhập mật khẩu và mã từ ứng dụng hoặc một mã khôi phục.")}
          </p>
          {passwordField}
          <div className="space-y-2">
            <Label htmlFor="two-factor-disable-code">{i18n("Mã xác thực")}</Label>
            <Input
              id="two-factor-disable-code"
              autoComplete="one-time-code"
              value={code}
              disabled={isBusy}
              onChange={(event) => setCode(event.target.value)}
            />
          </div>
          <Button
            type="button"
            variant="destructive"
            disabled={isBusy || !password || code.trim().length < 6}
            onClick={confirmDisable}
          >
            {i18n("Tắt xác thực hai lớp")}
          </Button>
        </div>
      )}

      {!status.enabled && !setup && (
        <div className="space-y-4 rounded-lg border p-4">
          {passwordField}
          <Button
            type="button"
            disabled={isBusy || !password}
            onClick={startSetup}
          >
            {i18n("Bắt đầu thiết lập")}
          </Button>
        </div>
      )}

      {!status.enabled && setup && (
        <div className="space-y-4 rounded-lg border p-4">
          <div className="space-y-2">
            <p className="text-sm text-muted-foreground">
              {i18n("Trong ứng dụng xác thực, chọn nhập khóa thủ công rồi dán khóa dưới đây, loại khóa theo thời gian. Trên điện thoại có thể bấm liên kết để mở thẳng ứng dụng.")}
            </p>
            <code className="block break-all rounded-md bg-muted p-3 text-sm">
              {setup.secret}
            </code>
            <a
              href={setup.otpauth_uri}
              className="text-sm text-primary underline"
            >
              {i18n("Mở trong ứng dụng xác thực")}
            </a>
          </div>
          <div className="space-y-2">
            <Label htmlFor="two-factor-enable-code">{i18n("Mã 6 số từ ứng dụng")}</Label>
            <Input
              id="two-factor-enable-code"
              inputMode="numeric"
              maxLength={6}
              autoComplete="one-time-code"
              value={code}
              disabled={isBusy}
              onChange={(event) => setCode(event.target.value)}
            />
          </div>
          <Button
            type="button"
            disabled={isBusy || code.trim().length !== 6}
            onClick={confirmEnable}
          >
            {i18n("Bật xác thực hai lớp")}
          </Button>
        </div>
      )}
    </div>
  );
}
