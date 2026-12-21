"use client";


import { useLocale } from "@/contexts/locale-context";
import { Eye } from "lucide-react";
import { useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { exitTenantView, getViewedTenant } from "@/lib/tenant-view";

const subscribe = () => () => undefined;
const getTenantName = () => getViewedTenant()?.name ?? null;
const getServerSnapshot = () => null;

export function TenantViewBanner() {
  const { tx: i18n } = useLocale();
  const tenantName = useSyncExternalStore(
    subscribe,
    getTenantName,
    getServerSnapshot,
  );

  if (!tenantName) return null;

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 bg-amber-500 px-4 py-1.5 text-sm font-medium text-amber-950">
      <span className="flex items-center gap-2">
        <Eye className="size-4" />
        {i18n("Đang xem tenant")} {tenantName}{i18n(". Chỉ đọc, mọi thay đổi đều bị chặn.")}
      </span>
      <Button
        type="button"
        size="sm"
        variant="secondary"
        className="h-7"
        onClick={exitTenantView}
      >
        {i18n("Thoát xem tenant")}
      </Button>
    </div>
  );
}
