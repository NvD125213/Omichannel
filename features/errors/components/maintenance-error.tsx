"use client";


import { useLocale } from "@/contexts/locale-context";
import { Button } from "@/components/ui/button";
import { Construction } from "lucide-react";
import { useRouter } from "next/navigation";

export function MaintenanceError() {
  const { tx: i18n } = useLocale();
  const router = useRouter();
  return (
    <div className="h-svh w-full">
      <div className="m-auto flex h-full w-full flex-col items-center justify-center gap-2">
        <Construction className="h-24 w-24 text-muted-foreground" />
        <h1 className="mt-4 text-[7rem] leading-tight font-bold">503</h1>
        <span className="font-medium">{i18n("Đang bảo trì")}</span>
        <p className="text-muted-foreground text-center">
          {i18n("Hệ thống đang bảo trì theo lịch.")} <br />
          {i18n("Vui lòng quay lại sau.")}
        </p>
        <div className="mt-6 flex gap-4">
          <Button variant="outline" onClick={() => router.back()}>
            {i18n("Quay lại")}
          </Button>
          <Button onClick={() => window.location.reload()}>{i18n("Tải lại")}</Button>
        </div>
      </div>
    </div>
  );
}
