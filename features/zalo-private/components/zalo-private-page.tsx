"use client";

import { Lock } from "lucide-react";
import { useAuth } from "@/contexts/auth-context";
import { useLocale } from "@/contexts/locale-context";
import { PrivateVaultProvider } from "../vault";
import { PrivateInbox } from "./private-inbox";
import { VaultGate } from "./vault-gate";

/** "Zalo của tôi": Zalo riêng của nhân viên, chỉ người đó xem được. */
export function ZaloPrivatePage() {
  const { tx: i18n } = useLocale();
  const { modules } = useAuth();
  if (modules?.zalo_personal !== true) {
    return (
      <p className="text-muted-foreground py-16 text-center text-sm">
        {i18n("Doanh nghiệp chưa bật tính năng Zalo cá nhân.")}
      </p>
    );
  }
  return (
    <div className="mx-auto flex h-full w-full max-w-7xl flex-col gap-3 px-4 py-4 lg:px-6">
      <div>
        <h1 className="flex items-center gap-2 text-xl font-semibold tracking-tight">
          <Lock className="size-5" />
          {i18n("Zalo của tôi")}
        </h1>
        <p className="text-muted-foreground hidden text-sm sm:block">
          {i18n("Tài khoản Zalo riêng của bạn. Tin nhắn được mã hóa, quản trị viên và đồng nghiệp không xem được.")}
        </p>
      </div>
      <PrivateVaultProvider>
        <VaultGate>
          <PrivateInbox />
        </VaultGate>
      </PrivateVaultProvider>
    </div>
  );
}
