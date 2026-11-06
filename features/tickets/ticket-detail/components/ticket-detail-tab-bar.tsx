"use client";

import { IconReportMoney } from "@tabler/icons-react";
import { Home } from "lucide-react";
import { useParams } from "next/navigation";
import { useState, type ReactNode } from "react";
import { AppBreadcrumb } from "@/components/breadcrumb";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PERMISSIONS } from "@/constants/permission";
import { useAuth } from "@/contexts/auth-context";
import { TicketEventTimelineData } from "@/features/tickets/ticket-event/components/ticket-event-timeline-data";
import {
  useAssignTicket,
  useGetTicketById,
} from "@/hooks/ticket/ticket-list/use-ticket-list";
import {
  useTicketCalls,
  useTicketConversationLinks,
  useUpdateTicketStatus,
} from "@/hooks/ticket/ticket-list/use-ticket-workflow";
import { useListUser } from "@/hooks/user/use-list-user";
import type { Ticket } from "@/services/ticket/tickets/get-tickets";
import { convertDateTime } from "@/utils/convert-time";
import TicketDetailLiveChatContext from "../../ticket-context/components/ticket-context-board-data";
import { TicketSlaBadge } from "../../ticket-sla/components/ticket-sla-badge";
import { CustomerTicketList } from "../../ticket-list/components/customer-ticket-list";
import { TicketCallsPanel } from "./ticket-calls-panel";
import { TicketConversationsPanel } from "./ticket-conversations-panel";
import { TicketCustomerCard } from "./ticket-customer-card";
import { TicketWorkflowPanel } from "./ticket-workflow-panel";

const STATUS_OPTIONS = [
  { value: "pending", label: "Chờ xử lý" },
  { value: "open", label: "Đang mở" },
  { value: "in_progress", label: "Đang xử lý" },
  { value: "on_hold", label: "Tạm dừng" },
  { value: "resolved", label: "Đã giải quyết" },
  { value: "closed", label: "Đã đóng" },
  { value: "cancelled", label: "Đã hủy" },
];

const PRIORITY_LABELS: Record<string, string> = {
  low: "Thấp",
  medium: "Trung bình",
  high: "Cao",
  urgent: "Khẩn cấp",
  critical: "Nghiêm trọng",
};

const UNASSIGNED = "__none__";

function InfoRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 text-sm">
      <span className="text-muted-foreground shrink-0">{label}</span>
      <span className="min-w-0 truncate text-right">{children}</span>
    </div>
  );
}

function SlaDeadlineRow({
  label,
  dueAt,
  status,
}: {
  label: string;
  dueAt: string | null;
  status: string | null;
}) {
  if (!dueAt) return null;
  const due = convertDateTime(dueAt, "short");
  return (
    <InfoRow label={label}>
      <span className="inline-flex items-center gap-1.5">
        {due.date} {due.time}
        <TicketSlaBadge status={status} compact />
      </span>
    </InfoRow>
  );
}

function TicketInfoCard({ ticket }: { ticket: Ticket }) {
  const { hasPermission } = useAuth();
  const canAssign = hasPermission(PERMISSIONS.ASSIGN_TICKET);
  const canEdit = hasPermission(PERMISSIONS.EDIT_TICKET);
  const updateStatus = useUpdateTicketStatus(ticket.id);
  const assign = useAssignTicket();
  const { data: users } = useListUser(
    { page: 1, page_size: 100 },
    { enabled: canAssign },
  );
  const userItems = (users?.data.items ?? []).filter(
    (user) => user.tenant_id === ticket.tenant_id,
  );
  const created = convertDateTime(ticket.created_at, "short");

  return (
    <section className="space-y-3 rounded-lg border p-4">
      <h3 className="text-sm font-semibold">Thông tin ticket</h3>

      <Select
        value={ticket.status}
        disabled={!canEdit || updateStatus.isPending}
        onValueChange={(status) => updateStatus.mutate(status)}
      >
        <SelectTrigger className="w-full" aria-label="Trạng thái">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {STATUS_OPTIONS.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select
        value={ticket.assigned_to || UNASSIGNED}
        disabled={!canAssign || assign.isPending}
        onValueChange={(assigned_to) =>
          assigned_to !== UNASSIGNED &&
          assign.mutate({ id: ticket.id, payload: { assigned_to } })
        }
      >
        <SelectTrigger className="w-full" aria-label="Người xử lý">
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

      <div className="space-y-2 border-t pt-3">
        <InfoRow label="Ưu tiên">
          {PRIORITY_LABELS[ticket.priority] ?? ticket.priority}
        </InfoRow>
        <InfoRow label="Người tạo">{ticket.created_by_name ?? "—"}</InfoRow>
        <InfoRow label="Ngày tạo">
          {created.date} {created.time}
        </InfoRow>
        {ticket.template_name && (
          <InfoRow label="Mẫu">{ticket.template_name}</InfoRow>
        )}
      </div>

      {ticket.sla_id && (
        <div className="space-y-2 border-t pt-3">
          <InfoRow label="SLA">
            <span className="inline-flex items-center gap-1.5">
              {ticket.sla_name ?? "—"}
              <TicketSlaBadge status={ticket.sla_status} compact />
            </span>
          </InfoRow>
          <SlaDeadlineRow
            label="Hạn phản hồi"
            dueAt={ticket.first_response_due_at}
            status={ticket.sla_response_status}
          />
          <SlaDeadlineRow
            label="Hạn xử lý"
            dueAt={ticket.resolution_due_at}
            status={ticket.sla_resolution_status}
          />
        </div>
      )}

      {ticket.tags?.length > 0 && (
        <div className="flex flex-wrap gap-1.5 border-t pt-3">
          {ticket.tags.map((tag) => (
            <Badge
              key={tag.id}
              variant="secondary"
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
    </section>
  );
}

function CountLabel({ label, count }: { label: string; count?: number }) {
  return (
    <>
      {label}
      {count ? (
        <Badge variant="secondary" className="ml-1.5 h-5 px-1.5">
          {count}
        </Badge>
      ) : null}
    </>
  );
}

const TicketDetailGrid = () => {
  const params = useParams();
  const ticketId = params?.ticketId as string;
  const { hasPermission } = useAuth();
  const canChat = hasPermission(PERMISSIONS.VIEW_MESSAGING_CONVERSATIONS);
  const canCalls = hasPermission(PERMISSIONS.VIEW_CALL_LOGS);
  const [tab, setTab] = useState(
    canChat ? "chat" : canCalls ? "calls" : "activity",
  );

  const { data: ticketData, isLoading } = useGetTicketById(ticketId);
  const ticket = ticketData?.data;
  const { data: links } = useTicketConversationLinks(ticketId, canChat);
  const { data: calls } = useTicketCalls(ticketId, canCalls);

  return (
    <div className="w-full space-y-4 px-4 py-4">
      <AppBreadcrumb
        items={[
          {
            label: "Dashboard",
            href: "/dashboard",
            icon: <Home className="size-4" />,
          },
          {
            label: "Tickets",
            href: "/tickets",
            icon: <IconReportMoney className="size-4" />,
          },
          { label: ticket?.code ?? "Chi tiết ticket", href: "#" },
        ]}
      />

      {isLoading || !ticket ? (
        <Skeleton className="h-16 w-full" />
      ) : (
        <header>
          <p className="text-muted-foreground text-xs font-medium">
            {ticket.code}
          </p>
          <h1 className="text-xl font-semibold tracking-tight">
            {ticket.title}
          </h1>
          {ticket.description && (
            <p className="text-muted-foreground mt-1 line-clamp-3 text-sm whitespace-pre-line">
              {ticket.description}
            </p>
          )}
        </header>
      )}

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="min-w-0 space-y-4">
          <section className="rounded-lg border p-4">
            <TicketWorkflowPanel ticketId={ticketId} />
          </section>

          <Tabs value={tab} onValueChange={setTab}>
            <TabsList className="max-w-full overflow-x-auto">
              {canChat && (
                <TabsTrigger value="chat">
                  <CountLabel label="Phiên chat" count={links?.length} />
                </TabsTrigger>
              )}
              {canCalls && (
                <TabsTrigger value="calls">
                  <CountLabel label="Cuộc gọi" count={calls?.total} />
                </TabsTrigger>
              )}
              <TabsTrigger value="activity">Hoạt động</TabsTrigger>
              <TabsTrigger value="context">Bối cảnh</TabsTrigger>
            </TabsList>

            {canChat && ticket && (
              <TabsContent value="chat">
                <TicketConversationsPanel
                  ticketId={ticketId}
                  tenantId={ticket.tenant_id}
                />
              </TabsContent>
            )}
            {canCalls && (
              <TabsContent value="calls">
                <TicketCallsPanel ticketId={ticketId} />
              </TabsContent>
            )}
            <TabsContent value="activity">
              <div className="h-[calc(100vh-20rem)] min-h-[28rem] overflow-hidden rounded-md border">
                <TicketEventTimelineData />
              </div>
            </TabsContent>
            <TabsContent value="context">
              <div className="h-[calc(100vh-20rem)] min-h-[28rem] overflow-hidden rounded-md border p-2">
                <TicketDetailLiveChatContext ticketId={ticketId} />
              </div>
            </TabsContent>
          </Tabs>
        </div>

        <aside className="min-w-0 space-y-4">
          {ticket ? (
            <>
              <TicketInfoCard ticket={ticket} />
              <TicketCustomerCard
                ticketId={ticketId}
                tenantId={ticket.tenant_id}
              />
              {ticket.customer_id && (
                <CustomerTicketList
                  customerId={ticket.customer_id}
                  currentTicketId={ticket.id}
                  layout="compact"
                />
              )}
            </>
          ) : (
            <Skeleton className="h-64 w-full" />
          )}
        </aside>
      </div>
    </div>
  );
};

export default TicketDetailGrid;
