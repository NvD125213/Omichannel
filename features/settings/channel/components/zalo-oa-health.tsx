"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { formatDistanceToNow } from "date-fns";
import { enUS, vi } from "date-fns/locale";
import { Activity, CheckCircle2, Loader2, RefreshCw, TriangleAlert, Wrench, XCircle } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { useLocale } from "@/contexts/locale-context";
import { cn } from "@/lib/utils";
import {
  checkZaloOaHealth,
  getZaloOaHealth,
  type ZaloChannelHealth,
} from "@/services/chatwoot/zalo-oa";

const STATUS = {
  ok: { label: "Hoạt động bình thường", icon: CheckCircle2, tone: "text-emerald-600 dark:text-emerald-400" },
  warning: { label: "Cần chú ý", icon: TriangleAlert, tone: "text-amber-600 dark:text-amber-400" },
  error: { label: "Mất kết nối", icon: XCircle, tone: "text-destructive" },
} as const;

const HEAL_LABELS: Record<string, string> = {
  token_refresh: "Làm mới quyền truy cập Zalo",
  webhook_url: "Đặt lại địa chỉ nhận tin trả lời",
  requeue_failed: "Xử lý lại sự kiện lỗi",
};

export const zaloHealthKey = (tenantId: string) => ["zalo-oa-health", tenantId];

/** Tình trạng các kênh Zalo OA; chatservice tự kiểm tra mỗi 5 phút nên chỉ cần đọc lại mỗi phút. */
export function useZaloOaHealth(tenantId: string) {
  return useQuery({
    queryKey: zaloHealthKey(tenantId),
    queryFn: () => getZaloOaHealth(tenantId),
    enabled: !!tenantId,
    refetchInterval: 60_000,
    select: (res) => (res.status_code === 200 ? res.data.items : []),
  });
}

function Metric({ label, value, warn }: { label: string; value: string; warn?: boolean }) {
  return (
    <div className="min-w-0">
      <dt className="text-muted-foreground text-xs">{label}</dt>
      <dd className={cn("truncate text-sm tabular-nums", warn && "text-amber-700 dark:text-amber-300")}>{value}</dd>
    </div>
  );
}

export function ZaloOaHealthBlock({
  tenantId,
  confId,
  health,
  canManage,
}: {
  tenantId: string;
  confId: string;
  health?: ZaloChannelHealth;
  canManage: boolean;
}) {
  const { tx: i18n, locale } = useLocale();
  const queryClient = useQueryClient();
  const ago = (iso?: string | null) =>
    iso
      ? formatDistanceToNow(new Date(iso), { addSuffix: true, locale: locale === "en" ? enUS : vi })
      : i18n("chưa có");

  const check = useMutation({
    mutationFn: () => checkZaloOaHealth(tenantId, confId),
    onSuccess: (res) => {
      if (res.status_code >= 400) {
        toast.error(i18n(res.message));
        return;
      }
      const after = res.data.items[0];
      toast.success(
        after?.status === "error"
          ? i18n("Đã thử kết nối lại nhưng kênh vẫn lỗi")
          : i18n("Đã kiểm tra, kênh đang kết nối"),
      );
      queryClient.invalidateQueries({ queryKey: zaloHealthKey(tenantId) });
    },
    onError: () => toast.error(i18n("Chưa kiểm tra được. Bạn thử lại nhé.")),
  });

  if (!health) {
    return (
      <p className="text-muted-foreground px-3 pb-3 text-xs">
        {i18n("Chưa có kết quả kiểm tra. Hệ thống kiểm tra kênh mỗi 5 phút.")}
      </p>
    );
  }

  const status = STATUS[health.status] ?? STATUS.warning;
  const Icon = status.icon;
  const events = health.events;
  const queue = health.queue;
  const recon = health.reconcile;
  // Câu theo mã lỗi để dịch được; mã lạ thì dùng câu server gửi
  const problemText = (code: string, fallback: string) => {
    switch (code) {
      case "need_auth":
        return i18n("Zalo OA mất quyền truy cập. Cần cấp quyền lại.");
      case "bridge":
        return i18n("Kết nối giữa kênh Zalo và hộp thư chat đang lỗi.");
      case "webhook_url":
        return i18n("Không đặt lại được địa chỉ nhận tin trả lời của kênh.");
      case "queue_failed":
        return i18n("{v0} sự kiện Zalo xử lý lỗi trong 24 giờ qua.", { v0: String(queue?.failed_24h ?? 0) });
      case "queue_backlog":
        return i18n("Tin Zalo đang chờ xử lý quá 10 phút.");
      case "missed_customer_messages":
        return i18n("{v0} tin của khách trong 7 ngày chỉ có nhờ đối chiếu: Zalo không gửi đủ sự kiện tin khách.", {
          v0: String(recon?.backfilled_in_7d ?? 0),
        });
      case "oa_send_events_off":
        return i18n(
          "Zalo không gửi sự kiện “OA gửi tin”: tin gửi từ oa.zalo.me chỉ hiện dạng ghi chú bổ sung. Bật các sự kiện oa_send_* trong mục Webhook của Zalo App.",
        );
      default:
        return i18n(fallback);
    }
  };
  const recentHeals = (health.healed ?? []).filter((h) => h.action in HEAL_LABELS);

  return (
    <div className="space-y-3 border-t bg-muted/20 p-3">
      <div className="flex flex-wrap items-center gap-2">
        <Activity className="text-muted-foreground size-4" aria-hidden />
        <span className="text-sm font-medium">{i18n("Tình trạng kênh")}</span>
        <span className={cn("inline-flex items-center gap-1 text-sm", status.tone)}>
          <Icon className="size-4" aria-hidden />
          {i18n(status.label)}
        </span>
        <span className="text-muted-foreground text-xs">
          · {i18n("kiểm tra {v0}", { v0: ago(health.checked_at) })}
        </span>
        {canManage ? (
          <Button
            size="sm"
            variant="outline"
            className="ml-auto"
            disabled={check.isPending}
            onClick={() => check.mutate()}
          >
            {check.isPending ? <Loader2 className="size-3.5 animate-spin" /> : <RefreshCw className="size-3.5" />}
            {i18n("Kiểm tra và kết nối lại")}
          </Button>
        ) : null}
      </div>

      {health.problems.length > 0 ? (
        <ul className="space-y-1">
          {health.problems.map((problem) => (
            <li
              key={problem.code}
              className={cn(
                "flex items-start gap-2 rounded-md border px-2.5 py-1.5 text-sm",
                problem.level === "error"
                  ? "border-destructive/40 bg-destructive/10"
                  : "border-amber-500/40 bg-amber-500/10 text-amber-900 dark:text-amber-200",
              )}
            >
              <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
              {problemText(problem.code, problem.text)}
            </li>
          ))}
        </ul>
      ) : null}

      <dl className="grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-3">
        <Metric label={i18n("Sự kiện Zalo gần nhất")} value={ago(events?.last_at)} />
        <Metric label={i18n("Tin khách gần nhất")} value={ago(events?.last_customer_message_at)} />
        <Metric label={i18n("Sự kiện trong 24 giờ")} value={String(events?.count_24h ?? 0)} />
        <Metric
          label={i18n("Đang chờ xử lý / lỗi 24 giờ")}
          value={`${queue?.pending ?? 0} / ${queue?.failed_24h ?? 0}`}
          warn={!!queue?.failed_24h}
        />
        <Metric
          label={i18n("Tin bù 7 ngày (khách / OA)")}
          value={`${recon?.backfilled_in_7d ?? 0} / ${recon?.backfilled_out_7d ?? 0}`}
          warn={!!recon?.backfilled_in_7d}
        />
        <Metric label={i18n("Đối chiếu gần nhất")} value={ago(recon?.last_run_at)} />
      </dl>

      {recentHeals.length > 0 ? (
        <p className="text-muted-foreground flex flex-wrap items-center gap-x-2 text-xs">
          <Wrench className="size-3.5" aria-hidden />
          {i18n("Tự sửa gần nhất:")}
          {recentHeals.map((h) => (
            <span key={h.action + h.at}>
              {i18n(HEAL_LABELS[h.action])} {h.ok ? "✓" : "✗"} ({ago(h.at)})
            </span>
          ))}
        </p>
      ) : null}
    </div>
  );
}
