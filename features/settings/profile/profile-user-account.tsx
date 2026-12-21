"use client";



import { asText } from "@/lib/i18n/translate";
import { useLocale } from "@/contexts/locale-context";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Building2,
  Camera,
  ChevronDown,
  KeyRound,
  Loader2,
  Lock,
  ShieldCheck,
  Trash2,
  Upload,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { ContentSection } from "@/components/content-section";
import { UserAvatar } from "@/components/user-avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { MODEL_GROUPS, PERMISSION_MODELS, permissionLabel } from "@/constants/permission-labels";
import { SettingGroup } from "@/features/settings/appearance/setting-primitives";
import { ChangePasswordForm } from "@/features/settings/security/change-password-form";
import { useMe } from "@/hooks/user/use-me";
import { AvatarImageError, prepareAvatar } from "@/lib/image/avatar-image";
import { cn } from "@/lib/utils";
import { authService, type ProfileFields } from "@/services/auth/profile";
import { getTwoFactorStatusApi } from "@/services/auth/two-factor";

const ROLE_NAMES: Record<string, string> = {
  admin: "Quản trị nền tảng",
  "admin-partner": "Quản trị doanh nghiệp",
  user: "Nhân viên",
};

const LIMITS = { fullname: 100, phone: 30, job_title: 100, bio: 500 } as const;
type FormValues = Required<Pick<ProfileFields, "fullname" | "phone" | "job_title" | "bio">>;

function validate(values: FormValues): Partial<Record<keyof FormValues, string>> {
  const errors: Partial<Record<keyof FormValues, string>> = {};
  if (!values.fullname.trim()) errors.fullname = "Nhập họ và tên";
  const phone = values.phone.trim();
  if (phone) {
    const digits = phone.replace(/\D/g, "");
    if (!/^\+?[0-9 .\-()]{8,20}$/.test(phone) || digits.length < 8 || digits.length > 15) {
      errors.phone = "Số điện thoại chưa đúng, ví dụ 0912 345 678 hoặc +84 912 345 678";
    }
  }
  return errors;
}

function ReadOnlyField({ label, value, hint }: { label: string; value?: string | null; hint: string }) {
  const { tx: i18n } = useLocale();
  return (
    <div className="space-y-1.5">
      <Label className="text-muted-foreground flex items-center gap-1.5">
        {i18n(label)}
        <Lock className="size-3" aria-label={i18n("Không tự đổi được")} />
      </Label>
      <div className="bg-muted/50 text-foreground flex h-9 items-center truncate rounded-md border px-3 text-sm">
        {value || i18n("Chưa có")}
      </div>
      <p className="text-muted-foreground text-xs">{i18n(hint)}</p>
    </div>
  );
}

/** Ảnh đại diện lớn kèm nút đổi, gỡ. */
function AvatarEditor({
  userId,
  version,
  name,
}: {
  userId: string;
  version?: string | null;
  name: string;
}) {
  const { tx: i18n } = useLocale();
  const queryClient = useQueryClient();
  const inputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string>();
  useEffect(() => () => (preview ? URL.revokeObjectURL(preview) : undefined), [preview]);

  const upload = useMutation({
    mutationFn: async (file: File) => {
      const image = await prepareAvatar(file);
      setPreview(URL.createObjectURL(image));
      return authService.uploadAvatar(image);
    },
    onSuccess: async (result) => {
      if (result.status_code >= 400) {
        setPreview(undefined);
        toast.error(result.message);
        return;
      }
      await queryClient.invalidateQueries({ queryKey: ["me"] });
      setPreview(undefined);
      toast.success(i18n("Đã cập nhật ảnh đại diện"));
    },
    onError: (error) => {
      setPreview(undefined);
      toast.error(error instanceof AvatarImageError ? error.message : "Chưa tải được ảnh lên. Bạn thử lại nhé.");
    },
  });

  const remove = useMutation({
    mutationFn: () => authService.deleteAvatar(),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["me"] });
      toast.success(i18n("Đã gỡ ảnh đại diện"));
    },
    onError: () => toast.error(i18n("Chưa gỡ được ảnh. Bạn thử lại nhé.")),
  });

  const busy = upload.isPending || remove.isPending;
  return (
    <div className="flex items-end gap-4">
      <div className="relative shrink-0">
        <UserAvatar
          userId={userId}
          version={version}
          name={name}
          src={preview}
          className="ring-background size-20 ring-4 sm:size-24"
          fallbackClassName="bg-primary/10 text-primary text-2xl"
        />
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={busy}
          className="bg-background hover:bg-accent focus-visible:ring-ring/50 absolute -right-1 -bottom-1 flex size-8 items-center justify-center rounded-full border shadow-sm outline-none focus-visible:ring-[3px] disabled:opacity-60"
          aria-label={i18n("Đổi ảnh đại diện")}
        >
          {busy ? <Loader2 className="size-4 animate-spin" /> : <Camera className="size-4" />}
        </button>
      </div>
      <div className="flex min-w-0 flex-col gap-1.5 pb-1">
        <div className="flex gap-2">
          <Button type="button" variant="outline" size="sm" onClick={() => inputRef.current?.click()} disabled={busy}>
            <Upload className="size-3.5" />
            {version ? i18n("Đổi ảnh") : i18n("Tải ảnh lên")}
          </Button>
          {version ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="text-muted-foreground hover:text-destructive"
              onClick={() => remove.mutate()}
              disabled={busy}
              aria-label={i18n("Gỡ ảnh đại diện")}
            >
              <Trash2 className="size-3.5" />
              <span className="hidden sm:inline">{i18n("Gỡ ảnh")}</span>
            </Button>
          ) : null}
        </div>
        <p className="text-muted-foreground hidden text-xs sm:block">{i18n("JPG, PNG hoặc WebP. Ảnh được cắt vuông ở giữa.")}</p>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/*"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) upload.mutate(file);
        }}
      />
    </div>
  );
}

/** Quyền của tài khoản, gom theo nhóm tính năng giống màn Phân quyền. */
function PermissionSummary({ permissions }: { permissions: string[] }) {
  const { tx: i18n } = useLocale();
  const [open, setOpen] = useState(false);
  const groups = useMemo(() => {
    const byModel = new Map<string, string[]>();
    for (const name of permissions) {
      const model = (PERMISSION_MODELS as Record<string, string>)[name] ?? "khac";
      byModel.set(model, [...(byModel.get(model) ?? []), name]);
    }
    const known = new Set(MODEL_GROUPS.flatMap((group) => group.models.map(([model]) => model)));
    const result = MODEL_GROUPS.map((group) => ({
      label: group.label,
      names: group.models.flatMap(([model]) => byModel.get(model) ?? []),
    })).filter((group) => group.names.length > 0);
    const others = [...byModel.entries()].filter(([model]) => !known.has(model)).flatMap(([, names]) => names);
    if (others.length) result.push({ label: "Khác", names: others });
    return result;
  }, [permissions]);

  if (permissions.length === 0) {
    return <p className="text-muted-foreground text-sm">{i18n("Tài khoản chưa được gán quyền nào.")}</p>;
  }

  return (
    <Collapsible open={open} onOpenChange={setOpen}>
      <div className="flex flex-wrap gap-1.5">
        {groups.map((group) => (
          <Badge key={group.label} variant="secondary" className="font-normal">
            {i18n(group.label)}
            <span className="text-muted-foreground ml-1 tabular-nums">{group.names.length}</span>
          </Badge>
        ))}
      </div>
      <CollapsibleTrigger asChild>
        <Button type="button" variant="ghost" size="sm" className="mt-2 -ml-2 h-8">
          <ChevronDown className={cn("size-4 transition-transform", open && "rotate-180")} />
          {open ? i18n("Thu gọn") : i18n("Xem {length} quyền", { length: asText(permissions.length) })}
        </Button>
      </CollapsibleTrigger>
      <CollapsibleContent className="mt-2 space-y-3">
        {groups.map((group) => (
          <div key={group.label}>
            <div className="text-muted-foreground mb-1.5 text-xs font-medium tracking-wide uppercase">
              {i18n(group.label)}
            </div>
            <ul className="grid gap-x-4 gap-y-1 sm:grid-cols-2">
              {group.names.map((name) => (
                <li key={name} className="flex items-start gap-2 text-sm">
                  <ShieldCheck className="text-primary/70 mt-0.5 size-3.5 shrink-0" aria-hidden />
                  <span>{permissionLabel(name)}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </CollapsibleContent>
    </Collapsible>
  );
}

export default function SettingsProfilePage() {
  const { tx: i18n } = useLocale();
  const { data: me, isLoading } = useMe();
  const queryClient = useQueryClient();
  const [passwordOpen, setPasswordOpen] = useState(false);
  const { data: twoFactor } = useQuery({ queryKey: ["two-factor-status"], queryFn: getTwoFactorStatusApi });

  const saved: FormValues = useMemo(
    () => ({
      fullname: me?.fullname ?? "",
      phone: me?.phone ?? "",
      job_title: me?.job_title ?? "",
      bio: me?.bio ?? "",
    }),
    [me?.fullname, me?.phone, me?.job_title, me?.bio],
  );
  const [values, setValues] = useState<FormValues>(saved);
  const [errors, setErrors] = useState<Partial<Record<keyof FormValues, string>>>({});
  useEffect(() => setValues(saved), [saved]);

  const changed = (Object.keys(saved) as (keyof FormValues)[]).filter(
    (key) => values[key].trim() !== saved[key].trim(),
  );

  const save = useMutation({
    mutationFn: () =>
      authService.updateProfile(Object.fromEntries(changed.map((key) => [key, values[key].trim()]))),
    onSuccess: (result) => {
      if (result.status_code >= 400) {
        toast.error(result.message);
        return;
      }
      toast.success(i18n("Đã lưu hồ sơ"));
      void queryClient.invalidateQueries({ queryKey: ["me"] });
    },
    onError: () => toast.error(i18n("Chưa lưu được hồ sơ. Bạn thử lại nhé.")),
  });

  const set = (key: keyof FormValues) => (value: string) => {
    setValues((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const found = validate(values);
    setErrors(found);
    if (Object.keys(found).length === 0 && changed.length > 0) save.mutate();
  };

  if (isLoading || !me) {
    return (
      <ContentSection title={i18n("Hồ sơ")} desc="Thông tin cá nhân, ảnh đại diện và mật khẩu của bạn." innerClassName="lg:max-w-3xl">
        <div className="space-y-4">
          <Skeleton className="h-32 w-full rounded-xl" />
          <Skeleton className="h-72 w-full rounded-xl" />
        </div>
      </ContentSection>
    );
  }

  const displayName = me.fullname || me.username;
  const roleName = ROLE_NAMES[me.role] ?? me.role;
  const permissions = Array.isArray(me.permissions) ? me.permissions : [];

  return (
    <ContentSection
      title={i18n("Hồ sơ")}
      desc="Thông tin cá nhân, ảnh đại diện và mật khẩu của bạn."
      innerClassName="lg:max-w-3xl"
    >
      <div className="space-y-4">
        <section className="bg-card text-card-foreground overflow-hidden rounded-xl border shadow-xs">
          <div className="from-primary/15 via-primary/5 h-14 bg-gradient-to-r to-transparent sm:h-16" aria-hidden />
          <div className="-mt-8 px-4 pb-3 sm:-mt-10 sm:px-5">
            <AvatarEditor userId={me.id} version={me.avatar_version} name={displayName} />
          </div>
          <div className="space-y-1.5 px-4 pb-5 sm:px-5">
            <h2 className="text-xl font-semibold tracking-tight">{displayName}</h2>
            <div className="text-muted-foreground flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
              <span>@{me.username}</span>
              {me.job_title ? <span>{me.job_title}</span> : null}
              <Badge variant="outline" className="border-primary/40 text-primary gap-1 font-normal">
                <ShieldCheck className="size-3" />
                {roleName}
              </Badge>
              {me.tenant_name ? (
                <span className="inline-flex items-center gap-1">
                  <Building2 className="size-3.5" aria-hidden />
                  {me.tenant_name}
                </span>
              ) : null}
              {!me.is_active ? <Badge variant="destructive">{i18n("Ngừng hoạt động")}</Badge> : null}
            </div>
          </div>
        </section>

        <SettingGroup title={i18n("Thông tin cá nhân")} description={i18n("Đồng nghiệp trong doanh nghiệp thấy tên, chức danh và ảnh của bạn.")}>
          <form onSubmit={submit} className="space-y-4" noValidate>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="profile-fullname">{i18n("Họ và tên")}</Label>
                <Input
                  id="profile-fullname"
                  value={values.fullname}
                  onChange={(event) => set("fullname")(event.target.value)}
                  maxLength={LIMITS.fullname}
                  autoComplete="name"
                  aria-invalid={!!errors.fullname}
                />
                {errors.fullname ? <p className="text-destructive text-xs">{errors.fullname}</p> : null}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="profile-phone">{i18n("Số điện thoại")}</Label>
                <Input
                  id="profile-phone"
                  type="tel"
                  inputMode="tel"
                  value={values.phone}
                  onChange={(event) => set("phone")(event.target.value)}
                  maxLength={LIMITS.phone}
                  placeholder="0912 345 678"
                  autoComplete="tel"
                  aria-invalid={!!errors.phone}
                />
                {errors.phone ? <p className="text-destructive text-xs">{errors.phone}</p> : null}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="profile-title">{i18n("Chức danh")}</Label>
                <Input
                  id="profile-title"
                  value={values.job_title}
                  onChange={(event) => set("job_title")(event.target.value)}
                  maxLength={LIMITS.job_title}
                  placeholder={i18n("Chuyên viên chăm sóc khách hàng")}
                  autoComplete="organization-title"
                />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <div className="flex items-baseline justify-between">
                  <Label htmlFor="profile-bio">{i18n("Giới thiệu ngắn")}</Label>
                  <span className="text-muted-foreground text-xs tabular-nums">
                    {values.bio.length}/{LIMITS.bio}
                  </span>
                </div>
                <Textarea
                  id="profile-bio"
                  value={values.bio}
                  onChange={(event) => set("bio")(event.target.value)}
                  maxLength={LIMITS.bio}
                  rows={3}
                  placeholder={i18n("Phụ trách khách hàng doanh nghiệp khu vực phía Bắc")}
                />
              </div>
              <ReadOnlyField label={i18n("Tên đăng nhập")} value={me.username} hint={i18n("Dùng khi đăng nhập, không đổi được.")} />
              <ReadOnlyField label="Email" value={me.email} hint={i18n("Nhờ quản trị viên đổi nếu cần.")} />
            </div>
            <div className="flex flex-wrap items-center justify-end gap-2 border-t pt-4">
              {changed.length > 0 ? (
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => {
                    setValues(saved);
                    setErrors({});
                  }}
                  disabled={save.isPending}
                >
                  {i18n("Hủy thay đổi")}
                </Button>
              ) : null}
              <Button type="submit" disabled={changed.length === 0 || save.isPending}>
                {save.isPending ? <Loader2 className="size-4 animate-spin" /> : null}
                {i18n("Lưu thay đổi")}
              </Button>
            </div>
          </form>
        </SettingGroup>

        <SettingGroup title={i18n("Đăng nhập và bảo mật")} description={i18n("Mật khẩu và xác thực hai lớp của tài khoản này.")}>
          <div className="divide-y rounded-lg border">
            <div className="flex flex-wrap items-center justify-between gap-3 p-3">
              <div className="flex min-w-0 items-center gap-3">
                <span className="bg-muted flex size-9 shrink-0 items-center justify-center rounded-lg">
                  <KeyRound className="size-4" aria-hidden />
                </span>
                <div className="min-w-0">
                  <div className="text-sm font-medium">{i18n("Mật khẩu")}</div>
                  <div className="text-muted-foreground text-xs">{i18n("Đổi xong, các thiết bị khác phải đăng nhập lại.")}</div>
                </div>
              </div>
              <Button type="button" variant="outline" size="sm" onClick={() => setPasswordOpen(true)}>
                {i18n("Đổi mật khẩu")}
              </Button>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 p-3">
              <div className="flex min-w-0 items-center gap-3">
                <span className="bg-muted flex size-9 shrink-0 items-center justify-center rounded-lg">
                  <ShieldCheck className="size-4" aria-hidden />
                </span>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-sm font-medium">
                    {i18n("Xác thực hai lớp")}
                    {twoFactor ? (
                      <Badge
                        variant="outline"
                        className={cn(
                          "font-normal",
                          twoFactor.enabled
                            ? "border-emerald-500/50 text-emerald-600 dark:text-emerald-400"
                            : "text-muted-foreground",
                        )}
                      >
                        {twoFactor.enabled ? i18n("Đang bật") : i18n("Chưa bật")}
                      </Badge>
                    ) : null}
                  </div>
                  <div className="text-muted-foreground text-xs">{i18n("Thêm mã từ điện thoại mỗi lần đăng nhập.")}</div>
                </div>
              </div>
              <Button asChild variant="ghost" size="sm">
                <Link href="/settings/account">{twoFactor?.enabled ? i18n("Quản lý") : i18n("Bật")}</Link>
              </Button>
            </div>
          </div>
        </SettingGroup>

        <SettingGroup
          title={i18n("Vai trò và quyền hạn")}
          description={i18n("Do quản trị viên doanh nghiệp cấu hình trên màn Phân quyền.")}
          action={
            <Badge variant="outline" className="border-primary/40 text-primary shrink-0 gap-1 font-normal">
              <ShieldCheck className="size-3" />
              {roleName}
            </Badge>
          }
        >
          <PermissionSummary permissions={permissions} />
        </SettingGroup>
      </div>

      <Dialog open={passwordOpen} onOpenChange={setPasswordOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{i18n("Đổi mật khẩu")}</DialogTitle>
            <DialogDescription>{i18n("Thiết bị này vẫn đăng nhập. Các thiết bị khác sẽ phải đăng nhập lại.")}</DialogDescription>
          </DialogHeader>
          <ChangePasswordForm autoFocus onDone={() => setPasswordOpen(false)} />
        </DialogContent>
      </Dialog>
    </ContentSection>
  );
}
