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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { zodResolver } from "@hookform/resolvers/zod";
import { Bot, Plus } from "lucide-react";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { cn } from "@/lib/utils";
import {
  getTenantMeta,
  tenantDefaultValues,
  tenantFormSchema,
  type TenantFormValues,
  type Tenant,
} from "../utils/schema";
import {
  useCreateTenant,
  useUpdateTenant,
} from "@/hooks/tenant/use-get-tenant";

interface TenantFormDialogProps {
  tenant?: Tenant | null;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export function TenantFormDialog({
  tenant,
  open: controlledOpen,
  onOpenChange,
}: TenantFormDialogProps) {
  const { tx: i18n } = useLocale();
  const [internalOpen, setInternalOpen] = useState(false);
  const isControlled =
    controlledOpen !== undefined && onOpenChange !== undefined;
  const open = isControlled ? controlledOpen : internalOpen;
  const setOpen = isControlled ? onOpenChange : setInternalOpen;

  const isEditMode = !!tenant;

  const createTenantMutation = useCreateTenant();
  const updateTenantMutation = useUpdateTenant();

  const form = useForm<TenantFormValues>({
    resolver: zodResolver(tenantFormSchema),
    defaultValues: tenantDefaultValues,
  });

  useEffect(() => {
    if (tenant && open) {
      const meta = getTenantMeta(tenant);
      form.reset({
        id: tenant.id,
        name: tenant.name,
        description: tenant.description ?? "",
        is_active: tenant.is_active,
        chatbot_enabled: meta.chatbot_enabled,
        default_responder: meta.default_responder,
        create_admin: false,
      });
    } else if (!tenant && open) {
      form.reset(tenantDefaultValues);
    }
  }, [tenant, open, form]);

  function onSubmit(data: TenantFormValues) {
    const description = data.description?.trim();
    const meta = {
      chatbot_enabled: data.chatbot_enabled,
      default_responder: data.default_responder,
    };
    const payload = {
      name: data.name.trim(),
      ...(description ? { description } : {}),
      is_active: data.is_active,
      // Gửi cả 2 key vì BE/list có thể đọc lệch `meta` vs `meta_data`
      meta,
      meta_data: meta,
      ...(!isEditMode && data.create_admin
        ? {
            first_admin: {
              username: (data.admin_username ?? "").trim(),
              email: (data.admin_email ?? "").trim(),
              password: data.admin_password ?? "",
              ...((data.admin_fullname ?? "").trim()
                ? { fullname: (data.admin_fullname ?? "").trim() }
                : {}),
            },
          }
        : {}),
    };

    if (isEditMode && tenant?.id) {
      updateTenantMutation.mutate(
        { id: tenant.id, data: payload },
        {
          onSuccess: () => {
            form.reset(tenantDefaultValues);
            setOpen(false);
          },
        },
      );
    } else {
      createTenantMutation.mutate(payload, {
        onSuccess: () => {
          form.reset(tenantDefaultValues);
          setOpen(false);
        },
      });
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {!isControlled && (
        <DialogTrigger asChild>
          <Button className="cursor-pointer">
            <Plus className="size-4" />
            {i18n("Thêm doanh nghiệp")}
          </Button>
        </DialogTrigger>
      )}
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>
            {isEditMode ? i18n("Sửa doanh nghiệp") : i18n("Thêm doanh nghiệp")}
          </DialogTitle>
          <DialogDescription>
            {isEditMode
              ? i18n("Cập nhật thông tin doanh nghiệp. Nhấn lưu khi hoàn tất.")
              : i18n("Tạo doanh nghiệp mới. Nhấn lưu khi hoàn tất.")}
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-1 gap-4">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{i18n("Tên doanh nghiệp")}</FormLabel>
                    <FormControl>
                      <Input placeholder={i18n("Nhập tên doanh nghiệp")} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{i18n("Mô tả")}</FormLabel>
                    <FormControl>
                      <Input placeholder={i18n("Nhập mô tả")} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="default_responder"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{i18n("Người phản hồi mặc định")}</FormLabel>
                    <Select
                      value={field.value}
                      onValueChange={field.onChange}
                    >
                      <FormControl>
                        <SelectTrigger className="w-full cursor-pointer">
                          <SelectValue placeholder={i18n("Chọn người phản hồi")} />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="bot">Bot</SelectItem>
                        <SelectItem value="agent">Agent</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="chatbot_enabled"
              render={({ field }) => (
                <FormItem className="flex items-start justify-between gap-4 rounded-xl border border-border/80 bg-muted/15 p-4">
                  <div className="flex min-w-0 items-start gap-3">
                    <div
                      className={cn(
                        "flex size-10 shrink-0 items-center justify-center rounded-lg border",
                        field.value
                          ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                          : "border-border/70 bg-background text-muted-foreground",
                      )}
                    >
                      <Bot className="size-4" />
                    </div>
                    <div className="min-w-0 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <FormLabel className="text-sm font-semibold leading-none">
                          {i18n("Kích hoạt chatbot")}
                        </FormLabel>
                        <Badge
                          variant="outline"
                          className={cn(
                            "h-5 border px-1.5 text-[10px] font-medium",
                            field.value
                              ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                              : "border-border bg-background text-muted-foreground",
                          )}
                        >
                          {field.value ? i18n("Đang bật") : i18n("Đã tắt")}
                        </Badge>
                      </div>
                      <FormDescription className="text-xs leading-relaxed">
                        {i18n("Bật hoặc tắt chatbot cho doanh nghiệp này.")}
                      </FormDescription>
                    </div>
                  </div>
                  <FormControl>
                    <Switch
                      checked={field.value}
                      onCheckedChange={field.onChange}
                      className="mt-1 shrink-0"
                    />
                  </FormControl>
                </FormItem>
              )}
            />

            {!isEditMode && (
              <div className="space-y-4 rounded-xl border border-border/80 bg-muted/15 p-4">
                <FormField
                  control={form.control}
                  name="create_admin"
                  render={({ field }) => (
                    <FormItem className="flex items-start justify-between gap-4">
                      <div className="min-w-0 space-y-1.5">
                        <FormLabel className="text-sm font-semibold leading-none">
                          {i18n("Tạo luôn tài khoản quản trị đầu tiên")}
                        </FormLabel>
                        <FormDescription className="text-xs leading-relaxed">
                          {i18n("Vai trò admin-partner của doanh nghiệp. Tắt thì thêm sau ở trang Người dùng. Lỗi tạo tài khoản không làm mất doanh nghiệp vừa tạo.")}
                        </FormDescription>
                      </div>
                      <FormControl>
                        <Switch
                          checked={field.value}
                          onCheckedChange={field.onChange}
                          className="mt-1 shrink-0"
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
                {form.watch("create_admin") && (
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <FormField
                      control={form.control}
                      name="admin_username"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>{i18n("Tên đăng nhập")}</FormLabel>
                          <FormControl>
                            <Input
                              autoComplete="off"
                              placeholder="vd: admin.acme"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="admin_fullname"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>{i18n("Họ tên")}</FormLabel>
                          <FormControl>
                            <Input placeholder={i18n("Nhập họ tên")} {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="admin_email"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Email</FormLabel>
                          <FormControl>
                            <Input
                              type="email"
                              autoComplete="off"
                              placeholder="admin@congty.vn"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="admin_password"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>{i18n("Mật khẩu")}</FormLabel>
                          <FormControl>
                            <Input
                              type="password"
                              autoComplete="new-password"
                              placeholder={i18n("Tối thiểu 6 ký tự")}
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                )}
              </div>
            )}

            <DialogFooter>
              <Button
                type="submit"
                className="cursor-pointer"
                disabled={
                  isEditMode
                    ? updateTenantMutation.isPending
                    : createTenantMutation.isPending
                }
              >
                {isEditMode
                  ? updateTenantMutation.isPending
                    ? i18n("Đang cập nhật...")
                    : i18n("Cập nhật doanh nghiệp")
                  : createTenantMutation.isPending
                    ? i18n("Đang lưu...")
                    : i18n("Lưu doanh nghiệp")}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
