"use client";


import { useLocale } from "@/contexts/locale-context";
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
import { forgotPasswordApi } from "@/services/auth/password-reset";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, MailCheck } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import {
  forgotPasswordSchema,
  ForgotPasswordSchema,
} from "../utils/reset-password-schema";
import { AuthCard } from "./auth-card";

export default function ResetPassword1() {
  const { tx: i18n } = useLocale();
  const [isLoading, setIsLoading] = useState(false);
  const [sentMessage, setSentMessage] = useState<string | null>(null);

  const form = useForm<ForgotPasswordSchema>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { name_tenant: "", email: "" },
  });

  const onSubmit = async (data: ForgotPasswordSchema) => {
    try {
      setIsLoading(true);
      const result = await forgotPasswordApi(data.name_tenant, data.email);
      setSentMessage(result.message);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Không gửi được yêu cầu",
      );
    } finally {
      setIsLoading(false);
    }
  };

  if (sentMessage) {
    return (
      <AuthCard
        title={i18n("Kiểm tra email")}
        description={i18n("Liên kết có hiệu lực trong 30 phút và chỉ dùng được một lần.")}
      >
        <div className="space-y-6">
          <div className="flex items-start gap-3 rounded-lg border p-4 text-sm">
            <MailCheck className="mt-0.5 size-5 shrink-0 text-primary" />
            <p>{sentMessage}</p>
          </div>
          <Button asChild variant="outline" className="w-full">
            <Link href="/sign-in">{i18n("Quay lại đăng nhập")}</Link>
          </Button>
        </div>
      </AuthCard>
    );
  }

  return (
    <AuthCard
      title={i18n("Quên mật khẩu")}
      description={i18n("Nhập tên doanh nghiệp và email của tài khoản để nhận liên kết đặt lại mật khẩu.")}
    >
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
          <FormField
            control={form.control}
            name="name_tenant"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{i18n("Tên doanh nghiệp")}</FormLabel>
                <FormControl>
                  <Input
                    placeholder={i18n("Nhập tên doanh nghiệp")}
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
            name="email"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Email</FormLabel>
                <FormControl>
                  <Input
                    type="email"
                    placeholder="ban@congty.vn"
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
              i18n("Gửi liên kết đặt lại")
            )}
          </Button>
          <Button asChild variant="ghost" className="w-full">
            <Link href="/sign-in">{i18n("Quay lại đăng nhập")}</Link>
          </Button>
        </form>
      </Form>
    </AuthCard>
  );
}
