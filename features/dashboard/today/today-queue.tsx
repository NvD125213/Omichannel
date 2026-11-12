"use client";

import {
  BellOff,
  Check,
  CircleCheck,
  Clock,
  Phone,
  UserCheck,
} from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { useCGVCallSDK } from "@/components/cgv-call-sdk-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Panel } from "@/features/analytics/components/kit/panel";
import { TaskFormDialog } from "@/features/tasks/components/task-form-dialog";
import { useUpdateWorkTask } from "@/hooks/work-task/use-work-tasks";
import { cn } from "@/lib/utils";
import type {
  TodayData,
  TodayItem,
  TodayKind,
  TodayTier,
} from "@/services/dashboard/service";
import {
  KINDS,
  KIND_ORDER,
  TIERS,
  TIER_ORDER,
  snoozeTarget,
} from "./today-meta";

/** Mỗi mức hiện trước chừng này dòng, phần còn lại nằm sau nút "Hiện thêm" để trang không dài lê thê */
const VISIBLE_PER_TIER = 6;

function PhoneAction({
  item,
  label,
  meId,
  compact = false,
}: {
  item: TodayItem;
  label: string;
  meId: string;
  /** Điện thoại: chỉ hiện biểu tượng để cả hàng thao tác nằm gọn một dòng */
  compact?: boolean;
}) {
  const { makeCall, ready } = useCGVCallSDK();
  const phone = item.data.phone?.trim();
  if (!phone) return null;
  return (
    <Button
      type="button"
      size="sm"
      variant="outline"
      className="h-8 gap-1.5"
      disabled={!ready}
      title={ready ? `Gọi ${phone}` : "Tổng đài chưa sẵn sàng"}
      onClick={() =>
        makeCall(phone, {
          customer_id: item.data.customer_id ?? null,
          user_id: meId,
          display_name: item.subtitle ?? item.title,
        })
      }
    >
      <Phone className="size-3.5" aria-hidden />
      <span className={compact ? "sr-only sm:not-sr-only" : undefined}>
        {label}
      </span>
    </Button>
  );
}

function TaskActions({
  item,
  canEdit,
  meId,
  onEdit,
}: {
  item: TodayItem;
  canEdit: boolean;
  meId: string;
  onEdit: (item: TodayItem) => void;
}) {
  const update = useUpdateWorkTask();
  const task = item.data.task;
  if (!task || !canEdit) return null;

  const complete = () =>
    update.mutate(
      { id: task.id, payload: { status: "done" } },
      {
        onSuccess: () =>
          toast.success("Đã xong việc", {
            action: {
              label: "Hoàn tác",
              onClick: () =>
                update.mutate({ id: task.id, payload: { status: "open" } }),
            },
          }),
      },
    );
  const snooze = (kind: Parameters<typeof snoozeTarget>[0], text: string) =>
    update.mutate(
      {
        id: task.id,
        payload: { due_at: snoozeTarget(kind, new Date()).toISOString() },
      },
      {
        onSuccess: () =>
          toast.success(`Đã hoãn tới ${text}`, {
            action: {
              label: "Hoàn tác",
              onClick: () =>
                update.mutate({
                  id: task.id,
                  payload: { due_at: task.due_at },
                }),
            },
          }),
      },
    );

  return (
    <>
      {!task.assignee && (
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="h-8 gap-1.5"
          disabled={update.isPending}
          onClick={() =>
            update.mutate(
              { id: task.id, payload: { assigned_to: meId } },
              { onSuccess: () => toast.success("Đã nhận việc") },
            )
          }
        >
          <UserCheck className="size-3.5" aria-hidden /> Nhận việc
        </Button>
      )}
      <PhoneAction item={item} label="Gọi" meId={meId} compact />
      <Button
        type="button"
        size="sm"
        className="h-8 gap-1.5"
        disabled={update.isPending}
        onClick={complete}
      >
        <Check className="size-3.5" aria-hidden /> Xong
      </Button>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            className="h-8 gap-1.5 px-2"
            aria-label="Hoãn việc"
            disabled={update.isPending}
          >
            <Clock className="size-3.5" aria-hidden /> Hoãn
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onClick={() => snooze("hour", "1 giờ nữa")}>
            Thêm 1 giờ
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => snooze("three-hours", "3 giờ nữa")}>
            Thêm 3 giờ
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => snooze("tomorrow", "9:00 sáng mai")}>
            Sáng mai (9:00)
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => snooze("monday", "9:00 thứ Hai")}>
            Thứ Hai tuần sau (9:00)
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => onEdit(item)}>
            Chọn thời gian khác…
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );
}

function Actions({
  item,
  canEdit,
  meId,
  onEdit,
}: {
  item: TodayItem;
  canEdit: boolean;
  meId: string;
  onEdit: (item: TodayItem) => void;
}) {
  if (item.kind === "task")
    return (
      <TaskActions item={item} canEdit={canEdit} meId={meId} onEdit={onEdit} />
    );
  if (item.kind === "call") {
    return (
      <>
        <PhoneAction item={item} label="Gọi lại" meId={meId} />
        <Button asChild size="sm" variant="ghost" className="h-8 px-2">
          <Link href={item.url}>Lịch sử</Link>
        </Button>
      </>
    );
  }
  if (item.kind === "lead") {
    return (
      <>
        <PhoneAction item={item} label="Gọi" meId={meId} />
        <Button asChild size="sm" variant="ghost" className="h-8 px-2">
          <Link href={item.url}>Mở</Link>
        </Button>
      </>
    );
  }
  return (
    <Button
      asChild
      size="sm"
      variant={item.kind === "conversation" ? "default" : "outline"}
      className="h-8"
    >
      <Link href={item.url}>
        {item.kind === "conversation" ? "Trả lời" : "Mở"}
      </Link>
    </Button>
  );
}

function QueueRow({
  item,
  canEdit,
  meId,
  onEdit,
}: {
  item: TodayItem;
  canEdit: boolean;
  meId: string;
  onEdit: (item: TodayItem) => void;
}) {
  const tier = TIERS[item.tier];
  const kind = KINDS[item.kind];
  const KindIcon = kind.icon;
  return (
    <li className="hover:bg-muted/30 flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:gap-3">
      <div className="flex min-w-0 flex-1 items-start gap-3">
        <span
          className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full"
          style={{
            backgroundColor: `color-mix(in oklab, ${tier.accent} 14%, transparent)`,
          }}
          title={kind.label}
        >
          <KindIcon
            className="size-4"
            style={{ color: tier.text }}
            aria-label={kind.label}
          />
        </span>
        <div className="min-w-0 flex-1 space-y-0.5">
          <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5">
            <Link
              href={item.url}
              className="min-w-0 truncate text-sm font-medium hover:underline"
            >
              {item.title}
            </Link>
            {item.priority === "high" && (
              <Badge variant="destructive" className="text-[11px]">
                Gấp
              </Badge>
            )}
            {item.data.task_type_label && (
              <Badge variant="secondary" className="text-[11px]">
                {item.data.task_type_label}
              </Badge>
            )}
          </div>
          {item.subtitle && (
            <p className="text-muted-foreground truncate text-xs">
              {item.subtitle}
            </p>
          )}
          <p className="text-xs font-medium" style={{ color: tier.text }}>
            {item.reason}
            {item.assignee && (
              <span className="text-muted-foreground font-normal">
                {" "}
                · {item.assignee}
              </span>
            )}
          </p>
        </div>
      </div>
      <div className="flex shrink-0 flex-wrap items-center gap-1.5 pl-11 sm:pl-0">
        <Actions item={item} canEdit={canEdit} meId={meId} onEdit={onEdit} />
      </div>
    </li>
  );
}

export function TodayQueue({
  data,
  tier: tierFilter,
  onClearTier,
  canEdit,
}: {
  data: TodayData;
  tier: TodayTier | null;
  onClearTier: () => void;
  canEdit: boolean;
}) {
  const [kindFilter, setKindFilter] = useState<TodayKind | null>(null);
  const [expanded, setExpanded] = useState<Set<TodayTier>>(new Set());
  const [editing, setEditing] = useState<TodayItem | null>(null);

  const kindCounts = useMemo(() => {
    const counts = new Map<TodayKind, number>();
    for (const item of data.queue)
      counts.set(item.kind, (counts.get(item.kind) ?? 0) + 1);
    return counts;
  }, [data.queue]);

  const visible = useMemo(
    () =>
      data.queue.filter(
        (item) =>
          (!kindFilter || item.kind === kindFilter) &&
          (!tierFilter || item.tier === tierFilter),
      ),
    [data.queue, kindFilter, tierFilter],
  );
  const tiers = TIER_ORDER.filter((tier) =>
    visible.some((item) => item.tier === tier),
  );
  const total = data.queue.length;
  const filtering = !!kindFilter || !!tierFilter;

  return (
    <Panel
      title="Việc cần xử lý"
      description="Xếp theo độ gấp: khách đang chờ, quá hạn, sắp đến hạn, rồi phần còn lại của hôm nay."
      bodyClassName="p-0"
      actions={
        filtering && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              setKindFilter(null);
              onClearTier();
            }}
          >
            Bỏ lọc
          </Button>
        )
      }
    >
      {total > 0 && (
        <div
          className="flex flex-wrap gap-1.5 border-b px-4 py-2.5"
          role="group"
          aria-label="Lọc theo loại"
        >
          <FilterChip
            active={!kindFilter}
            onClick={() => setKindFilter(null)}
            label="Tất cả"
            count={total}
          />
          {KIND_ORDER.filter((kind) => kindCounts.has(kind)).map((kind) => (
            <FilterChip
              key={kind}
              active={kindFilter === kind}
              onClick={() => setKindFilter(kindFilter === kind ? null : kind)}
              label={KINDS[kind].label}
              count={kindCounts.get(kind) ?? 0}
            />
          ))}
        </div>
      )}

      {total === 0 ? (
        <EmptyToday data={data} />
      ) : visible.length === 0 ? (
        <p className="text-muted-foreground py-10 text-center text-sm">
          Không có việc nào khớp bộ lọc.
        </p>
      ) : (
        <div className="divide-y">
          {tiers.map((tier) => {
            const meta = TIERS[tier];
            const rows = visible.filter((item) => item.tier === tier);
            const open = expanded.has(tier) || !!tierFilter || !!kindFilter;
            const shown = open ? rows : rows.slice(0, VISIBLE_PER_TIER);
            const Icon = meta.icon;
            const hiddenByLimit = data.tiers[tier] - rows.length;
            return (
              <section key={tier} aria-label={meta.label}>
                <h3 className="bg-muted/40 flex items-center gap-2 px-4 py-2 text-xs font-semibold">
                  <Icon
                    className="size-3.5"
                    style={{ color: meta.text }}
                    aria-hidden
                  />
                  {meta.label}
                  <span className="text-muted-foreground font-normal tabular-nums">
                    {filtering ? rows.length : data.tiers[tier]}
                  </span>
                </h3>
                <ul className="divide-y">
                  {shown.map((item) => (
                    <QueueRow
                      key={item.key}
                      item={item}
                      canEdit={canEdit}
                      meId={data.user.id}
                      onEdit={setEditing}
                    />
                  ))}
                </ul>
                {(rows.length > shown.length ||
                  (hiddenByLimit > 0 && !filtering)) && (
                  <div className="text-muted-foreground flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2 text-xs">
                    {rows.length > shown.length && (
                      <button
                        type="button"
                        className="text-primary font-medium hover:underline"
                        onClick={() =>
                          setExpanded((current) => new Set(current).add(tier))
                        }
                      >
                        Hiện thêm {rows.length - shown.length} việc
                      </button>
                    )}
                    {hiddenByLimit > 0 && !filtering && (
                      <span>
                        Đang hiện {rows.length} việc gấp nhất trong{" "}
                        {data.tiers[tier]}.
                      </span>
                    )}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}

      {editing?.data.task && (
        <TaskFormDialog
          task={editing.data.task}
          onClose={() => setEditing(null)}
        />
      )}
    </Panel>
  );
}

function FilterChip({
  active,
  onClick,
  label,
  count,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  count: number;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "focus-visible:ring-ring/60 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs outline-none focus-visible:ring-2",
        active
          ? "bg-primary text-primary-foreground border-primary"
          : "hover:bg-muted",
      )}
    >
      {label}
      <span
        className={cn(
          "tabular-nums",
          active ? "opacity-80" : "text-muted-foreground",
        )}
      >
        {count}
      </span>
    </button>
  );
}

function EmptyToday({ data }: { data: TodayData }) {
  const upcoming = data.counts.tasks?.upcoming ?? 0;
  const noDue = data.counts.tasks?.no_due ?? 0;
  const tomorrow = data.week?.[1];
  const nothingAvailable = Object.values(data.sources).every(
    (state) => state === "off",
  );
  return (
    <div className="flex flex-col items-center gap-2 px-4 py-12 text-center">
      {nothingAvailable ? (
        <>
          <BellOff className="text-muted-foreground size-8" aria-hidden />
          <p className="text-sm font-medium">
            Tài khoản chưa được cấp quyền xem việc nào
          </p>
          <p className="text-muted-foreground max-w-sm text-xs">
            Liên hệ quản trị viên để được cấp quyền xem công việc, ticket hoặc
            hội thoại.
          </p>
        </>
      ) : (
        <>
          <CircleCheck
            className="size-8"
            style={{ color: "var(--viz-status-good)" }}
            aria-hidden
          />
          <p className="text-sm font-medium">
            Không còn việc nào cần xử lý lúc này
          </p>
          <p className="text-muted-foreground max-w-sm text-xs">
            {tomorrow && tomorrow.tasks + tomorrow.tickets > 0
              ? `Ngày mai có ${tomorrow.tasks + tomorrow.tickets} việc đến hạn.`
              : upcoming > 0
                ? `${upcoming} việc đến hạn trong 7 ngày tới.`
                : "Khi có khách chờ, việc đến hạn hay lead mới, chúng sẽ hiện ở đây."}
            {noDue > 0 && ` ${noDue} việc đang mở chưa đặt hạn.`}
          </p>
        </>
      )}
    </div>
  );
}
