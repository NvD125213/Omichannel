"use client";

import { Button } from "@/components/ui/button";
import { LockKeyhole } from "lucide-react";
import { useRouter } from "next/navigation";

export function UnauthorizedError() {
  const router = useRouter();
  return (
    <div className="h-svh w-full">
      <div className="m-auto flex h-full w-full flex-col items-center justify-center gap-2">
        <LockKeyhole className="h-24 w-24 text-muted-foreground" />
        <h1 className="mt-4 text-[7rem] leading-tight font-bold">401</h1>
        <span className="font-medium">Chưa đăng nhập</span>
        <p className="text-muted-foreground text-center">
          Bạn cần đăng nhập để truy cập trang này. <br />
          Vui lòng đăng nhập để tiếp tục.
        </p>
        <div className="mt-6 flex gap-4">
          <Button variant="outline" onClick={() => router.back()}>
            Quay lại
          </Button>
          <Button onClick={() => router.push("/sign-in")}>Đăng nhập</Button>
        </div>
      </div>
    </div>
  );
}
