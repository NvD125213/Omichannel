"use client";


import { useLocale } from "@/contexts/locale-context";
import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { PERMISSIONS } from "@/constants/permission";
import { useAuth } from "@/contexts/auth-context";
import { TicketSlaBadge } from "@/features/tickets/ticket-sla/components/ticket-sla-badge";
import { useGetTickets } from "@/hooks/ticket/ticket-list/use-ticket-list";
import { cn } from "@/lib/utils";
import type { Ticket } from "@/services/ticket/tickets/get-tickets";
import { convertDateTime } from "@/utils/convert-time";

const STATUS_LABELS: Record<string, string> = {
  pending: "Chờ xử lý",
  open: "Đang mở",
  in_progress: "Đang xử lý",
  on_hold: "Tạm dừng",
  resolved: "Đã giải quyết",
  closed: "Đã đóng",
  cancelled: "Đã hủy",
};

const PRIORITY_LABELS: Record<string, string> = {
  low: "Thấp",
  medium: "Trung bình",
  high: "Cao",
  urgent: "Khẩn cấp",
  critical: "Nghiêm trọng",
};

const STATUS_CLASS: Record<string, string> = {
  pending: "bg-yellow-100 text-yellow-800 dark:bg-yellow-500/15 dark:text-yellow-300",
  open: "bg-blue-100 text-blue-800 dark:bg-blue-500/15 dark:text-blue-300",
  in_progress: "bg-purple-100 text-purple-800 dark:bg-purple-500/15 dark:text-purple-300",
  on_hold: "bg-orange-100 text-orange-800 dark:bg-orange-500/15 dark:text-orange-300",
  resolved: "bg-green-100 text-green-800 dark:bg-green-500/15 dark:text-green-300",
  closed: "bg-muted text-muted-foreground",
  cancelled: "bg-red-100 text-red-800 dark:bg-red-500/15 dark:text-red-300",
};

const PRIORITY_CLASS: Record<string, string> = {
  low: "bg-blue-100 text-blue-800 dark:bg-blue-500/15 dark:text-blue-300",
  medium: "bg-cyan-100 text-cyan-800 dark:bg-cyan-500/15 dark:text-cyan-300",
  high: "bg-orange-100 text-orange-800 dark:bg-orange-500/15 dark:text-orange-300",
  urgent: "bg-red-100 text-red-800 dark:bg-red-500/15 dark:text-red-300",
  critical: "bg-red-600 text-white",
};

export function TicketStatusBadge({ status }: { status: string }) {
  const { tx: i18n } = useLocale();
  return (
    <Badge
      variant="secondary"
      className={cn(
        "h-5 px-1.5 text-[10px] font-medium",
        STATUS_CLASS[status],
      )}
    >
      {i18n(STATUS_LABELS[status]) ?? status}
    </Badge>
  );
}

export function TicketPriorityBadge({
  priority,
}: {
  priority?: string | null;
}) {
  const { tx: i18n } = useLocale();
  if (!priority) return null;
  return (
    <Badge
      variant="secondary"
      className={cn(
        "h-5 px-1.5 text-[10px] font-medium",
        PRIORITY_CLASS[priority],
      )}
    >
      {i18n(PRIORITY_LABELS[priority]) ?? priority}
    </Badge>
  );
}

function TicketEntry({
  ticket,
  current,
  layout,
}: {
  ticket: Ticket;
  current: boolean;
  layout: "compact" | "full";
}) {
  const { tx: i18n } = useLocale();
  const created = ticket.created_at
    ? convertDateTime(ticket.created_at, "short")
    : null;
  const when = created ? `${created.date} ${created.time.slice(0, 5)}` : null;
  const badges = (
    <>
      <TicketStatusBadge status={ticket.status} />
      <TicketPriorityBadge priority={ticket.priority} />
      <TicketSlaBadge
        status={ticket.sla_status}
        dueAt={ticket.resolution_due_at}
        compact
      />
    </>
  );

  const body =
    layout === "full" ? (
      <>
        <span className="text-muted-foreground w-28 shrink-0 truncate text-xs font-medium">
          {ticket.code}
          {current ? i18n(" · Đang xem") : ""}
        </span>
        <span className="min-w-0 flex-1 truncate text-sm font-medium">
          {ticket.title}
        </span>
        <span className="flex min-w-0 flex-wrap items-center gap-1.5">
          {badges}
          {ticket.assigned_to_name && (
            <span className="text-muted-foreground max-w-36 truncate text-xs">
              {ticket.assigned_to_name}
            </span>
          )}
          {when && (
            <span className="text-muted-foreground shrink-0 text-xs">{when}</span>
          )}
        </span>
      </>
    ) : (
      <>
        <div className="flex min-w-0 items-center justify-between gap-2">
          <span className="text-muted-foreground truncate text-xs font-medium">
            {ticket.code}
          </span>
          <span className="flex shrink-0 items-center gap-1.5">
            {current && (
              <span className="text-primary text-[10px] font-medium">
                {i18n("Đang xem")}
              </span>
            )}
            <TicketStatusBadge status={ticket.status} />
          </span>
        </div>
        <p className="line-clamp-2 text-sm font-medium break-words">
          {ticket.title}
        </p>
        <div className="flex min-w-0 flex-wrap items-center gap-1.5">
          <TicketPriorityBadge priority={ticket.priority} />
          <TicketSlaBadge
            status={ticket.sla_status}
            dueAt={ticket.resolution_due_at}
            compact
          />
          {ticket.assigned_to_name && (
            <span className="text-muted-foreground min-w-0 truncate text-xs">
              {ticket.assigned_to_name}
            </span>
          )}
        </div>
        {when && (
          <p className="text-muted-foreground text-xs">{when}</p>
        )}
      </>
    );

  const className = cn(
    "min-w-0 overflow-hidden rounded-md border px-3 py-2 transition-colors",
    current ? "border-primary/40 bg-primary/5" : "hover:bg-muted",
    layout === "full"
      ? "flex flex-col gap-1 sm:flex-row sm:items-center sm:gap-3"
      : "block space-y-1",
  );

  if (current) {
    return (
      <div className={className} aria-current="page">
        {body}
      </div>
    );
  }

  return (
    <Link href={`/tickets/${ticket.id}`} className={className}>
      {body}
    </Link>
  );
}

export function CustomerTicketList({
  customerId,
  currentTicketId,
  layout = "full",
  title = "Ticket của khách hàng",
}: {
  customerId: string;
  currentTicketId?: string;
  layout?: "compact" | "full";
  title?: string;
}) {
  const { tx: i18n } = useLocale();
  const { hasPermission } = useAuth();
  const canView = hasPermission(PERMISSIONS.VIEW_TICKETS);
  const [page, setPage] = useState(1);
  const pageSize = layout === "compact" ? 5 : 8;

  useEffect(() => {
    setPage(1);
  }, [customerId]);
  const { data, isLoading, isError } = useGetTickets(
    {
      customer_id: customerId,
      page,
      page_size: pageSize,
      brief: true,
    },
    canView && !!customerId,
  );

  if (!canView) return null;

  const payload = data?.status_code && data.status_code < 400 ? data.data : null;
  const items = payload?.items ?? [];
  const total = payload?.total ?? 0;
  const totalPages = payload?.total_pages ?? 1;

  return (
    <section className="min-w-0 space-y-3 overflow-hidden rounded-lg border p-4">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold">{i18n(title)}</h3>
        <div className="text-muted-foreground flex items-center gap-3 text-xs">
          {layout === "compact" && hasPermission(PERMISSIONS.VIEW_CUSTOMERS) && (
            <Link
              href={`/customers/${customerId}`}
              className="hover:text-foreground hover:underline"
            >
              {i18n("Hồ sơ")}
            </Link>
          )}
          {!isLoading && <span>{total}</span>}
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-2">
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-16 w-full" />
        </div>
      ) : isError || !payload ? (
        <p className="text-muted-foreground text-sm">
          {i18n("Không tải được danh sách ticket.")}
        </p>
      ) : items.length === 0 ? (
        <p className="text-muted-foreground text-sm">{i18n("Chưa có ticket.")}</p>
      ) : (
        <div className="space-y-2">
          {items.map((ticket) => (
            <TicketEntry
              key={ticket.id}
              ticket={ticket}
              current={ticket.id === currentTicketId}
              layout={layout}
            />
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-end gap-2">
          <span className="text-muted-foreground text-xs">
            {page}/{totalPages}
          </span>
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="size-7"
            disabled={page <= 1}
            onClick={() => setPage((current) => current - 1)}
          >
            <ChevronLeft className="size-4" />
            <span className="sr-only">{i18n("Trang trước")}</span>
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="size-7"
            disabled={page >= totalPages}
            onClick={() => setPage((current) => current + 1)}
          >
            <ChevronRight className="size-4" />
            <span className="sr-only">Trang sau</span>
          </Button>
        </div>
      )}
    </section>
  );
}
