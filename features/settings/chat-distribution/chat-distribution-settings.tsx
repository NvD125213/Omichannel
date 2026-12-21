"use client";



import { asText } from "@/lib/i18n/translate";
import { useLocale } from "@/contexts/locale-context";
import { Info, LoaderCircle } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { PERMISSIONS } from "@/constants/permission";
import { useAuth } from "@/contexts/auth-context";
import {
  useChatPolicies,
  useSaveChatPolicy,
} from "@/hooks/chat-queue/use-chat-queue";
import { useListTenantInboxes } from "@/hooks/chatwoot/use-chatwoot";
import { useMe } from "@/hooks/user/use-me";
import { extractItems } from "@/services/chatwoot/config-resources";
import type {
  ChatMode,
  ChatPolicy,
  ChatPolicyConfig,
  ChatStrategy,
} from "@/services/chat-queue/service";

const MODES: { value: ChatMode; label: string; hint: string }[] = [
  {
    value: "manual",
    label: "Thủ công",
    hint: "Như trước đây: nhân viên tự chọn chat ở danh sách, quản trị viên gán được cho từng người.",
  },
  {
    value: "take",
    label: "Nhận chat",
    hint: "Chat chưa có người phụ trách hiện kèm nút Nhận. Ai bấm trước được, người còn lại được báo ngay. Chat chỉ mở sau khi nhận thành công.",
  },
  {
    value: "queue",
    label: "Hàng đợi",
    hint: "Hệ thống tự giao chat cho người đang Sẵn sàng của kênh, theo chiến lược bên dưới. Không ai rảnh thì chat nằm chờ cho mọi người tự nhận.",
  },
  {
    value: "shift",
    label: "Ca trực",
    hint: "Chỉ giao cho người đang trực theo lịch ca (người chính trước, dự phòng sau). Không có ca nào chạy thì chuyển sang chế độ nhận chat và báo quản trị viên.",
  },
];

const STRATEGIES: { value: ChatStrategy; label: string; hint: string }[] = [
  {
    value: "least_busy",
    label: "Ít chat nhất",
    hint: "Giao cho người đang giữ ít chat nhất; bằng nhau thì người lâu nhất chưa nhận.",
  },
  {
    value: "round_robin",
    label: "Xoay vòng",
    hint: "Giao lần lượt, người lâu nhất chưa nhận chat sẽ được giao trước.",
  },
];

/** Giá trị mặc định của từng chế độ, khớp backend (normalize_config) */
function defaultsFor(mode: ChatMode): Required<ChatPolicyConfig> {
  return {
    max_open_per_agent: 5,
    release_after_minutes: mode === "take" ? 0 : 10,
    alert_after_s: mode === "take" ? 300 : 120,
    fifo_window: 0,
    strategy: "least_busy",
    backup_after_s: 60,
  };
}

function withDefaults(
  mode: ChatMode,
  config: ChatPolicyConfig | undefined,
): Required<ChatPolicyConfig> {
  return { ...defaultsFor(mode), ...(config ?? {}) };
}

/** Chỉ những khóa mà chế độ này dùng, để so sánh "đã sửa chưa" và để gửi lên máy chủ */
function relevantKeys(mode: ChatMode): (keyof ChatPolicyConfig)[] {
  if (mode === "manual") return [];
  const common: (keyof ChatPolicyConfig)[] = [
    "max_open_per_agent",
    "release_after_minutes",
    "alert_after_s",
  ];
  if (mode === "take") return [...common, "fifo_window"];
  if (mode === "queue") return [...common, "strategy"];
  return [...common, "strategy", "backup_after_s"];
}

function pick(
  mode: ChatMode,
  config: Required<ChatPolicyConfig>,
): ChatPolicyConfig {
  return Object.fromEntries(
    relevantKeys(mode).map((key) => [key, config[key]]),
  );
}

function NumberField({
  id,
  label,
  hint,
  value,
  max = 100,
  onChange,
}: {
  id: string;
  label: string;
  hint: string;
  value: number;
  max?: number;
  onChange: (value: number) => void;
}) {
  const { tx: i18n } = useLocale();
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} className="text-xs">
        {i18n(label)}
      </Label>
      <Input
        id={id}
        type="number"
        min={0}
        max={max}
        inputMode="numeric"
        className="h-9 w-28"
        value={value}
        onChange={(event) =>
          onChange(Math.max(0, Math.min(max, Number(event.target.value) || 0)))
        }
      />
      <p className="text-muted-foreground max-w-xs text-xs">{i18n(hint)}</p>
    </div>
  );
}

/** Một dòng cấu hình: chế độ và các tuỳ chọn của chế độ đó, có nút Lưu khi đã sửa. */
function PolicyEditor({
  title,
  subtitle,
  badge,
  policy,
  inboxId,
}: {
  title: string;
  subtitle?: string;
  badge?: string;
  policy: ChatPolicy;
  inboxId: number | null;
}) {
  const { tx: i18n } = useLocale();
  const save = useSaveChatPolicy();
  const [mode, setMode] = useState<ChatMode>(policy.mode);
  const [config, setConfig] = useState(
    withDefaults(policy.mode, policy.config),
  );
  const key = inboxId ?? "default";

  // Dữ liệu máy chủ đổi (sau khi lưu hoặc tải lại) thì đưa form về đúng giá trị đó
  useEffect(() => {
    setMode(policy.mode);
    setConfig(withDefaults(policy.mode, policy.config));
  }, [policy.mode, policy.config]);

  const changeMode = (next: ChatMode) => {
    setMode(next);
    // Đổi chế độ thì lấy mặc định của chế độ mới (giữ lại giá trị đã lưu nếu quay về đúng chế độ đang lưu)
    setConfig(
      next === policy.mode
        ? withDefaults(next, policy.config)
        : defaultsFor(next),
    );
  };

  const saved = withDefaults(policy.mode, policy.config);
  const dirty =
    mode !== policy.mode ||
    relevantKeys(mode).some((name) => config[name] !== saved[name]);
  const current = MODES.find((item) => item.value === mode);
  const set = <K extends keyof ChatPolicyConfig>(
    name: K,
    value: Required<ChatPolicyConfig>[K],
  ) => setConfig((prev) => ({ ...prev, [name]: value }));

  return (
    <div className="bg-card space-y-4 rounded-xl border p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-semibold">{title}</h3>
            {badge && (
              <Badge variant="secondary" className="text-[11px]">
                {badge}
              </Badge>
            )}
          </div>
          {i18n(subtitle) && (
            <p className="text-muted-foreground text-xs">{i18n(subtitle)}</p>
          )}
        </div>
        <Select
          value={mode}
          onValueChange={(value) => changeMode(value as ChatMode)}
        >
          <SelectTrigger className="w-44" aria-label={i18n("Chế độ của {title}", { title: asText(title) })}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {MODES.map((item) => (
              <SelectItem key={item.value} value={item.value}>
                {i18n(item.label)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {current && (
        <p className="text-muted-foreground text-xs leading-relaxed">
          {i18n(current.hint)}
        </p>
      )}

      {mode === "shift" && (
        <p className="text-xs">
          {i18n("Lịch ca được xếp ở")}{" "}
          <Link
            href="/settings/chat-shifts"
            className="text-primary font-medium hover:underline"
          >
            {i18n("Ca trực")}
          </Link>
          .
        </p>
      )}

      {mode !== "manual" && (
        <div className="flex flex-wrap gap-x-8 gap-y-4">
          {(mode === "queue" || mode === "shift") && (
            <div className="space-y-1.5">
              <Label className="text-xs">{i18n("Cách chọn người")}</Label>
              <Select
                value={config.strategy}
                onValueChange={(value) =>
                  set("strategy", value as ChatStrategy)
                }
              >
                <SelectTrigger
                  className="h-9 w-44"
                  aria-label={i18n("Cách chọn người của {title}", { title: asText(title) })}
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {STRATEGIES.map((item) => (
                    <SelectItem key={item.value} value={item.value}>
                      {i18n(item.label)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-muted-foreground max-w-xs text-xs">
                {
                  i18n(STRATEGIES.find((item) => item.value === config.strategy)
                    ?.hint)
                }
              </p>
            </div>
          )}
          <NumberField
            id={`max-open-${key}`}
            label={i18n("Chat tối đa mỗi người")}
            hint={i18n("Số chat đang mở một nhân viên được giữ. 0 là không giới hạn. Quản trị viên không bị chặn.")}
            value={config.max_open_per_agent}
            onChange={(value) => set("max_open_per_agent", value)}
          />
          {mode === "take" && (
            <NumberField
              id={`fifo-${key}`}
              label={i18n("Chỉ cho nhận chat chờ lâu nhất")}
              hint={i18n("Chỉ chừng này chat chờ lâu nhất được bấm Nhận, để không ai chọn chat dễ. 0 là tắt.")}
              value={config.fifo_window}
              onChange={(value) => set("fifo_window", value)}
            />
          )}
          {mode === "shift" && (
            <NumberField
              id={`backup-${key}`}
              label={i18n("Người dự phòng nhận sau (giây)")}
              hint={i18n("Chờ chừng này giây mà không có người chính rảnh thì người dự phòng của ca được nhận.")}
              value={config.backup_after_s}
              max={600}
              onChange={(value) => set("backup_after_s", value)}
            />
          )}
          <NumberField
            id={`release-${key}`}
            label={i18n("Tự trả chat sau (phút)")}
            hint={i18n("Khách chờ quá chừng này phút mà chưa được trả lời thì chat tự về hàng chờ và người đó bị báo. 0 là tắt.")}
            value={config.release_after_minutes}
            max={240}
            onChange={(value) => set("release_after_minutes", value)}
          />
          <NumberField
            id={`alert-${key}`}
            label={i18n("Báo quản trị viên sau (giây)")}
            hint={i18n("Chat chờ quá chừng này giây mà chưa ai nhận thì báo admin-partner một lần. 0 là tắt.")}
            value={config.alert_after_s}
            max={3600}
            onChange={(value) => set("alert_after_s", value)}
          />
        </div>
      )}

      {dirty && (
        <div className="flex justify-end">
          <Button
            type="button"
            size="sm"
            disabled={save.isPending}
            onClick={() =>
              save.mutate({
                inbox_id: inboxId,
                mode,
                config: pick(mode, config),
              })
            }
          >
            {save.isPending && (
              <LoaderCircle className="size-4 animate-spin" aria-hidden />
            )}
            {i18n("Lưu")}
          </Button>
        </div>
      )}
    </div>
  );
}

export function ChatDistributionSettings() {
  const { tx: i18n } = useLocale();
  const { hasPermission } = useAuth();
  const { data: me } = useMe();
  const tenantId = (me as { tenant_id?: string } | undefined)?.tenant_id ?? "";
  const { data: policies, isLoading, isError } = useChatPolicies();
  const inboxesQuery = useListTenantInboxes(tenantId);

  const inboxes = useMemo(
    () =>
      extractItems<{ id: number; name?: string; channel_type?: string }>(
        inboxesQuery.data,
      ).filter((inbox) => typeof inbox.id === "number"),
    [inboxesQuery.data],
  );
  const own = useMemo(
    () =>
      new Map((policies?.inboxes ?? []).map((item) => [item.inbox_id, item])),
    [policies],
  );

  if (isLoading) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-28 rounded-xl" />
        <Skeleton className="h-28 rounded-xl" />
      </div>
    );
  }
  if (isError || !policies) {
    return (
      <p className="text-muted-foreground py-10 text-center text-sm">
        {i18n("Chưa tải được cấu hình chia chat.")}
      </p>
    );
  }

  return (
    <div className="space-y-5">
      <div className="bg-muted/40 text-muted-foreground flex gap-2 rounded-lg px-3 py-2.5 text-xs leading-relaxed">
        <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
        <p>
          {i18n("Bật một chế độ chia chat cho kênh sẽ tắt tính năng tự phân công của hệ thống nhắn tin ở kênh đó, để chỉ một bên quyết định người phụ trách. Chọn Thủ công thì cài đặt cũ được khôi phục. Chat đã chờ sẵn lúc bật sẽ vào hàng ngay. Hàng đợi và ca trực cần nhân viên đặt trạng thái Sẵn sàng ở thanh trên cùng.")}
          {!hasPermission(PERMISSIONS.MANAGE_CHAT_DISTRIBUTION) &&
            i18n(" Bạn chỉ xem được cấu hình.")}
        </p>
      </div>

      <PolicyEditor
        title={i18n("Mặc định của doanh nghiệp")}
        subtitle={i18n("Áp cho mọi kênh chưa được đặt riêng bên dưới.")}
        policy={policies.default}
        inboxId={null}
      />

      <div className="space-y-3">
        <h3 className="text-sm font-semibold">{i18n("Theo từng kênh")}</h3>
        {inboxesQuery.isLoading ? (
          <Skeleton className="h-28 rounded-xl" />
        ) : inboxes.length === 0 ? (
          <p className="text-muted-foreground text-sm">
            {i18n("Doanh nghiệp chưa có kênh chat nào.")}
          </p>
        ) : (
          inboxes.map((inbox) => {
            const policy = own.get(inbox.id) ?? {
              ...policies.default,
              source: "tenant" as const,
            };
            return (
              <PolicyEditor
                key={inbox.id}
                title={inbox.name || i18n("Kênh #{id}", { id: asText(inbox.id) })}
                subtitle={inbox.channel_type?.replace("Channel::", "")}
                badge={own.has(inbox.id) ? i18n("Đặt riêng") : i18n("Theo mặc định")}
                policy={policy}
                inboxId={inbox.id}
              />
            );
          })
        )}
      </div>
    </div>
  );
}
