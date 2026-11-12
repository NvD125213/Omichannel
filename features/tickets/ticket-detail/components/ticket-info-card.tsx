"use client";

import type { ReactNode } from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { PERMISSIONS } from "@/constants/permission";
import { useAuth } from "@/contexts/auth-context";
import {
  useAssignTicket,
  useUpdateTicket,
} from "@/hooks/ticket/ticket-list/use-ticket-list";
import { useUpdateTicketStatus } from "@/hooks/ticket/ticket-list/use-ticket-workflow";
import { useListUser } from "@/hooks/user/use-list-user";
import type { ActionTicketRequest } from "@/services/ticket/tickets/action-tickets";
import type { Ticket } from "@/services/ticket/tickets/get-tickets";
import {
  TICKET_PRIORITY_OPTIONS,
  TICKET_STATUS_OPTIONS,
} from "../utils/ticket-labels";

const UNASSIGNED = "__none__";

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="space-y-1.5">
      <p className="text-muted-foreground text-xs font-medium">{label}</p>
      {children}
    </div>
  );
}

function InfoRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 text-sm">
      <span className="text-muted-foreground shrink-0">{label}</span>
      <span className="min-w-0 truncate text-right">{children}</span>
    </div>
  );
}

/** Thông tin xử lý: đổi trạng thái, người phụ trách, mức ưu tiên ngay trên trang. */
export function TicketInfoCard({ ticket }: { ticket: Ticket }) {
  const { hasPermission } = useAuth();
  const canAssign = hasPermission(PERMISSIONS.ASSIGN_TICKET);
  const canEdit = hasPermission(PERMISSIONS.EDIT_TICKET);
  const updateStatus = useUpdateTicketStatus(ticket.id);
  const updatePriority = useUpdateTicket();
  const assign = useAssignTicket();
  const { data: users } = useListUser(
    { page: 1, page_size: 100 },
    { enabled: canAssign },
  );
  const userItems = (users?.data.items ?? []).filter(
    (user) => user.tenant_id === ticket.tenant_id,
  );

  return (
    <section className="space-y-4 rounded-lg border p-4">
      <h3 className="text-sm font-semibold">Xử lý ticket</h3>

      <Field label="Trạng thái">
        <Select
          value={ticket.status}
          disabled={!canEdit || updateStatus.isPending}
          onValueChange={(status) => updateStatus.mutate(status)}
        >
          <SelectTrigger className="w-full" aria-label="Trạng thái">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {TICKET_STATUS_OPTIONS.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>

      <Field label="Người phụ trách">
        <Select
          value={ticket.assigned_to || UNASSIGNED}
          disabled={!canAssign || assign.isPending}
          onValueChange={(assigned_to) =>
            assigned_to !== UNASSIGNED &&
            assign.mutate({ id: ticket.id, payload: { assigned_to } })
          }
        >
          <SelectTrigger className="w-full" aria-label="Người phụ trách">
            <SelectValue placeholder="Chưa giao" />
          </SelectTrigger>
          <SelectContent>
            {!ticket.assigned_to && (
              <SelectItem value={UNASSIGNED} disabled>
                Chưa giao
              </SelectItem>
            )}
            {userItems.map((user) => (
              <SelectItem key={user.id} value={user.id}>
                {user.fullname || user.username}
              </SelectItem>
            ))}
            {ticket.assigned_to &&
              !userItems.some((user) => user.id === ticket.assigned_to) && (
                <SelectItem value={ticket.assigned_to}>
                  {ticket.assigned_to_name ?? ticket.assigned_to}
                </SelectItem>
              )}
          </SelectContent>
        </Select>
      </Field>

      <Field label="Mức ưu tiên">
        <Select
          value={ticket.priority}
          disabled={!canEdit || updatePriority.isPending}
          onValueChange={(priority) =>
            updatePriority.mutate({
              id: ticket.id,
              // API cập nhật từng phần; kiểu của form yêu cầu đủ trường nên ép kiểu
              payload: { priority } as ActionTicketRequest,
            })
          }
        >
          <SelectTrigger className="w-full" aria-label="Mức ưu tiên">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {TICKET_PRIORITY_OPTIONS.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>

      {(ticket.template_name || ticket.flow_name) && (
        <div className="space-y-2 border-t pt-3">
          {ticket.template_name && (
            <InfoRow label="Mẫu ticket">{ticket.template_name}</InfoRow>
          )}
          {ticket.flow_name && (
            <InfoRow label="Luồng xử lý">{ticket.flow_name}</InfoRow>
          )}
        </div>
      )}
    </section>
  );
}
