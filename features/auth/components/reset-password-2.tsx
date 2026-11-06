"use client";

import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { resetPasswordApi } from "@/services/auth/password-reset";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import {
  newPasswordSchema,
  NewPasswordSchema,
} from "../utils/reset-password-schema";
import { AuthCard } from "./auth-card";

export default function ResetPassword2() {
  const router = useRouter();
  const token = useSearchParams().get("token");
  const [isLoading, setIsLoading] = useState(false);

  const form = useForm<NewPasswordSchema>({
    resolver: zodResolver(newPasswordSchema),
    defaultValues: { password: "", confirmPassword: "" },
  });

  const onSubmit = async (data: NewPasswordSchema) => {
    if (!token) return;
    try {
      setIsLoading(true);
      const result = await resetPasswordApi(token, data.password);
      toast.success(result.message);
      router.replace("/sign-in");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Không đặt lại được mật khẩu",
      );
    } finally {
      setIsLoading(false);
    }
  };

  if (!token) {
    return (
      <AuthCard
        title="Liên kết không hợp lệ"
        description="Hãy mở đúng liên kết trong email hoặc gửi lại yêu cầu."
      >
        <Button asChild className="w-full">
          <Link href="/reset-password-1">Gửi lại yêu cầu</Link>
        </Button>
      </AuthCard>
    );
  }

  return (
    <AuthCard
      title="Đặt mật khẩu mới"
      description="Mật khẩu có ít nhất 8 ký tự, gồm chữ hoa, chữ thường và chữ số. Mọi phiên đăng nhập cũ sẽ bị đăng xuất."
    >
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
          <FormField
            control={form.control}
            name="password"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Mật khẩu mới</FormLabel>
                <FormControl>
                  <Input
                    type="password"
                    autoComplete="new-password"
                    disabled={isLoading}
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="confirmPassword"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Nhập lại mật khẩu</FormLabel>
                <FormControl>
                  <Input
                    type="password"
                    autoComplete="new-password"
                    disabled={isLoading}
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <Button type="submit" className="w-full" disabled={isLoading}>
            {isLoading ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              "Đặt lại mật khẩu"
            )}
          </Button>
        </form>
      </Form>
    </AuthCard>
  );
}
