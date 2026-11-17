"use client";


import { useLocale } from "@/contexts/locale-context";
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
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import {
  userDefaultValues,
  userFormSchema,
  userPasswordSchema,
  type UserFormValues,
} from "../utils/schema";
import { useCreateUser, useUpdateUser } from "@/hooks/user/use-action-user";
import { useGetRoles } from "@/hooks/role/use-get-role";
import { useGetLevels } from "@/hooks/level/use-get-level";
import { useMe } from "@/hooks/user/use-me";
import type { User } from "../utils/schema";
import { removeEmptyFields } from "@/utils/remove-field-empty";
import { useGetTenants } from "@/hooks/tenant/use-get-tenant";
import { PERMISSIONS } from "@/constants/permission";

interface UserFormDialogProps {
  user?: User | null;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export function UserFormDialog({
  user,
  open: controlledOpen,
  onOpenChange,
}: UserFormDialogProps) {
  const { tx: i18n } = useLocale();
  const [internalOpen, setInternalOpen] = useState(false);
  const isControlled =
    controlledOpen !== undefined && onOpenChange !== undefined;
  const open = isControlled ? controlledOpen : internalOpen;
  const setOpen = isControlled ? onOpenChange : setInternalOpen;
  const { data: currentUser } = useMe();

  const isEditMode = !!user;

  const createUserMutation = useCreateUser();
  const updateUserMutation = useUpdateUser();

  const canGetTenants =
    currentUser?.permissions?.includes(PERMISSIONS.VIEW_TENANTS) ||
    currentUser?.permissions?.includes("get_tenants");

  const tenantsQueryParams = useMemo(
    () => ({
      page: 1,
      page_size: 100,
      is_active: 1,
    }),
    [],
  );

  const { data: tenantsData, isLoading: isLoadingTenants } = useGetTenants(
    tenantsQueryParams,
    { enabled: open && Boolean(canGetTenants) },
  );

  const form = useForm<UserFormValues>({
    resolver: zodResolver(userFormSchema),
    defaultValues: {
      ...userDefaultValues,
      password: "",
    },
  });

  const watchedTenantId = useWatch({
    control: form.control,
    name: "tenant_id",
  });
  const selectedTenantId =
    watchedTenantId ||
    (isEditMode ? user?.tenant_id || "" : "") ||
    (!canGetTenants ? currentUser?.tenant_id || "" : "");
  const hasTenant = Boolean(selectedTenantId);

  const { data: rolesData, isLoading: isLoadingRoles } = useGetRoles(
    { tenant_id: selectedTenantId },
    { enabled: open && hasTenant },
  );

  const { data: levelsData, isLoading: isLoadingLevels } = useGetLevels(
    {},
    { enabled: open && hasTenant },
  );

  useEffect(() => {
    if (!open) return;

    if (user) {
      form.reset({
        id: user.id,
        username: user.username,
        email: user.email,
        fullname: user.fullname,
        role_id: user.role_id || "",
        level_id: user.level_id || "",
        tenant_id: user.tenant_id,
        is_active: user.is_active,
        webphone_enabled: user.webphone_enabled ?? false,
        password: "",
      });
      return;
    }

    form.reset({
      ...userDefaultValues,
      password: "",
      tenant_id: canGetTenants ? "" : currentUser?.tenant_id || "",
    });
  }, [user, open, form, currentUser, canGetTenants]);

  useEffect(() => {
    if (!open || !user || !rolesData) return;
    if (form.getValues("role_id")) return;
    if (!user.role) return;

    const roleObj = rolesData.roles?.find(
      (r) => r.name.toLowerCase() === user.role.toLowerCase(),
    );
    if (roleObj) form.setValue("role_id", roleObj.id);
  }, [open, user, rolesData, form]);

  useEffect(() => {
    if (!open || !user || !levelsData) return;
    if (form.getValues("level_id")) return;
    if (!user.level) return;

    const levelObj = levelsData.levels?.find(
      (l) => l.name.toLowerCase() === user.level.toLowerCase(),
    );
    if (levelObj) form.setValue("level_id", levelObj.id);
  }, [open, user, levelsData, form]);

  function onSubmit(data: UserFormValues) {
    if (!isEditMode) {
      const passwordResult = userPasswordSchema.safeParse(data.password ?? "");
      if (!passwordResult.success) {
        form.setError("password", {
          message:
            passwordResult.error.issues[0]?.message ?? "Mật khẩu không hợp lệ",
        });
        return;
      }
    }

    const payload = removeEmptyFields(data);

    if (isEditMode) {
      updateUserMutation.mutate(payload as UserFormValues, {
        onSuccess: () => {
          form.reset();
          setOpen(false);
        },
      });
    } else {
      createUserMutation.mutate(payload as UserFormValues, {
        onSuccess: () => {
          form.reset();
          setOpen(false);
        },
      });
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {/* Only show trigger button when not controlled */}
      {!isControlled && (
        <DialogTrigger asChild>
          <Button className="cursor-pointer">
            <Plus className="size-4" />
            {i18n("Thêm người dùng")}
          </Button>
        </DialogTrigger>
      )}
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            {isEditMode ? i18n("Sửa người dùng") : i18n("Thêm người dùng")}
          </DialogTitle>
          <DialogDescription>
            {isEditMode
              ? i18n("Cập nhật thông tin người dùng. Nhấn lưu khi hoàn tất.")
              : i18n("Tạo tài khoản người dùng mới. Nhấn lưu khi hoàn tất.")}
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-1 gap-4">
              <FormField
                control={form.control}
                name="fullname"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{i18n("Họ tên người dùng")}</FormLabel>
                    <FormControl>
                      <Input placeholder={i18n("Nhập họ tên người dùng")} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email</FormLabel>
                    <FormControl>
                      <Input placeholder={i18n("Nhập địa chỉ email")} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="username"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{i18n("Tên đăng nhập")}</FormLabel>
                    <FormControl>
                      <Input placeholder={i18n("Nhập tên đăng nhập")} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      {i18n("Mật khẩu")} {isEditMode && i18n("(Để trống nếu không đổi)")}
                    </FormLabel>
                    <FormControl>
                      <Input
                        type={isEditMode ? "password" : "text"}
                        placeholder={
                          isEditMode
                            ? i18n("Nhập mật khẩu mới (nếu muốn đổi)")
                            : i18n("Nhập mật khẩu")
                        }
                        {...field}
                      />
                    </FormControl>

                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              {canGetTenants ? (
                <FormField
                  control={form.control}
                  name="tenant_id"
                  render={({ field }) => (
                    <FormItem className="col-span-2">
                      <FormLabel>{i18n("Doanh nghiệp")}</FormLabel>
                      <Select
                        onValueChange={(value) => {
                          field.onChange(value);
                          form.setValue("role_id", "");
                        }}
                        value={field.value}
                        disabled={isLoadingTenants}
                      >
                        <FormControl>
                          <SelectTrigger className="w-full cursor-pointer">
                            <SelectValue
                              placeholder={
                                isLoadingTenants
                                  ? i18n("Đang tải danh sách doanh nghiệp...")
                                  : i18n("Chọn doanh nghiệp")
                              }
                            />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {tenantsData?.items?.map((tenant) => (
                            <SelectItem key={tenant.id} value={tenant.id}>
                              {tenant.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              ) : null}

              <FormField
                control={form.control}
                name="role_id"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{i18n("Vai trò")}</FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      value={field.value}
                      disabled={!hasTenant || isLoadingRoles}
                    >
                      <FormControl>
                        <SelectTrigger className="w-full cursor-pointer">
                          <SelectValue
                            placeholder={
                              !hasTenant
                                ? i18n("Chọn doanh nghiệp trước")
                                : isLoadingRoles
                                  ? i18n("Đang tải vai trò...")
                                  : i18n("Chọn vai trò")
                            }
                          />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {rolesData?.roles?.map((role) => (
                          <SelectItem key={role.id} value={role.id}>
                            {role.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="level_id"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{i18n("Cấp bậc")}</FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      value={field.value}
                      disabled={!hasTenant || isLoadingLevels}
                    >
                      <FormControl>
                        <SelectTrigger className="w-full cursor-pointer">
                          <SelectValue
                            placeholder={
                              !hasTenant
                                ? i18n("Chọn doanh nghiệp trước")
                                : isLoadingLevels
                                  ? i18n("Đang tải cấp bậc...")
                                  : i18n("Chọn cấp bậc")
                            }
                          />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {levelsData?.levels?.map((level) => (
                          <SelectItem key={level.id} value={level.id}>
                            {level.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="webphone_enabled"
              render={({ field }) => (
                <FormItem className="flex items-center justify-between gap-4 rounded-xl border border-border/80 bg-muted/15 px-4 py-3">
                  <div className="space-y-0.5">
                    <FormLabel>{i18n("Bật webphone")}</FormLabel>
                    <FormDescription>
                      {i18n("Cho phép người dùng sử dụng web call trên giao diện.")}
                    </FormDescription>
                  </div>
                  <FormControl>
                    <Switch
                      checked={field.value ?? false}
                      onCheckedChange={field.onChange}
                    />
                  </FormControl>
                </FormItem>
              )}
            />

            <DialogFooter>
              <Button
                type="submit"
                className="cursor-pointer"
                disabled={
                  isEditMode
                    ? updateUserMutation.isPending
                    : createUserMutation.isPending
                }
              >
                {isEditMode
                  ? updateUserMutation.isPending
                    ? i18n("Đang cập nhật...")
                    : i18n("Cập nhật người dùng")
                  : createUserMutation.isPending
                    ? i18n("Đang lưu...")
                    : i18n("Lưu người dùng")}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
