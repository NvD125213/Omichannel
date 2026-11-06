"use client";

import {
  Mail,
  MessageSquare,
  Phone,
  Sparkles,
  StickyNote,
  Ticket,
  UserRoundPlus,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { AiThinking } from "@/components/ai-thinking";
import { Button } from "@/components/ui/button";
import { useTypewriter } from "@/hooks/use-typewriter";
import { useConversationAssist } from "@/hooks/chatwoot/use-conversation-assist";
import { Skeleton } from "@/components/ui/skeleton";
import { PERMISSIONS } from "@/constants/permission";
import { useAuth } from "@/contexts/auth-context";
import {
  needsCustomerChoice,
  useConversationCustomer,
  useCreateCustomerFromConversation,
  useCustomerProfile,
} from "@/hooks/customer/use-customer-crm";
import type {
  CustomerBrief,
  TimelineItem,
} from "@/services/customer/crm-service";
import { CustomerCandidatesDialog } from "./customer-candidates-dialog";

function ContactLine({ phone, email }: { phone?: string | null; email?: string | null }) {
  return (
    <div className="text-muted-foreground space-y-1 text-sm">
      {phone && (
        <p className="flex items-center gap-2">
          <Phone className="size-3.5 shrink-0" />
          <span className="truncate">{phone}</span>
        </p>
      )}
      {email && (
        <p className="flex items-center gap-2">
          <Mail className="size-3.5 shrink-0" />
          <span className="truncate">{email}</span>
        </p>
      )}
    </div>
  );
}

function ConversationSummary({
  conversationId,
  tenantId,
}: {
  conversationId: number;
  tenantId?: string;
}) {
  const [summary, setSummary] = useState("");
  const { type } = useTypewriter(setSummary);
  const assist = useConversationAssist<{ text: string }>(
    tenantId,
    conversationId,
    "summary",
    (data) => type(data.text),
  );

  return (
    <div className="space-y-2">
      {assist.isPending ? (
        <div className="space-y-2 rounded-md border p-2">
          <AiThinking
            steps={[
              "Đang đọc hội thoại...",
              "Đang rút ra ý chính...",
              "Đang viết tóm tắt...",
            ]}
          />
          <div className="ai-shimmer-block h-3 w-full rounded" />
          <div className="ai-shimmer-block h-3 w-11/12 rounded" />
          <div className="ai-shimmer-block h-3 w-2/3 rounded" />
        </div>
      ) : (
        summary && (
          <p className="bg-muted rounded-md p-2 text-sm whitespace-pre-line">
            {summary}
          </p>
        )
      )}
      <Button
        type="button"
        size="sm"
        variant="outline"
        className="w-full"
        disabled={assist.isPending}
        onClick={() => assist.mutate()}
      >
        <Sparkles className="size-4" />
        {summary ? "Tóm tắt lại" : "Tóm tắt hội thoại"}
      </Button>
    </div>
  );
}

const ACTIVITY_LIMIT = 5;

function activityLine(item: TimelineItem) {
  switch (item.kind) {
    case "ticket":
      return { icon: Ticket, text: `Ticket: ${item.data.title}`, href: `/tickets/${item.data.id}` };
    case "call":
      return { icon: Phone, text: `Cuộc gọi ${item.data.phone_number}` };
    case "conversation":
      return { icon: MessageSquare, text: `Hội thoại ${(item.data.channel ?? "").replace("Channel::", "")}`.trim() };
    default:
      return { icon: StickyNote, text: item.data.content };
  }
}

function RecentActivity({ customerId }: { customerId: string }) {
  const { data } = useCustomerProfile(customerId, {
    page: 1,
    page_size: ACTIVITY_LIMIT,
  });
  const items = data?.data?.timeline?.items ?? [];
  if (items.length === 0) return null;

  return (
    <div className="space-y-1.5">
      <p className="text-muted-foreground text-xs">Hoạt động gần đây</p>
      {items.map((item) => {
        const { icon: Icon, text, href } = activityLine(item);
        const label = (
          <>
            <Icon className="text-muted-foreground size-3.5 shrink-0" />
            <span className="truncate">{text}</span>
          </>
        );
        const className = "flex items-center gap-2 text-sm";
        return href ? (
          <Link key={item.id} href={href} className={`${className} hover:underline`}>
            {label}
          </Link>
        ) : (
          <p key={item.id} className={className} title={text}>
            {label}
          </p>
        );
      })}
    </div>
  );
}

function PanelContent({
  conversationId,
  tenantId,
}: {
  conversationId: number;
  tenantId?: string;
}) {
  const { hasPermission } = useAuth();
  const [candidates, setCandidates] = useState<CustomerBrief[]>([]);
  const { data, isLoading } = useConversationCustomer(
    conversationId,
    tenantId,
    true,
  );
  const link = useCreateCustomerFromConversation(conversationId);
  const canCreate = hasPermission(PERMISSIONS.CREATE_CUSTOMER);

  const submit = (customerId?: string) =>
    link.mutate(
      { customer_id: customerId, tenant_id: tenantId },
      {
        onSuccess: (res) => {
          setCandidates(needsCustomerChoice(res) ? (res.data.candidates ?? []) : []);
        },
      },
    );

  if (isLoading) return <Skeleton className="h-32 w-full" />;
  if (!data || data.status_code >= 400) {
    return (
      <p className="text-muted-foreground text-sm">
        {data?.message ?? "Không lấy được thông tin khách hàng."}
      </p>
    );
  }

  const context = data.data;
  const { customer, contact, match_status: status } = context;

  return (
    <div className="space-y-4">
      {customer ? (
        <div className="space-y-2">
          <Link
            href={`/customers/${customer.id}`}
            className="font-medium hover:underline"
          >
            {customer.name}
          </Link>
          <ContactLine phone={customer.phone} email={customer.email} />
        </div>
      ) : (
        <div className="space-y-2">
          <p className="font-medium">{contact.name || "Khách chưa rõ tên"}</p>
          <ContactLine phone={contact.phone} email={contact.email} />
          <p className="text-muted-foreground text-sm">
            {status === "ambiguous"
              ? "Có nhiều khách hàng trùng thông tin."
              : "Chưa có trong danh sách khách hàng."}
          </p>
          {canCreate && contact.id !== null && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="w-full"
              disabled={link.isPending}
              onClick={() =>
                status === "ambiguous"
                  ? setCandidates(context.candidates)
                  : submit()
              }
            >
              <UserRoundPlus className="size-4" />
              {status === "ambiguous" ? "Chọn khách hàng" : "Tạo khách hàng"}
            </Button>
          )}
        </div>
      )}

      {context.open_tickets.length > 0 && (
        <div className="space-y-1">
          <p className="text-muted-foreground text-xs">Ticket đang mở</p>
          {context.open_tickets.map((ticket) => (
            <Link
              key={ticket.id}
              href={`/tickets/${ticket.id}`}
              className="block truncate text-sm hover:underline"
            >
              {ticket.code} · {ticket.title}
            </Link>
          ))}
        </div>
      )}

      {customer && <RecentActivity customerId={customer.id} />}

      <ConversationSummary conversationId={conversationId} tenantId={tenantId} />

      <CustomerCandidatesDialog
        candidates={candidates}
        isPending={link.isPending}
        onClose={() => setCandidates([])}
        onSelect={submit}
      />
    </div>
  );
}

/** Cột thông tin khách hàng OmniHub của hội thoại đang mở. */
export function ChatCustomerPanel({
  conversationId,
  tenantId,
}: {
  conversationId: string | null;
  tenantId?: string;
}) {
  const { hasPermission } = useAuth();
  // Kết quả tìm kiếm có thể mang id tạm, không tra được khách.
  const isNumericId = !!conversationId && /^\d+$/.test(conversationId);
  if (!isNumericId || !hasPermission(PERMISSIONS.VIEW_CUSTOMERS)) return null;

  return (
    <aside className="hidden w-72 shrink-0 flex-col gap-3 overflow-y-auto border-l p-4 xl:flex">
      <h3 className="text-sm font-semibold">Khách hàng</h3>
      <PanelContent
        key={conversationId}
        conversationId={Number(conversationId)}
        tenantId={tenantId}
      />
    </aside>
  );
}
