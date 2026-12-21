"use client";


import { useLocale } from "@/contexts/locale-context";
import { Button } from "@/components/ui/button";
import { ShieldX } from "lucide-react";
import { useRouter } from "next/navigation";

export function ForbiddenError() {
  const { tx: i18n } = useLocale();
  const router = useRouter();
  return (
    <div className="h-svh w-full">
      <div className="m-auto flex h-full w-full flex-col items-center justify-center gap-2">
        <ShieldX className="h-24 w-24 text-muted-foreground" />
        <h1 className="mt-4 text-[7rem] leading-tight font-bold">403</h1>
        <span className="font-medium">{i18n("Truy cập bị từ chối")}</span>
        <p className="text-muted-foreground text-center">
          {i18n("Bạn không có quyền truy cập tài nguyên này.")} <br />
          {i18n("Liên hệ quản trị viên nếu bạn tin rằng đây là một lỗi.")}
        </p>
        <div className="mt-6 flex gap-4">
          <Button variant="outline" onClick={() => router.back()}>
            {i18n("Quay lại")}
          </Button>
          <Button onClick={() => router.push("/")}>{i18n("Về trang chủ")}</Button>
        </div>
      </div>
    </div>
  );
}
