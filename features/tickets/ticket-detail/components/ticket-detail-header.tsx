"use client";


import { useLocale } from "@/contexts/locale-context";
import {
  CheckCircle2,
  Copy,
  Link2,
  MoreHorizontal,
  Pause,
  Pencil,
  Play,
  RotateCcw,
  Send,
  Trash2,
  UserCheck,
  XCircle,
  type LucideIcon,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { PERMISSIONS } from "@/constants/permission";
import { useAuth } from "@/contexts/auth-context";
import {
  CustomerAvatar,
  formatStamp,
  timeAgo,
} from "@/features/customers/components/profile/customer-kit";
import {
  TicketPriorityBadge,
  TicketStatusBadge,
} from "@/features/tickets/ticket-list/components/customer-ticket-list";
import { TicketCreateSheet } from "@/features/tickets/ticket-list/components/ticket-sheet-sidebar";
import {
  ZaloSendDialog,
  useCanSendZalo,
} from "@/features/zalo-zbs/components/zalo-send-dialog";
import type { Ticket as FormTicket } from "@/features/tickets/ticket-list/utils/ticket-schema";
import {
  useAssignTicket,
  useDeleteTicket,
} from "@/hooks/ticket/ticket-list/use-ticket-list";
import { useUpdateTicketStatus } from "@/hooks/ticket/ticket-list/use-ticket-workflow";
import { cn } from "@/lib/utils";
import type { Ticket } from "@/services/ticket/tickets/get-tickets";
import { TicketSlaBadge } from "../../ticket-sla/components/ticket-sla-badge";

interface StatusAction {
  label: string;
  to: string;
  icon: LucideIcon;
  primary?: boolean;
}

/** Thao tác chuyển trạng thái hợp lý nhất với từng trạng thái hiện tại. */
const STATUS_ACTIONS: Record<string, StatusAction[]> = {
  pending: [{ label: "Bắt đầu xử lý", to: "in_progress", icon: Play, primary: true }],
  open: [{ label: "Bắt đầu xử lý", to: "in_progress", icon: Play, primary: true }],
  in_progress: [
    { label: "Đã giải quyết", to: "resolved", icon: CheckCircle2, primary: true },
    { label: "Tạm dừng", to: "on_hold", icon: Pause },
  ],
  on_hold: [
    { label: "Tiếp tục xử lý", to: "in_progress", icon: Play, primary: true },
  ],
  resolved: [
    { label: "Đóng ticket", to: "closed", icon: XCircle, primary: true },
    { label: "Mở lại", to: "open", icon: RotateCcw },
  ],
  closed: [{ label: "Mở lại", to: "open", icon: RotateCcw, primary: true }],
  cancelled: [{ label: "Mở lại", to: "open", icon: RotateCcw, primary: true }],
};

/** Form chỉnh sửa đọc dữ liệu mở rộng dạng mảng {key, value}; API chi tiết trả object. */
function toFormTicket(ticket: Ticket): FormTicket {
  const data = ticket.extension_data;
  const extension_data = Array.isArray(data)
    ? data
    : data && typeof data === "object"
      ? Object.entries(data as Record<string, unknown>).map(([key, value]) => ({
          key,
          value: value === null || value === undefined ? "" : String(value),
        }))
      : [];
  return { ...ticket, extension_data, tags: ticket.tags ?? [] } as unknown as FormTicket;
}

export function TicketDetailHeader({ ticket }: { ticket: Ticket }) {
  const { tx: i18n } = useLocale();
  const router = useRouter();
  const { user, hasPermission } = useAuth();
  const canEdit = hasPermission(PERMISSIONS.EDIT_TICKET);
  const canAssign = hasPermission(PERMISSIONS.ASSIGN_TICKET);
  const canDelete = hasPermission(PERMISSIONS.DELETE_TICKET);
  const updateStatus = useUpdateTicketStatus(ticket.id);
  const assign = useAssignTicket();
  const deleteTicket = useDeleteTicket();
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [isZaloOpen, setIsZaloOpen] = useState(false);
  const canSendZalo = useCanSendZalo();

  const actions = canEdit ? (STATUS_ACTIONS[ticket.status] ?? []) : [];
  const isMine = !!user?.id && ticket.assigned_to === user.id;
  const canTake = canAssign && !!user?.id && !isMine && ticket.status !== "closed";

  const copy = async (value: string, message: string) => {
    try {
      await navigator.clipboard.writeText(value);
      toast.success(message);
    } catch {
      toast.error(i18n("Không sao chép được"));
    }
  };

  return (
    <header className="bg-card space-y-3 rounded-xl border p-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              title={i18n("Sao chép mã ticket")}
              onClick={() => copy(ticket.code, "Đã sao chép mã ticket")}
              className="bg-muted text-muted-foreground hover:text-foreground rounded px-1.5 py-0.5 font-mono text-xs"
            >
              {ticket.code}
            </button>
            <TicketStatusBadge status={ticket.status} />
            <TicketPriorityBadge priority={ticket.priority} />
            <TicketSlaBadge status={ticket.sla_status} dueAt={ticket.resolution_due_at} />
          </div>
          <h1 className="text-xl font-semibold tracking-tight break-words">
            {ticket.title}
          </h1>
          <div className="text-muted-foreground flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
            <span className="flex items-center gap-1.5">
              {ticket.assigned_to_name ? (
                <>
                  <CustomerAvatar
                    name={ticket.assigned_to_name}
                    className="size-5 text-[10px]"
                  />
                  {i18n("Phụ trách:")}
                  <span className="text-foreground font-medium">
                    {ticket.assigned_to_name}
                  </span>
                </>
              ) : (
                <span className="font-medium text-amber-600 dark:text-amber-400">
                  {i18n("Chưa có người phụ trách")}
                </span>
              )}
            </span>
            <span>
              {i18n("Tạo bởi")} {ticket.created_by_name ?? "—"} · {formatStamp(ticket.created_at)}
            </span>
            {ticket.last_activity_at && (
              <span title={formatStamp(ticket.last_activity_at)}>
                {i18n("Hoạt động gần nhất")} {timeAgo(ticket.last_activity_at)}
              </span>
            )}
            {ticket.closed_at && (
              <span>{i18n("Đóng lúc")} {formatStamp(ticket.closed_at)}</span>
            )}
          </div>
          {ticket.tags?.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {ticket.tags.map((tag) => (
                <Badge
                  key={tag.id}
                  variant="secondary"
                  className="h-5 px-1.5 text-[11px]"
                  style={
                    tag.color
                      ? { backgroundColor: tag.color, color: "#ffffff" }
                      : undefined
                  }
                >
                  {tag.name}
                </Badge>
              ))}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canTake && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={assign.isPending}
              onClick={() =>
                assign.mutate({
                  id: ticket.id,
                  payload: { assigned_to: user?.id ?? "" },
                })
              }
            >
              <UserCheck className="size-4" />
              {i18n("Nhận xử lý")}
            </Button>
          )}
          {actions.map((action) => (
            <Button
              key={action.to}
              type="button"
              size="sm"
              variant={action.primary ? "default" : "outline"}
              disabled={updateStatus.isPending}
              onClick={() => updateStatus.mutate(action.to)}
            >
              <action.icon className="size-4" />
              {i18n(action.label)}
            </Button>
          ))}
          {canEdit && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsEditOpen(true)}
            >
              <Pencil className="size-4" />
              {i18n("Sửa")}
            </Button>
          )}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="size-8"
              >
                <MoreHorizontal className="size-4" />
                <span className="sr-only">{i18n("Thêm thao tác")}</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              <DropdownMenuItem
                onSelect={() =>
                  copy(window.location.href, "Đã sao chép liên kết ticket")
                }
              >
                <Link2 className="size-4" />
                {i18n("Sao chép liên kết")}
              </DropdownMenuItem>
              <DropdownMenuItem
                onSelect={() => copy(ticket.code, "Đã sao chép mã ticket")}
              >
                <Copy className="size-4" />
                {i18n("Sao chép mã ticket")}
              </DropdownMenuItem>
              {canSendZalo && ticket.customer_id && (
                <DropdownMenuItem onSelect={() => setIsZaloOpen(true)}>
                  <Send className="size-4" />
                  {i18n("Gửi tin ZBS")}
                </DropdownMenuItem>
              )}
              {canDelete && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    variant="destructive"
                    onSelect={() => setIsDeleteOpen(true)}
                  >
                    <Trash2 className="size-4" />
                    {i18n("Xóa ticket")}
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {isZaloOpen && (
        <ZaloSendDialog
          open
          onOpenChange={setIsZaloOpen}
          source="ticket"
          ticketId={ticket.id}
        />
      )}
      {isEditOpen && (
        <TicketCreateSheet
          ticket={toFormTicket(ticket)}
          open={isEditOpen}
          onOpenChange={setIsEditOpen}
        />
      )}
      <ConfirmDialog
        open={isDeleteOpen}
        onOpenChange={setIsDeleteOpen}
        title={i18n("Xóa ticket?")}
        description={
          <>
            Ticket <span className={cn("font-semibold")}>{ticket.code}</span> {i18n("cùng lịch sử hoạt động, luồng và liên kết hội thoại sẽ bị xóa vĩnh viễn.")}
          </>
        }
        confirmText={i18n("Xóa ticket")}
        cancelText={i18n("Giữ lại")}
        loading={deleteTicket.isPending}
        onConfirm={() =>
          deleteTicket.mutate(ticket.id, {
            onSuccess: (response) => {
              if (response.status_code < 400) router.push("/tickets");
            },
          })
        }
      />
    </header>
  );
}
