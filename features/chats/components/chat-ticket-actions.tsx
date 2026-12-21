"use client";



import { asText } from "@/lib/i18n/translate";
import { useLocale } from "@/contexts/locale-context";
import { Plus, Sparkles, TicketCheck } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { AiThinking } from "@/components/ai-thinking";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useConversationAssist } from "@/hooks/chatwoot/use-conversation-assist";
import { track } from "@/lib/track";
import type { TicketDraft } from "@/services/chatwoot/assist";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { PERMISSIONS } from "@/constants/permission";
import { useAuth } from "@/contexts/auth-context";
import { useConversationCustomer } from "@/hooks/customer/use-customer-crm";
import { useGetTicketFlows } from "@/hooks/ticket/ticket-flows/use-ticket-flow";
import {
  useConversationTickets,
  useCreateTicketFromConversation,
} from "@/hooks/ticket/ticket-list/use-ticket-workflow";
import type { ChatConversation } from "../utils/types";

const PRIORITIES = [
  { value: "low", label: "Thấp" },
  { value: "medium", label: "Trung bình" },
  { value: "high", label: "Cao" },
  { value: "urgent", label: "Khẩn cấp" },
  { value: "critical", label: "Nghiêm trọng" },
];

const NO_FLOW = "__none__";

function CreateTicketDialog({
  conversation,
  conversationId,
  onClose,
}: {
  conversation: ChatConversation;
  conversationId: number;
  onClose: () => void;
}) {
  const { tx: i18n } = useLocale();
  const router = useRouter();
  const { user } = useAuth();
  const [title, setTitle] = useState(`Hỗ trợ ${conversation.name}`);
  const [description, setDescription] = useState(
    conversation.lastMessage?.content ?? "",
  );
  const [priority, setPriority] = useState("medium");
  const [flowId, setFlowId] = useState(NO_FLOW);
  const createTicket = useCreateTicketFromConversation(conversationId);
  const fillDraft = useConversationAssist<TicketDraft>(
    user?.tenant_id,
    conversationId,
    "ticket_draft",
    (draft) => {
      setTitle(draft.title);
      setDescription(draft.description);
      setPriority(draft.priority);
    },
  );
  const { data: customerResponse } = useConversationCustomer(
    conversationId,
    undefined,
    true,
  );
  const customerContext = customerResponse?.data;
  const contact = customerContext?.contact;
  const contactSummary = [contact?.phone, contact?.email]
    .filter(Boolean)
    .join(" · ");
  const { data: flowsResponse } = useGetTicketFlows({
    page: 1,
    page_size: 100,
  });
  const flows = flowsResponse?.data.data.flows ?? [];
  const hasFlow = flowId !== NO_FLOW;

  const submit = () =>
    createTicket.mutate(
      {
        title: title.trim(),
        description: description.trim() || undefined,
        priority,
        conversation_id: conversationId,
        ...(hasFlow ? { flow_id: flowId } : { assigned_to: user?.id }),
      },
      {
        onSuccess: (response) => {
          if (response.status_code >= 400) return;
          const { id, code } = response.data;
          track("ticket_from_chat");
          toast.success(i18n("Đã tạo ticket {code}", { code: asText(code) }), {
            action: {
              label: i18n("Mở ticket"),
              onClick: () => router.push(`/tickets/${id}`),
            },
          });
          onClose();
        },
      },
    );

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{i18n("Tạo ticket từ hội thoại")}</DialogTitle>
          <DialogDescription>
            {i18n("Ticket được gắn với hội thoại này và tự khớp khách hàng theo số điện thoại hoặc email.")}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {fillDraft.isPending ? (
            <AiThinking
              steps={[
                "Đang đọc hội thoại...",
                "Đang xác định vấn đề của khách...",
                "Đang soạn nội dung ticket...",
              ]}
            />
          ) : (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => fillDraft.mutate()}
            >
              <Sparkles className="size-4" />
              {i18n("Điền bằng AI")}
            </Button>
          )}
          <div className="space-y-2">
            <Label htmlFor="chat-ticket-title">{i18n("Tiêu đề")}</Label>
            <Input
              id="chat-ticket-title"
              value={title}
              maxLength={255}
              disabled={fillDraft.isPending}
              className={fillDraft.isPending ? "ai-shimmer-block" : undefined}
              onChange={(event) => setTitle(event.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="chat-ticket-description">{i18n("Mô tả")}</Label>
            <Textarea
              id="chat-ticket-description"
              value={description}
              rows={4}
              disabled={fillDraft.isPending}
              className={fillDraft.isPending ? "ai-shimmer-block" : undefined}
              onChange={(event) => setDescription(event.target.value)}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>{i18n("Mức ưu tiên")}</Label>
              <Select value={priority} onValueChange={setPriority}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PRIORITIES.map((item) => (
                    <SelectItem key={item.value} value={item.value}>
                      {i18n(item.label)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>{i18n("Luồng xử lý")}</Label>
              <Select value={flowId} onValueChange={setFlowId}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NO_FLOW}>{i18n("Không dùng luồng")}</SelectItem>
                  {flows.map((flow) => (
                    <SelectItem key={flow.id} value={flow.id}>
                      {flow.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="rounded-md border px-3 py-2 text-sm">
            <p className="text-muted-foreground text-xs">{i18n("Khách hàng")}</p>
            {customerContext?.customer ? (
              <p className="font-medium">{customerContext.customer.name}</p>
            ) : contactSummary ? (
              <p>
                <span className="font-medium">
                  {contact?.name || conversation.name}
                </span>
                <span className="text-muted-foreground">
                  {" "}
                  ({contactSummary}{i18n("), sẽ tạo khách hàng mới")}
                </span>
              </p>
            ) : (
              <p className="text-muted-foreground">
                {i18n("Liên hệ chưa có số điện thoại hoặc email nên chưa gắn được khách hàng.")}
              </p>
            )}
          </div>
          <p className="text-muted-foreground text-xs">
            {hasFlow
              ? i18n("Ticket sẽ được giao theo bước đầu của luồng.")
              : i18n("Ticket sẽ được giao cho bạn.")}
          </p>
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            {i18n("Hủy")}
          </Button>
          <Button
            type="button"
            disabled={!title.trim() || createTicket.isPending}
            onClick={submit}
          >
            {createTicket.isPending ? i18n("Đang tạo...") : i18n("Tạo ticket")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** Trạng thái + thao tác ticket của một hội thoại, dùng chung cho cụm nút (khung rộng) và menu "⋯" (khung hẹp). */
export function useChatTicketActions(conversation: ChatConversation | null) {
  const { hasPermission } = useAuth();
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const canView = hasPermission(PERMISSIONS.VIEW_TICKETS);
  const canCreate = hasPermission(PERMISSIONS.CREATE_TICKET);
  // Kết quả tìm kiếm có thể mang id tạm, không gắn ticket được.
  const conversationId =
    conversation && /^\d+$/.test(conversation.id)
      ? Number(conversation.id)
      : null;
  const { data: tickets } = useConversationTickets(
    conversationId,
    canView && conversationId !== null,
  );

  return {
    conversationId,
    canView,
    canCreate,
    tickets: canView ? (tickets ?? []) : [],
    openCreate: () => setIsCreateOpen(true),
    createDialog:
      isCreateOpen && conversation && conversationId !== null ? (
        <CreateTicketDialog
          conversation={conversation}
          conversationId={conversationId}
          onClose={() => setIsCreateOpen(false)}
        />
      ) : null,
  };
}

export type ChatTicketActionsState = ReturnType<typeof useChatTicketActions>;

/** Cụm nút ticket trên header (khung rộng): danh sách ticket + nút tạo ticket. */
export function ChatTicketActions({
  actions,
}: {
  actions: ChatTicketActionsState;
}) {
  const { tx: i18n } = useLocale();
  const { conversationId, canCreate, tickets, openCreate } = actions;
  if (conversationId === null) return null;

  return (
    <>
      {tickets.length > 0 && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="sm" className="h-8">
              <TicketCheck className="size-4" />
              <Badge variant="secondary" className="h-5 px-1.5">
                {tickets.length}
              </Badge>
              <span className="sr-only">{i18n("Ticket của hội thoại")}</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-72">
            {tickets.map((ticket) => (
              <DropdownMenuItem key={ticket.id} asChild>
                <Link
                  href={`/tickets/${ticket.ticket_id}`}
                  className="flex cursor-pointer flex-col items-start gap-0.5"
                >
                  <span className="text-xs font-medium">
                    {ticket.ticket_code}
                  </span>
                  <span className="text-muted-foreground w-full truncate text-xs">
                    {ticket.ticket_title}
                  </span>
                </Link>
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      )}

      {canCreate && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-8"
          title={i18n("Tạo ticket")}
          onClick={openCreate}
        >
          <Plus className="size-4" />
          <span className="sr-only @2xl/chat-header:not-sr-only">
            {i18n("Tạo ticket")}
          </span>
        </Button>
      )}
    </>
  );
}

/** Cùng các thao tác ticket nhưng là mục trong menu "⋯" của header (khung hẹp / điện thoại). */
export function TicketMenuItems({
  actions,
}: {
  actions: ChatTicketActionsState;
}) {
  const { tx: i18n } = useLocale();
  const { conversationId, canCreate, tickets, openCreate } = actions;
  if (conversationId === null) return null;
  if (tickets.length === 0 && !canCreate) return null;

  return (
    <>
      {tickets.length > 0 && (
        <>
          <DropdownMenuLabel className="text-muted-foreground text-xs">
            {i18n("Ticket của hội thoại (")}{tickets.length})
          </DropdownMenuLabel>
          {tickets.map((ticket) => (
            <DropdownMenuItem key={ticket.id} asChild>
              <Link
                href={`/tickets/${ticket.ticket_id}`}
                className="flex cursor-pointer flex-col items-start gap-0.5"
              >
                <span className="text-xs font-medium">{ticket.ticket_code}</span>
                <span className="text-muted-foreground w-full truncate text-xs">
                  {ticket.ticket_title}
                </span>
              </Link>
            </DropdownMenuItem>
          ))}
        </>
      )}
      {canCreate && (
        <DropdownMenuItem className="cursor-pointer" onSelect={openCreate}>
          <Plus className="size-4" />
          {i18n("Tạo ticket")}
        </DropdownMenuItem>
      )}
      <DropdownMenuSeparator />
    </>
  );
}
