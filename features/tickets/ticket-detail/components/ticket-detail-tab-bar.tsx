"use client";


import { useLocale } from "@/contexts/locale-context";
import { IconReportMoney } from "@tabler/icons-react";
import { Home } from "lucide-react";
import { useParams } from "next/navigation";
import { useState } from "react";
import { AppBreadcrumb } from "@/components/breadcrumb";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PERMISSIONS } from "@/constants/permission";
import { useAuth } from "@/contexts/auth-context";
import { useGetTicketById } from "@/hooks/ticket/ticket-list/use-ticket-list";
import {
  useTicketCalls,
  useTicketConversationLinks,
} from "@/hooks/ticket/ticket-list/use-ticket-workflow";
import TicketDetailLiveChatContext from "../../ticket-context/components/ticket-context-board-data";
import { CustomerTicketList } from "../../ticket-list/components/customer-ticket-list";
import { TicketActivityFeed } from "./ticket-activity-feed";
import { TicketCallsPanel } from "./ticket-calls-panel";
import { TicketConversationsPanel } from "./ticket-conversations-panel";
import { TicketCustomerCard } from "./ticket-customer-card";
import { TicketDescriptionCard } from "./ticket-description-card";
import { TicketDetailHeader } from "./ticket-detail-header";
import { TicketInfoCard } from "./ticket-info-card";
import { TicketSlaPanel } from "./ticket-sla-panel";
import { TicketWorkflowPanel } from "./ticket-workflow-panel";

function CountLabel({ label, count }: { label: string; count?: number }) {
  const { tx: i18n } = useLocale();
  return (
    <>
      {i18n(label)}
      {count ? (
        <Badge variant="secondary" className="ml-1.5 h-5 px-1.5">
          {count}
        </Badge>
      ) : null}
    </>
  );
}

const TicketDetailGrid = () => {
  const { tx: i18n } = useLocale();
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
        <Skeleton className="h-28 w-full" />
      ) : (
        <TicketDetailHeader ticket={ticket} />
      )}

      {ticket && <TicketDescriptionCard ticket={ticket} />}

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="min-w-0 space-y-4">
          <section className="rounded-lg border p-4">
            <TicketWorkflowPanel ticketId={ticketId} />
          </section>

          <Tabs value={tab} onValueChange={setTab}>
            <TabsList className="max-w-full overflow-x-auto">
              {canChat && (
                <TabsTrigger value="chat">
                  <CountLabel label={i18n("Phiên chat")} count={links?.length} />
                </TabsTrigger>
              )}
              {canCalls && (
                <TabsTrigger value="calls">
                  <CountLabel label={i18n("Cuộc gọi")} count={calls?.total} />
                </TabsTrigger>
              )}
              <TabsTrigger value="activity">{i18n("Hoạt động")}</TabsTrigger>
              <TabsTrigger value="context">{i18n("Bối cảnh")}</TabsTrigger>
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
            <TabsContent value="activity" className="pt-1">
              <TicketActivityFeed ticketId={ticketId} />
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
              <TicketSlaPanel ticket={ticket} />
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
