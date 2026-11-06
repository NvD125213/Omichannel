"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Home, Plus, Send } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { AppBreadcrumb } from "@/components/breadcrumb";
import { EmptyData } from "@/components/empty-data";
import { ProtectedRoute } from "@/components/protected-route";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { PERMISSIONS } from "@/constants/permission";
import { useAuth } from "@/contexts/auth-context";
import { BroadcastDialog } from "@/features/broadcasts/components/broadcast-dialog";
import {
  broadcastService,
  type BroadcastItem,
} from "@/services/broadcast/service";
import { convertDateTime } from "@/utils/convert-time";

const STATUS_LABELS: Record<BroadcastItem["status"], string> = {
  sending: "Đang gửi",
  done: "Hoàn tất",
  failed: "Đã dừng vì lỗi",
  cancelled: "Đã dừng",
};
const REFRESH_MS = 5000;

function BroadcastRow({ item }: { item: BroadcastItem }) {
  const queryClient = useQueryClient();
  const cancel = useMutation({
    mutationFn: () => broadcastService.cancel(item.id),
    onSuccess: (response) => {
      if (response.status_code >= 400) toast.error(response.message);
      void queryClient.invalidateQueries({ queryKey: ["broadcasts"] });
    },
  });
  const processed = item.sent + item.failed;
  const percent = item.total ? (processed / item.total) * 100 : 0;
  const isWaiting =
    item.status === "sending" &&
    item.scheduled_at !== null &&
    new Date(item.scheduled_at) > new Date();
  const time = convertDateTime(item.scheduled_at ?? item.created_at, "short");

  return (
    <li className="space-y-2 rounded-lg border p-4">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="min-w-0 flex-1 truncate text-sm font-semibold">
          {item.name}
        </h3>
        <Badge variant={item.status === "failed" ? "destructive" : "secondary"}>
          {isWaiting ? "Đã hẹn giờ" : STATUS_LABELS[item.status]}
        </Badge>
        {item.status === "sending" && (
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="h-7"
            disabled={cancel.isPending}
            onClick={() => cancel.mutate()}
          >
            Dừng
          </Button>
        )}
      </div>
      <p className="text-muted-foreground line-clamp-2 text-sm">{item.content}</p>
      <div className="bg-muted h-1.5 overflow-hidden rounded-full">
        <div
          className="bg-primary h-full rounded-full transition-[width]"
          style={{ width: `${percent}%` }}
        />
      </div>
      <p className="text-muted-foreground flex flex-wrap justify-between gap-2 text-xs">
        <span>
          Đã gửi {item.sent}/{item.total}
          {item.failed > 0 && `, lỗi ${item.failed}`}
          {item.error && `. ${item.error}`}
        </span>
        <span>{time.date}</span>
      </p>
    </li>
  );
}

function BroadcastContent() {
  const { user } = useAuth();
  const [isCreating, setIsCreating] = useState(false);
  const { data, isLoading } = useQuery({
    queryKey: ["broadcasts"],
    queryFn: broadcastService.list,
    refetchInterval: (query) =>
      query.state.data?.some((item) => item.status === "sending")
        ? REFRESH_MS
        : false,
  });
  const items = data ?? [];

  return (
    <div className="space-y-4 px-4 py-4 lg:px-6">
      <AppBreadcrumb
        items={[
          { label: "Trang chủ", href: "/", icon: <Home className="size-4" /> },
          { label: "Nhắn hàng loạt", href: "/broadcasts", icon: <Send className="size-4" /> },
        ]}
      />
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-lg font-semibold">Nhắn hàng loạt</h1>
        <Button type="button" size="sm" onClick={() => setIsCreating(true)}>
          <Plus className="size-4" />
          Tạo đợt gửi
        </Button>
      </div>

      {isLoading ? (
        <Skeleton className="h-32 w-full rounded-lg" />
      ) : items.length === 0 ? (
        <EmptyData
          icon={Send}
          title="Chưa có đợt gửi nào"
          description="Tạo đợt gửi để nhắn cho nhiều khách theo kênh hoặc nhãn."
          showButton={false}
        />
      ) : (
        <ul className="space-y-3">
          {items.map((item) => (
            <BroadcastRow key={item.id} item={item} />
          ))}
        </ul>
      )}

      {isCreating && (
        <BroadcastDialog
          open
          onOpenChange={setIsCreating}
          tenantId={user?.tenant_id ?? ""}
        />
      )}
    </div>
  );
}

export default function BroadcastsPage() {
  return (
    <ProtectedRoute requiredPermissions={[PERMISSIONS.SEND_BROADCAST]}>
      <BroadcastContent />
    </ProtectedRoute>
  );
}
