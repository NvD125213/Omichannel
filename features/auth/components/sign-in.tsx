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
import { Label } from "@/components/ui/label";
import { useAuth } from "@/contexts/auth-context";
import { useLocale } from "@/contexts/locale-context";
import { cn } from "@/lib/utils";
import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import Script from "next/script";
import { type FormEvent, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { SignInSchema, signInSchema } from "../utils/sign-in-schema";

export default function SignIn() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { login, completeTwoFactorLogin } = useAuth();
  const { t } = useLocale();
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [challengeToken, setChallengeToken] = useState<string | null>(null);
  const [twoFactorCode, setTwoFactorCode] = useState("");

  const form = useForm<SignInSchema>({
    resolver: zodResolver(signInSchema),
    defaultValues: {
      name_tenant: "",
      username: "",
      password: "",
    },
  });

  const goToApp = () => {
    const callbackUrl = searchParams.get("callbackUrl") || "/dashboard";
    router.push(callbackUrl);
    router.refresh();
  };

  const onSubmit = async (data: SignInSchema) => {
    try {
      setIsLoading(true);
      const pending = await login(
        data.name_tenant,
        data.username,
        data.password,
      );
      if (pending) {
        setChallengeToken(pending.challengeToken);
        return;
      }
      goToApp();
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : t("Đăng nhập thất bại. Vui lòng kiểm tra lại thông tin."),
      );
    } finally {
      setIsLoading(false);
    }
  };

  const onSubmitTwoFactor = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!challengeToken) return;
    try {
      setIsLoading(true);
      await completeTwoFactorLogin(challengeToken, twoFactorCode.trim());
      goToApp();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : t("Mã xác thực không đúng"),
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="relative grid min-h-screen w-full lg:grid-cols-2">
      <Script
        src="https://dhtk.telesip.vn/public/chatbot/chat-widget.js"
        strategy="afterInteractive"
        data-api-base-url="https://dhtk.telesip.vn/api/v1"
        data-faq-ai-config-id="1"
        data-faq-suggestions-limit="6"
      />
      {/* Left Column - Animated Background */}
      <div className="relative hidden overflow-hidden bg-zinc-950 lg:block">
        <div className="absolute inset-0 bg-linear-to-br from-violet-600/20 via-transparent to-cyan-600/20" />
        <div className="absolute inset-0 bg-linear-to-tr from-fuchsia-600/10 via-transparent to-amber-600/10 animate-pulse" />
        <div
          className="absolute inset-0 opacity-20"
          style={{
            backgroundImage: `linear-gradient(rgba(255,255,255,.05) 1px, transparent 1px),
                              linear-gradient(90deg, rgba(255,255,255,.05) 1px, transparent 1px)`,
            backgroundSize: "50px 50px",
          }}
        />

        <div className="absolute top-1/4 left-1/4 h-72 w-72 rounded-full bg-linear-to-r from-violet-500 to-fuchsia-500 opacity-20 blur-3xl animate-[pulse_4s_ease-in-out_infinite]" />
        <div className="absolute bottom-1/4 right-1/4 h-96 w-96 rounded-full bg-linear-to-r from-cyan-500 to-blue-500 opacity-20 blur-3xl animate-[pulse_5s_ease-in-out_infinite_1s]" />
        <div className="absolute top-1/2 right-1/3 h-64 w-64 rounded-full bg-linear-to-r from-amber-500 to-orange-500 opacity-10 blur-3xl animate-[pulse_6s_ease-in-out_infinite_2s]" />

        <div className="absolute top-20 right-20 h-20 w-20 rotate-45 rounded-xl border border-white/10 bg-white/5 backdrop-blur-sm animate-[bounce_6s_ease-in-out_infinite]" />
        <div className="absolute bottom-32 left-20 h-16 w-16 rounded-full border border-white/10 bg-white/5 backdrop-blur-sm animate-[bounce_5s_ease-in-out_infinite_1s]" />
        <div className="absolute top-1/2 left-1/4 h-12 w-12 rotate-12 rounded-lg border border-white/10 bg-white/5 backdrop-blur-sm animate-[bounce_7s_ease-in-out_infinite_0.5s]" />

        <div className="relative z-10 flex h-full flex-col justify-between p-12">
          <Link href="/" className="flex min-w-0 items-start gap-3 group">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-linear-to-br from-violet-500 to-fuchsia-500 text-lg font-bold text-white shadow-lg shadow-violet-500/25 transition-transform group-hover:scale-105">
              OC
            </div>
            <div className="flex min-w-0 flex-col">
              <span className="text-xl font-semibold text-white">OMNI HUB</span>
              <span className="max-w-sm text-sm leading-snug text-pretty text-zinc-400">
                {t("Phần mềm quản trị hợp nhất kinh doanh số và dữ liệu đa kênh")}
              </span>
            </div>
          </Link>

          <div className="flex flex-col items-center justify-center space-y-6">
            <div className="rounded-2xl border border-white/10 bg-white/5 p-8 backdrop-blur-xl">
              <div className="flex items-center gap-4">
                <div className="flex -space-x-3">
                  {[...Array(4)].map((_, i) => (
                    <div
                      key={i}
                      className={cn(
                        "h-10 w-10 rounded-full border-2 border-zinc-950 bg-linear-to-br",
                        i === 0 && "from-violet-400 to-violet-600",
                        i === 1 && "from-cyan-400 to-cyan-600",
                        i === 2 && "from-fuchsia-400 to-fuchsia-600",
                        i === 3 && "from-amber-400 to-amber-600",
                      )}
                    />
                  ))}
                </div>
                <div className="text-white">
                  <p className="font-medium">{t("Chào mừng trở lại")}</p>
                  <p className="text-sm leading-snug text-pretty text-zinc-400">
                    {t("Hệ thống quản lý đa kênh của bạn")}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="max-w-md space-y-4">
            <blockquote className="text-lg leading-snug text-pretty italic text-zinc-300">
              &ldquo;{t("Nền tảng quản lý đa kênh giúp tối ưu hóa hiệu quả kinh doanh của bạn.")}&rdquo;
            </blockquote>
          </div>
        </div>
      </div>

      {/* Right Column - Sign In Form */}
      <div className="flex items-center justify-center bg-background p-6 lg:p-12">
        <div className="mx-auto w-full max-w-[400px] space-y-8">
          <div className="flex items-center justify-center gap-3 lg:hidden">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-linear-to-br from-violet-500 to-fuchsia-500 text-sm font-bold text-white">
              OC
            </div>
            <span className="text-lg font-semibold">OMNI HUB</span>
          </div>

          <div className="space-y-2 text-center lg:text-left">
            <h1 className="text-3xl font-bold tracking-tight text-balance">{t("Đăng nhập")}</h1>
            <p className="text-muted-foreground text-pretty">
              {t("Nhập thông tin đăng nhập để tiếp tục")}
            </p>
          </div>

          {challengeToken ? (
            <form onSubmit={onSubmitTwoFactor} className="space-y-5">
              <div className="space-y-2">
                <Label htmlFor="two-factor-code">{t("Mã xác thực hai lớp")}</Label>
                <Input
                  id="two-factor-code"
                  autoFocus
                  autoComplete="one-time-code"
                  placeholder={t("Mã 6 số hoặc mã khôi phục")}
                  value={twoFactorCode}
                  disabled={isLoading}
                  className="h-12 bg-muted/30 border-muted-foreground/20 transition-colors focus:bg-background"
                  onChange={(event) => setTwoFactorCode(event.target.value)}
                />
                <p className="text-sm text-muted-foreground">
                  {t("Mở ứng dụng xác thực trên điện thoại để lấy mã.")}
                </p>
              </div>
              <Button
                className="h-12 w-full"
                type="submit"
                disabled={isLoading || twoFactorCode.trim().length < 6}
              >
                {isLoading ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  t("Xác nhận")
                )}
              </Button>
              <Button
                className="w-full"
                type="button"
                variant="ghost"
                disabled={isLoading}
                onClick={() => {
                  setChallengeToken(null);
                  setTwoFactorCode("");
                }}
              >
                {t("Quay lại đăng nhập")}
              </Button>
            </form>
          ) : (
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
              <FormField
                control={form.control}
                name="name_tenant"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t("Tên doanh nghiệp")}</FormLabel>
                    <FormControl>
                      <Input
                        type="text"
                        placeholder={t("Nhập tên doanh nghiệp")}
                        disabled={isLoading}
                        className="h-12 bg-muted/30 border-muted-foreground/20 transition-colors focus:bg-background"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="username"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t("Tên đăng nhập")}</FormLabel>
                    <FormControl>
                      <Input
                        type="text"
                        placeholder={t("Nhập tên đăng nhập")}
                        disabled={isLoading}
                        className="h-12 bg-muted/30 border-muted-foreground/20 transition-colors focus:bg-background"
                        {...field}
                      />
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
                    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                      <FormLabel>{t("Mật khẩu")}</FormLabel>
                      <Link
                        href="/reset-password-1"
                        tabIndex={-1}
                        className="text-sm text-muted-foreground hover:text-primary transition-colors"
                      >
                        {t("Quên mật khẩu?")}
                      </Link>
                    </div>
                    <FormControl>
                      <div className="relative">
                        <Input
                          type={showPassword ? "text" : "password"}
                          placeholder={t("Nhập mật khẩu")}
                          disabled={isLoading}
                          className="h-12 bg-muted/30 border-muted-foreground/20 transition-colors focus:bg-background pr-12"
                          {...field}
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                          tabIndex={-1}
                        >
                          {showPassword ? (
                            <EyeOff className="size-5" />
                          ) : (
                            <Eye className="size-5" />
                          )}
                        </button>
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <Button
                className="h-12 w-full bg-linear-to-r from-violet-600 to-fuchsia-600 font-medium text-white transition-all hover:from-violet-700 hover:to-fuchsia-700 hover:shadow-lg hover:shadow-violet-500/25"
                type="submit"
                disabled={isLoading}
              >
                {isLoading ? (
                  <span className="flex items-center gap-2">
                    <Loader2 className="size-4 animate-spin" />
                    {t("Đang đăng nhập...")}
                  </span>
                ) : (
                  t("Đăng nhập")
                )}
              </Button>
            </form>
          </Form>
          )}

          <p className="flex flex-wrap items-center justify-center gap-x-1 text-center text-sm text-pretty text-muted-foreground">
            {t("Chưa có tài khoản?")}{" "}
            <span className="text-blue-400">{t("Liên hệ admin để đăng ký nhé.")}</span>
          </p>
        </div>
      </div>
    </div>
  );
}
