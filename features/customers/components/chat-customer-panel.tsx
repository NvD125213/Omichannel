"use client";



import { tr } from "@/lib/i18n/translate";
import { useLocale } from "@/contexts/locale-context";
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
import { useState, type ReactNode } from "react";
import { AiThinking } from "@/components/ai-thinking";
import { Button } from "@/components/ui/button";
import { useTypewriter } from "@/hooks/use-typewriter";
import { useConversationAssist } from "@/hooks/chatwoot/use-conversation-assist";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { formatObjectFieldValue } from "@/features/customers/components/object-field-input";
import { convertDateTime } from "@/utils/convert-time";
import { PERMISSIONS } from "@/constants/permission";
import { useAuth } from "@/contexts/auth-context";
import {
  needsCustomerChoice,
  useAddCustomerNote,
  useConversationCustomer,
  useCreateCustomerFromConversation,
  useCustomerProfile,
} from "@/hooks/customer/use-customer-crm";
import type {
  ConversationCustomerContext,
  CustomerBrief,
  TimelineItem,
} from "@/services/customer/crm-service";
import { ConversationMemoryCard } from "./conversation-memory-card";
import { CustomerCandidatesDialog } from "./customer-candidates-dialog";
import { ZccCallButton } from "@/features/zalo-zbs/components/zcc-call-button";

function ContactLine({
  phone,
  email,
  customerId,
  name,
}: {
  phone?: string | null;
  email?: string | null;
  customerId?: string | null;
  name?: string | null;
}) {
  return (
    <div className="text-muted-foreground space-y-1 text-sm">
      {phone && (
        <div className="flex items-center gap-2">
          <Phone className="size-3.5 shrink-0" />
          <span className="min-w-0 flex-1 truncate">{phone}</span>
          {/* Khách đã đồng ý nhận cuộc gọi từ OA: gọi qua Zalo ngay trong khung chat */}
          <ZccCallButton phone={phone} customerId={customerId} displayName={name} className="h-7" />
        </div>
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
  const { tx: i18n } = useLocale();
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
        {summary ? i18n("Tóm tắt lại") : i18n("Tóm tắt hội thoại")}
      </Button>
    </div>
  );
}

const ACTIVITY_LIMIT = 6;

const CONVERSATION_STATUS: Record<string, string> = {
  open: "Đang mở",
  pending: "Chờ xử lý",
  resolved: "Đã giải quyết",
  snoozed: "Tạm hoãn",
};
const TICKET_STATUS: Record<string, string> = {
  pending: "Đang chờ",
  open: "Đang mở",
  in_progress: "Đang xử lý",
  on_hold: "Tạm dừng",
  resolved: "Đã giải quyết",
  closed: "Đã đóng",
  cancelled: "Đã hủy",
};
const CHANNEL_LABELS: Record<string, string> = {
  "Channel::Api": "Zalo OA",
  "Channel::WebWidget": "Live chat",
  "Channel::Email": "Email",
  "Channel::FacebookPage": "Facebook",
};
const ATTRIBUTE_LABELS = {
  company_name: "Công ty",
  city: "Thành phố",
  country: "Quốc gia",
  description: "Mô tả",
} as const;

function channelLabel(channel: string | null) {
  if (!channel) return null;
  return tr(CHANNEL_LABELS[channel]) ?? channel.replace("Channel::", "");
}

function shortDate(value: string | null) {
  return value ? convertDateTime(value, "short").date : "";
}

function activityLine(item: TimelineItem) {
  switch (item.kind) {
    case "ticket":
      return {
        icon: Ticket,
        text: item.data.title,
        detail: TICKET_STATUS[item.data.status.toLowerCase()] ?? item.data.status,
        href: `/tickets/${item.data.id}`,
      };
    case "call":
      return {
        icon: Phone,
        text: item.data.direction === "inbound" ? "Cuộc gọi đến" : "Cuộc gọi đi",
        detail: item.data.phone_number,
      };
    case "conversation":
      return {
        icon: MessageSquare,
        text: `${channelLabel(item.data.channel) ?? "Hội thoại"} #${item.data.conversation_id}`,
        detail: CONVERSATION_STATUS[item.data.status ?? ""] ?? item.data.status,
        href: `/chats?conversation_id=${item.data.conversation_id}`,
      };
    case "care":
      return { icon: StickyNote, text: item.data.text, detail: item.data.by_name };
    default:
      return { icon: StickyNote, text: item.data.content, detail: item.data.username };
  }
}

function InfoRow({ label, value }: { label: string; value: ReactNode }) {
  const { tx: i18n } = useLocale();
  return (
    <div className="flex justify-between gap-3 text-sm">
      <dt className="text-muted-foreground shrink-0">{i18n(label)}</dt>
      <dd className="min-w-0 truncate text-right" title={String(value)}>
        {value}
      </dd>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  const { tx: i18n } = useLocale();
  return (
    <div className="bg-muted/50 rounded-md px-2 py-1.5 text-center">
      <p className="text-sm font-semibold tabular-nums">{value}</p>
      <p className="text-muted-foreground text-[11px]">{i18n(label)}</p>
    </div>
  );
}

function CustomerDetails({
  customerId,
  conversationId,
}: {
  customerId: string;
  conversationId: number;
}) {
  const { tx: i18n } = useLocale();
  const [note, setNote] = useState("");
  const addNote = useAddCustomerNote(customerId);
  const { data } = useCustomerProfile(customerId, {
    page: 1,
    page_size: ACTIVITY_LIMIT + 1,
  });
  const profile = data?.data;
  if (!profile) return <Skeleton className="h-40 w-full" />;

  const { customer, summary, fields } = profile;
  const activity = profile.timeline.items
    .filter(
      (item) =>
        item.kind !== "conversation" ||
        item.data.conversation_id !== conversationId,
    )
    .slice(0, ACTIVITY_LIMIT);
  const customFields = fields.filter(
    (field) => field.active && !field.system && customer.custom_fields?.[field.key],
  );

  return (
    <>
      <div className="grid grid-cols-3 gap-1.5">
        <Stat label="Ticket" value={summary.tickets ?? 0} />
        <Stat label={i18n("Đang mở")} value={summary.open_tickets ?? 0} />
        <Stat label={i18n("Cuộc gọi")} value={summary.calls ?? 0} />
      </div>

      {customer.tags.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {customer.tags.map((tag) => (
            <Badge key={tag.id} variant="secondary" className="text-[11px]">
              {tag.name}
            </Badge>
          ))}
        </div>
      )}

      <dl className="space-y-1">
        {customFields.map((field) => (
          <InfoRow
            key={field.key}
            label={i18n(field.label)}
            value={formatObjectFieldValue(field, customer.custom_fields[field.key])}
          />
        ))}
        <InfoRow label={i18n("Khách từ")} value={shortDate(customer.created_at)} />
      </dl>

      {activity.length > 0 && (
        <div className="space-y-1.5">
          <p className="text-muted-foreground text-xs">{i18n("Hoạt động gần đây")}</p>
          {activity.map((item) => {
            const { icon: Icon, text, detail, href } = activityLine(item);
            const body = (
              <>
                <Icon className="text-muted-foreground mt-0.5 size-3.5 shrink-0" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate">{text}</span>
                  <span className="text-muted-foreground block truncate text-xs">
                    {[detail, shortDate(item.occurred_at)]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                </span>
              </>
            );
            const className = "flex items-start gap-2 text-sm";
            return href ? (
              <Link key={item.id} href={href} className={`${className} hover:underline`}>
                {body}
              </Link>
            ) : (
              <div key={item.id} className={className}>
                {body}
              </div>
            );
          })}
        </div>
      )}

      <form
        className="flex gap-1.5"
        onSubmit={(event) => {
          event.preventDefault();
          if (!note.trim()) return;
          addNote.mutate(note.trim(), { onSuccess: () => setNote("") });
        }}
      >
        <Input
          value={note}
          className="h-8 text-sm"
          placeholder={i18n("Thêm ghi chú về khách")}
          aria-label={i18n("Ghi chú về khách")}
          onChange={(event) => setNote(event.target.value)}
        />
        <Button
          type="submit"
          size="sm"
          variant="outline"
          className="h-8"
          disabled={!note.trim() || addNote.isPending}
        >
          {i18n("Lưu")}
        </Button>
      </form>

      <Link
        href={`/customers/${customerId}`}
        className="text-primary block text-sm hover:underline"
      >
        {i18n("Xem hồ sơ đầy đủ")}
      </Link>
    </>
  );
}

function ContactDetails({
  contact,
}: {
  contact: ConversationCustomerContext["contact"];
}) {
  const { tx: i18n } = useLocale();
  const attributes = Object.entries(contact.attributes ?? {}) as [
    keyof typeof ATTRIBUTE_LABELS,
    string,
  ][];
  const channel = channelLabel(contact.channel);
  return (
    <>
      <dl className="space-y-1">
        {channel && <InfoRow label={i18n("Kênh")} value={channel} />}
        {attributes.map(([key, value]) => (
          <InfoRow key={key} label={i18n(ATTRIBUTE_LABELS[key])} value={value} />
        ))}
      </dl>
      {contact.labels?.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {contact.labels.map((label) => (
            <Badge key={label} variant="secondary" className="text-[11px]">
              {i18n(label)}
            </Badge>
          ))}
        </div>
      )}
    </>
  );
}

function PanelContent({
  conversationId,
  tenantId,
}: {
  conversationId: number;
  tenantId?: string;
}) {
  const { tx: i18n } = useLocale();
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
        {data?.message ?? i18n("Không lấy được thông tin khách hàng.")}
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
          <ContactLine phone={customer.phone} email={customer.email} customerId={customer.id} name={customer.name} />
        </div>
      ) : (
        <div className="space-y-2">
          <p className="font-medium">{contact.name || i18n("Khách chưa rõ tên")}</p>
          <ContactLine phone={contact.phone} email={contact.email} name={contact.name} />
          <p className="text-muted-foreground text-sm">
            {status === "ambiguous"
              ? i18n("Có nhiều khách hàng trùng thông tin.")
              : i18n("Chưa có trong danh sách khách hàng.")}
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
              {status === "ambiguous" ? i18n("Chọn khách hàng") : i18n("Tạo khách hàng")}
            </Button>
          )}
        </div>
      )}

      {context.open_tickets.length > 0 && (
        <div className="space-y-1">
          <p className="text-muted-foreground text-xs">{i18n("Ticket đang mở")}</p>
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

      <ConversationSummary conversationId={conversationId} tenantId={tenantId} />

      <ConversationMemoryCard conversationId={conversationId} tenantId={tenantId} />

      <ContactDetails contact={contact} />

      {customer && (
        <CustomerDetails customerId={customer.id} conversationId={conversationId} />
      )}

      <CustomerCandidatesDialog
        candidates={candidates}
        isPending={link.isPending}
        onClose={() => setCandidates([])}
        onSelect={submit}
      />
    </div>
  );
}

/**
 * Có hiện thông tin khách của hội thoại này không: cần id số (kết quả tìm kiếm có thể mang id tạm,
 * không tra được khách) và quyền xem khách hàng.
 */
export function useCanShowCustomerPanel(conversationId: string | null) {
  const { hasPermission } = useAuth();
  const isNumericId = !!conversationId && /^\d+$/.test(conversationId);
  return isNumericId && hasPermission(PERMISSIONS.VIEW_CUSTOMERS);
}

interface ChatCustomerPanelProps {
  conversationId: string | null;
  tenantId?: string;
  /** `docked`: cột ghim bên phải (màn hình rộng). `sheet`: ngăn kéo từ mép phải (màn hình hẹp / điện thoại). */
  variant: "docked" | "sheet";
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** Cột thông tin khách hàng OmniHub của hội thoại đang mở. */
export function ChatCustomerPanel({
  conversationId,
  tenantId,
  variant,
  open,
  onOpenChange,
}: ChatCustomerPanelProps) {
  const { tx: i18n } = useLocale();
  const canShow = useCanShowCustomerPanel(conversationId);
  if (!canShow || !conversationId) return null;

  if (variant === "docked") {
    if (!open) return null;
    return (
      <aside
        aria-label={i18n("Thông tin khách hàng")}
        className="flex w-72 shrink-0 flex-col gap-3 overflow-y-auto border-l p-4"
      >
        <h3 className="text-sm font-semibold">{i18n("Khách hàng")}</h3>
        <PanelContent
          key={conversationId}
          conversationId={Number(conversationId)}
          tenantId={tenantId}
        />
      </aside>
    );
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="w-[min(22rem,92vw)] gap-0 p-0 sm:max-w-none"
      >
        <SheetHeader className="border-b px-4 py-3.5 pr-12">
          <SheetTitle className="text-sm">{i18n("Khách hàng")}</SheetTitle>
          <SheetDescription className="sr-only">
            {i18n("Thông tin khách hàng, ticket đang mở và hoạt động gần đây của hội thoại này.")}
          </SheetDescription>
        </SheetHeader>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4">
          {/* Chỉ dựng (và gọi API) khi ngăn kéo đang mở */}
          {open && (
            <PanelContent
              key={conversationId}
              conversationId={Number(conversationId)}
              tenantId={tenantId}
            />
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
