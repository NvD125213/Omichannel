"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { PERMISSIONS } from "@/constants/permission";
import { useAuth } from "@/contexts/auth-context";
import { useGetGroups } from "@/hooks/group/use-get-group";
import {
  useTicketDistribution,
  useUpdateTicketDistribution,
} from "@/hooks/ticket/ticket-distribution/use-ticket-distribution";
import type { TicketDistribution } from "@/services/ticket/ticket-distribution/services";

const DEFAULT_CONFIG: TicketDistribution = {
  enabled: false,
  mode: "round_robin",
  group_id: null,
};

export function TicketDistributionForm() {
  const { hasPermission } = useAuth();
  const canEdit = hasPermission(PERMISSIONS.EDIT_OWN_TENANT_SETTINGS);
  const { data, isLoading } = useTicketDistribution();
  const { data: groups } = useGetGroups({ page: 1, page_size: 100 });
  const update = useUpdateTicketDistribution();
  const [config, setConfig] = useState<TicketDistribution>(DEFAULT_CONFIG);

  useEffect(() => {
    if (data) setConfig(data);
  }, [data]);

  if (isLoading) return <Skeleton className="h-56 w-full max-w-xl" />;

  return (
    <div className="max-w-xl space-y-4 rounded-lg border p-4">
      <div className="flex items-center justify-between gap-3">
        <div className="space-y-0.5">
          <Label htmlFor="ticket-distribution-enabled">
            Tự động chia ticket mới
          </Label>
          <p className="text-muted-foreground text-sm">
            Chỉ áp dụng cho ticket không có luồng và chưa giao cho ai.
          </p>
        </div>
        <Switch
          id="ticket-distribution-enabled"
          checked={config.enabled}
          disabled={!canEdit}
          onCheckedChange={(enabled) => setConfig({ ...config, enabled })}
        />
      </div>

      <div className="space-y-2">
        <Label>Group nhận ticket</Label>
        <Select
          value={config.group_id ?? undefined}
          disabled={!canEdit}
          onValueChange={(group_id) => setConfig({ ...config, group_id })}
        >
          <SelectTrigger className="w-full">
            <SelectValue placeholder="Chọn group" />
          </SelectTrigger>
          <SelectContent>
            {(groups?.groups ?? []).map((group) => (
              <SelectItem key={group.id} value={group.id}>
                {group.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label>Cách chia</Label>
        <Select
          value={config.mode}
          disabled={!canEdit}
          onValueChange={(mode) =>
            setConfig({ ...config, mode: mode as TicketDistribution["mode"] })
          }
        >
          <SelectTrigger className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="round_robin">
              Theo vòng: người lâu nhất chưa nhận ticket
            </SelectItem>
            <SelectItem value="least_loaded">
              Ít việc nhất: người có ít ticket đang mở nhất
            </SelectItem>
          </SelectContent>
        </Select>
      </div>

      {canEdit && (
        <div className="flex justify-end">
          <Button
            size="sm"
            disabled={update.isPending || (config.enabled && !config.group_id)}
            onClick={() => update.mutate(config)}
          >
            {update.isPending ? "Đang lưu..." : "Lưu"}
          </Button>
        </div>
      )}
    </div>
  );
}
