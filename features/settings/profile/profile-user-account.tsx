"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { ContentSection } from "@/components/content-section";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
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
import * as LucideIcons from "lucide-react";
import type { ElementType } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { useMe } from "@/hooks/user/use-me";
import { authService } from "@/services/auth/profile";
import { PERMISSIONS_META } from "@/constants/permission-with-icon";

const profileFormSchema = z.object({
  username: z
    .string()
    .min(2, { message: "Tên đăng nhập phải có ít nhất 2 ký tự." })
    .max(30, { message: "Tên đăng nhập không quá 30 ký tự." }),
  email: z
    .string({ message: "Vui lòng chọn email hiển thị." })
    .email({ message: "Email không hợp lệ." }),
  fullname: z.string().min(1, { message: "Vui lòng nhập họ tên." }),
  is_active: z.string(),
  role: z.string().min(1, { message: "Vui lòng chọn vai trò." }),
  permissions: z.string().optional(),
});

type ProfileFormValues = z.infer<typeof profileFormSchema>;

const defaultValues: Partial<ProfileFormValues> = {
  username: "",
  email: "",
  fullname: "",
  is_active: "",
  role: "",
  permissions: "",
};

export default function SettingsProfilePage() {
  const { data: userProfile } = useMe();
  const queryClient = useQueryClient();

  const userPermissionMetas =
    userProfile && Array.isArray(userProfile.permissions)
      ? Object.values(PERMISSIONS_META).filter((meta) =>
          userProfile.permissions?.includes(meta.value),
        )
      : [];

  const form = useForm<ProfileFormValues>({
    resolver: zodResolver(profileFormSchema),
    defaultValues,
    mode: "onChange",
  });

  // Đổ dữ liệu người dùng hiện tại vào form khi đã load được
  useEffect(() => {
    if (!userProfile) return;

    form.reset({
      username: userProfile.username || "",
      email: userProfile.email || "",
      fullname: userProfile.fullname || "",
      is_active: String(userProfile.is_active ?? ""),
      role: userProfile.role || "",
      permissions: Array.isArray(userProfile.permissions)
        ? userProfile.permissions.join(", ")
        : "",
    });
  }, [userProfile, form]);

  const saveProfile = useMutation({
    mutationFn: (fullname: string) => authService.updateProfile(fullname),
    onSuccess: (response) => {
      if (response.status_code >= 400) {
        toast.error(response.message);
        return;
      }
      toast.success("Đã cập nhật hồ sơ");
      void queryClient.invalidateQueries({ queryKey: ["me"] });
    },
    onError: () => toast.error("Chưa lưu được hồ sơ. Bạn thử lại nhé."),
  });

  function onSubmit(data: ProfileFormValues) {
    saveProfile.mutate(data.fullname.trim());
  }

  return (
    <ContentSection
      title="Hồ sơ người dùng"
      desc="Đây là các thông tin cá nhân trên hệ thống của bạn."
      innerClassName="lg:max-w-4xl"
    >
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8 pb-4">
          <FormField
            control={form.control}
            name="username"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Tên đăng nhập</FormLabel>
                <FormControl>
                  <Input {...field} disabled={true} />
                </FormControl>
                <FormDescription>
                  Tên đăng nhập của bạn trên hệ thống.
                </FormDescription>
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
                  <Input
                    placeholder="you@example.com"
                    {...field}
                    disabled={true}
                  />
                </FormControl>
                <FormDescription>
                  Email hiện tại được lấy từ tài khoản của bạn.
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="fullname"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Họ và tên</FormLabel>
                <FormControl>
                  <Input
                    placeholder="Nguyễn Văn A"
                    {...field}
                  />
                </FormControl>
                <FormDescription>
                  Họ tên đầy đủ hiển thị trên hệ thống.
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="is_active"
            render={() => (
              <FormItem>
                <FormLabel>Trạng thái hoạt động</FormLabel>
                <div className="mt-1">
                  <Badge
                    variant={userProfile?.is_active ? "outline" : "destructive"}
                    className={
                      userProfile?.is_active
                        ? "border-green-500 text-green-600"
                        : ""
                    }
                  >
                    {userProfile?.is_active
                      ? "Đang hoạt động"
                      : "Ngừng hoạt động"}
                  </Badge>
                </div>
                <FormDescription>
                  Trạng thái được lấy từ hệ thống, không thể chỉnh sửa tại đây.
                </FormDescription>
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="role"
            render={() => (
              <FormItem>
                <FormLabel>Vai trò & quyền hạn</FormLabel>
                <div className="mt-1 space-y-2">
                  <div>
                    <Badge
                      variant="outline"
                      className="border-blue-500 text-blue-600"
                    >
                      <LucideIcons.ShieldCheck className="mr-1 size-3.5" />
                      {userProfile?.role || "N/A"}
                    </Badge>
                  </div>

                  {userPermissionMetas.length > 0 ? (
                    <div className="mt-1 flex flex-wrap gap-2 text-xs">
                      {userPermissionMetas.map((meta) => {
                        const Icon =
                          (LucideIcons[
                            meta.icon as keyof typeof LucideIcons
                          ] as ElementType) ??
                          (LucideIcons.KeyRound as ElementType);

                        return (
                          <Badge
                            key={meta.value}
                            variant="secondary"
                            className="flex items-center gap-1"
                          >
                            <Icon className="size-3.5" />
                            <span>{meta.label}</span>
                          </Badge>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-xs text-muted-foreground">
                      Tài khoản hiện chưa được gán quyền cụ thể.
                    </p>
                  )}
                </div>
                <FormDescription>
                  Thông tin role và nhóm quyền được cấu hình bởi quản trị viên.
                </FormDescription>
              </FormItem>
            )}
          />
          <Button type="submit" disabled={saveProfile.isPending}>
            {saveProfile.isPending ? "Đang lưu..." : "Lưu hồ sơ"}
          </Button>
        </form>
      </Form>
    </ContentSection>
  );
}
