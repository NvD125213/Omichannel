"use client";


import { useLocale } from "@/contexts/locale-context";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useUpdateTenantSettings } from "@/hooks/platform/use-platform";
import { cn } from "@/lib/utils";
import {
  platformService,
  type PlatformTenantDetail,
} from "@/services/platform/service";

const WARNING_RATIO = 0.8;

function UsageBar({
  label,
  used,
  limit,
}: {
  label: string;
  used: number | null;
  limit?: number;
}) {
  const { tx: i18n } = useLocale();
  const ratio = used !== null && limit ? Math.min(used / limit, 1) : 0;
  return (
    <div className="space-y-1 text-sm">
      <div className="flex justify-between gap-3">
        <span>{i18n(label)}</span>
        <span className="text-muted-foreground tabular-nums">
          {used === null ? i18n("Chưa rõ") : used.toLocaleString("vi-VN")}
          {limit ? ` / ${limit.toLocaleString("vi-VN")}` : ""}
        </span>
      </div>
      {limit !== undefined && (
        <div className="bg-muted h-1.5 overflow-hidden rounded-full">
          <div
            className={cn(
              "h-full rounded-full",
              ratio >= WARNING_RATIO ? "bg-destructive" : "bg-primary",
            )}
            style={{ width: `${ratio * 100}%` }}
          />
        </div>
      )}
    </div>
  );
}

export function TenantPlanCard({ tenant }: { tenant: PlatformTenantDetail }) {
  const { tx: i18n } = useLocale();
  const update = useUpdateTenantSettings(tenant.id);
  const { limits, usage, plans } = tenant;

  return (
    <section className="space-y-3 rounded-lg border p-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-sm font-semibold">{i18n("Gói dịch vụ")}</h2>
        <Select
          value={tenant.plan ?? ""}
          disabled={update.isPending}
          onValueChange={(plan) => update.mutate({ plan })}
        >
          <SelectTrigger className="h-8 w-44" aria-label={i18n("Chọn gói dịch vụ")}>
            <SelectValue placeholder={i18n("Không giới hạn")} />
          </SelectTrigger>
          <SelectContent>
            {Object.entries(plans).map(([key, plan]) => (
              <SelectItem key={key} value={key}>
                {i18n(plan.label)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <UsageBar label={i18n("Người dùng")} used={usage.users} limit={limits?.max_users} />
      <UsageBar label={i18n("Kênh")} used={usage.inboxes} limit={limits?.max_inboxes} />
      <UsageBar label={i18n("Zalo cá nhân")} used={usage.zalo_personal_accounts ?? null} limit={limits?.max_zalo_personal_accounts} />
      <UsageBar
        label={i18n("Token AI tháng này")}
        used={usage.ai_tokens_month}
        limit={limits?.max_ai_tokens_month}
      />
    </section>
  );
}

export function TenantOffboardingCard({
  tenant,
}: {
  tenant: PlatformTenantDetail;
}) {
  const { tx: i18n } = useLocale();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [confirmName, setConfirmName] = useState("");

  const exportData = useMutation({
    mutationFn: () => platformService.exportTenant(tenant.id),
    onSuccess: (blob) => {
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `tenant-${tenant.id}.json`;
      link.click();
      URL.revokeObjectURL(url);
    },
    onError: () => toast.error(i18n("Chưa xuất được dữ liệu. Bạn thử lại nhé.")),
  });

  const deleteData = useMutation({
    mutationFn: () => platformService.deleteTenant(tenant.id, confirmName),
    onSuccess: (response) => {
      if (response.status_code >= 400) {
        toast.error(response.message);
        return;
      }
      toast.success(response.message);
      void queryClient.invalidateQueries({ queryKey: ["platform"] });
      router.push("/admin");
    },
    onError: () => toast.error(i18n("Chưa xóa được dữ liệu. Bạn thử lại nhé.")),
  });

  return (
    <section className="space-y-3 rounded-lg border p-4">
      <h2 className="text-sm font-semibold">{i18n("Rời dịch vụ")}</h2>
      <p className="text-muted-foreground text-sm">
        {i18n("Xuất dữ liệu cho khách trước khi xóa. Chỉ xóa được tenant đã tạm ngưng.")}
      </p>
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={exportData.isPending}
          onClick={() => exportData.mutate()}
        >
          {exportData.isPending ? i18n("Đang xuất...") : i18n("Xuất dữ liệu")}
        </Button>
        <Button
          type="button"
          size="sm"
          variant="destructive"
          disabled={tenant.is_active === 1}
          onClick={() => setIsConfirmOpen(true)}
        >
          {i18n("Xóa dữ liệu")}
        </Button>
      </div>

      <Dialog open={isConfirmOpen} onOpenChange={setIsConfirmOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{i18n("Xóa toàn bộ dữ liệu của")} {tenant.name}?</DialogTitle>
            <DialogDescription>
              {i18n("Không hoàn tác được. Nhập đúng tên doanh nghiệp để xác nhận. Chatwoot account và KG graph cần xóa riêng.")}
            </DialogDescription>
          </DialogHeader>
          <Input
            value={confirmName}
            placeholder={tenant.name}
            onChange={(event) => setConfirmName(event.target.value)}
          />
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsConfirmOpen(false)}
            >
              {i18n("Hủy")}
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={confirmName !== tenant.name || deleteData.isPending}
              onClick={() => deleteData.mutate()}
            >
              {deleteData.isPending ? i18n("Đang xóa...") : i18n("Xóa vĩnh viễn")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}
