"use client";


import { useLocale } from "@/contexts/locale-context";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Check, Eye, EyeOff, Loader2, X } from "lucide-react";
import { useId, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { setAccessToken } from "@/lib/auth";
import { cn } from "@/lib/utils";
import { authService } from "@/services/auth/profile";

type Field = "current" | "next" | "confirm";

function PasswordInput({
  id,
  label,
  value,
  onChange,
  error,
  autoComplete,
  autoFocus,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  autoComplete: string;
  autoFocus?: boolean;
}) {
  const { tx: i18n } = useLocale();
  const [visible, setVisible] = useState(false);
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{i18n(label)}</Label>
      <div className="relative">
        <Input
          id={id}
          type={visible ? "text" : "password"}
          value={value}
          autoComplete={autoComplete}
          autoFocus={autoFocus}
          onChange={(event) => onChange(event.target.value)}
          aria-invalid={!!error}
          aria-describedby={error ? `${id}-error` : undefined}
          className="pr-10"
          maxLength={128}
        />
        <button
          type="button"
          onClick={() => setVisible((current) => !current)}
          className="text-muted-foreground hover:text-foreground focus-visible:ring-ring/50 absolute top-1/2 right-1 flex size-8 -translate-y-1/2 items-center justify-center rounded-md outline-none focus-visible:ring-2"
          aria-label={visible ? i18n("Ẩn mật khẩu") : i18n("Hiện mật khẩu")}
        >
          {visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
        </button>
      </div>
      {error ? (
        <p id={`${id}-error`} className="text-destructive text-xs">
          {error}
        </p>
      ) : null}
    </div>
  );
}

function rules(current: string, next: string) {
  return [
    { ok: next.length >= 8, label: "Ít nhất 8 ký tự" },
    { ok: /[A-Z]/.test(next), label: "Có chữ hoa" },
    { ok: /[a-z]/.test(next), label: "Có chữ thường" },
    { ok: /[0-9]/.test(next), label: "Có chữ số" },
    { ok: next.length > 0 && next !== current, label: "Khác mật khẩu hiện tại" },
  ];
}

/**
 * Đổi mật khẩu khi đang đăng nhập. Thành công thì thiết bị này nhận phiên mới (không phải đăng nhập lại) và
 * các thiết bị khác bị đăng xuất.
 */
export function ChangePasswordForm({ onDone, autoFocus }: { onDone?: () => void; autoFocus?: boolean }) {
  const { tx: i18n } = useLocale();
  const id = useId();
  const queryClient = useQueryClient();
  const [values, setValues] = useState<Record<Field, string>>({ current: "", next: "", confirm: "" });
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [submitted, setSubmitted] = useState(false);
  const checks = rules(values.current, values.next);
  const strongEnough = checks.every((rule) => rule.ok);

  const set = (field: Field) => (value: string) => {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  };

  const mutation = useMutation({
    mutationFn: () => authService.changePassword({ current_password: values.current, new_password: values.next }),
    onSuccess: (result) => {
      if (result.status_code >= 400 || !result.data?.access_token) {
        const field = result.data?.field === "new_password" ? "next" : result.data?.field === "current_password" ? "current" : null;
        const message =
          result.message ||
          // Lỗi kiểm tra dữ liệu của FastAPI (422) không có message
          "Mật khẩu mới chưa đạt yêu cầu";
        if (field) setErrors({ [field]: message });
        else toast.error(message);
        return;
      }
      setAccessToken(result.data.access_token);
      void queryClient.invalidateQueries({ queryKey: ["me"] });
      toast.success(i18n("Đã đổi mật khẩu"), { description: i18n("Các thiết bị khác đã được đăng xuất.") });
      setValues({ current: "", next: "", confirm: "" });
      setSubmitted(false);
      onDone?.();
    },
    onError: () => toast.error(i18n("Chưa đổi được mật khẩu. Bạn thử lại nhé.")),
  });

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    setSubmitted(true);
    const nextErrors: Partial<Record<Field, string>> = {};
    if (!values.current) nextErrors.current = "Nhập mật khẩu hiện tại";
    if (!strongEnough) nextErrors.next = "Mật khẩu mới chưa đạt các yêu cầu bên dưới";
    if (values.confirm !== values.next) nextErrors.confirm = "Mật khẩu nhập lại chưa khớp";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length === 0) mutation.mutate();
  };

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <PasswordInput
        id={`${id}-current`}
        label={i18n("Mật khẩu hiện tại")}
        value={values.current}
        onChange={set("current")}
        error={errors.current}
        autoComplete="current-password"
        autoFocus={autoFocus}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <PasswordInput
          id={`${id}-next`}
          label={i18n("Mật khẩu mới")}
          value={values.next}
          onChange={set("next")}
          error={errors.next}
          autoComplete="new-password"
        />
        <PasswordInput
          id={`${id}-confirm`}
          label={i18n("Nhập lại mật khẩu mới")}
          value={values.confirm}
          onChange={set("confirm")}
          error={errors.confirm}
          autoComplete="new-password"
        />
      </div>
      <ul className="grid grid-cols-2 gap-x-4 gap-y-1 sm:grid-cols-3" aria-label={i18n("Yêu cầu mật khẩu")}>
        {checks.map((rule) => (
          <li
            key={rule.label}
            className={cn(
              "flex items-center gap-1.5 text-xs",
              rule.ok
                ? "text-emerald-600 dark:text-emerald-400"
                : submitted
                  ? "text-destructive"
                  : "text-muted-foreground",
            )}
          >
            {rule.ok ? <Check className="size-3.5 shrink-0" /> : <X className="size-3.5 shrink-0" />}
            {i18n(rule.label)}
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <p className="text-muted-foreground text-xs">{i18n("Đổi xong, các thiết bị khác sẽ phải đăng nhập lại.")}</p>
        <Button type="submit" disabled={mutation.isPending}>
          {mutation.isPending ? <Loader2 className="size-4 animate-spin" /> : null}
          {i18n("Đổi mật khẩu")}
        </Button>
      </div>
    </form>
  );
}
