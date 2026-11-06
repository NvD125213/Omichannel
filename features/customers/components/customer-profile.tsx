"use client";

import {
  ChevronLeft,
  ChevronRight,
  Home,
  Mail,
  MessageSquare,
  Pencil,
  Phone,
  PhoneIncoming,
  PhoneOutgoing,
  StickyNote,
  Ticket,
  TriangleAlert,
} from "lucide-react";
import { IconUsers } from "@tabler/icons-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { AppBreadcrumb } from "@/components/breadcrumb";
import { useCGVCallSDK } from "@/components/cgv-call-sdk-provider";
import { EmptyData } from "@/components/empty-data";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { PERMISSIONS } from "@/constants/permission";
import { useAuth } from "@/contexts/auth-context";
import { useGetCustomerById } from "@/hooks/customer/use-customer";
import {
  useAddCustomerNote,
  useCustomerProfile,
} from "@/hooks/customer/use-customer-crm";
import type {
  CustomerProfile,
  TimelineItem,
  TimelineKind,
} from "@/services/customer/crm-service";
import { convertDateTime } from "@/utils/convert-time";
import {
  CustomerTicketList,
  TicketPriorityBadge,
  TicketStatusBadge,
} from "@/features/tickets/ticket-list/components/customer-ticket-list";
import { CustomerFormDialog } from "./customer-data-form";
import { formatObjectFieldValue } from "./object-field-input";
import type { Customer } from "../utils/schema";

const PAGE_SIZE = 20;
const ALL_KINDS = "all";

const KIND_OPTIONS: { value: string; label: string }[] = [
  { value: ALL_KINDS, label: "Tất cả hoạt động" },
  { value: "conversation", label: "Hội thoại" },
  { value: "call", label: "Cuộc gọi" },
  { value: "ticket", label: "Ticket" },
  { value: "note", label: "Ghi chú" },
];

const CALL_STATUS_LABELS: Record<string, string> = {
  created: "Đã tạo",
  ringing: "Đang đổ chuông",
  answered: "Đã nghe",
  ended: "Kết thúc",
  missed: "Nhỡ máy",
  busy: "Máy bận",
  no_answer: "Không trả lời",
  failed: "Thất bại",
};

function formatSeconds(seconds: number | null) {
  const total = Math.max(0, seconds ?? 0);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}

function TimelineBody({ item }: { item: TimelineItem }) {
  if (item.kind === "ticket") {
    return (
      <>
        <Link
          href={`/tickets/${item.data.id}`}
          className="font-medium hover:underline"
        >
          {item.data.code} · {item.data.title}
        </Link>
        <div className="mt-1 flex flex-wrap items-center gap-1.5">
          <TicketStatusBadge status={item.data.status} />
          <TicketPriorityBadge priority={item.data.priority} />
        </div>
      </>
    );
  }
  if (item.kind === "call") {
    const inbound = item.data.direction === "inbound";
    return (
      <>
        <p className="font-medium">
          {inbound ? "Cuộc gọi đến" : "Cuộc gọi đi"} · {item.data.phone_number}
        </p>
        <p className="text-muted-foreground text-sm">
          {CALL_STATUS_LABELS[item.data.status ?? ""] ?? item.data.status}
          {" · "}
          {formatSeconds(item.data.billsec || item.data.duration)}
          {item.data.username ? ` · ${item.data.username}` : ""}
        </p>
        {item.data.recording_url && (
          <audio
            controls
            preload="none"
            src={item.data.recording_url}
            className="mt-2 h-8 w-full max-w-sm"
          >
            Trình duyệt không hỗ trợ phát audio.
          </audio>
        )}
      </>
    );
  }
  if (item.kind === "conversation") {
    return (
      <>
        <Link
          href={`/chats?conversation_id=${item.data.conversation_id}`}
          className="font-medium hover:underline"
        >
          Hội thoại #{item.data.conversation_id}
        </Link>
        <p className="text-muted-foreground text-sm">
          {[item.data.contact_name, item.data.ticket_code]
            .filter(Boolean)
            .join(" · ") || "Chưa gắn ticket"}
        </p>
      </>
    );
  }
  return (
    <>
      <p className="whitespace-pre-wrap break-words">{item.data.content}</p>
      {item.data.username && (
        <p className="text-muted-foreground text-sm">{item.data.username}</p>
      )}
    </>
  );
}

function timelineIcon(item: TimelineItem) {
  if (item.kind === "ticket") return Ticket;
  if (item.kind === "conversation") return MessageSquare;
  if (item.kind === "note") return StickyNote;
  return item.data.direction === "inbound" ? PhoneIncoming : PhoneOutgoing;
}

function Timeline({
  timeline,
  page,
  onPageChange,
}: {
  timeline: CustomerProfile["timeline"];
  page: number;
  onPageChange: (page: number) => void;
}) {
  const { items, pagination, conversations_partial: partial } = timeline;

  return (
    <div className="space-y-4">
      {partial && (
        <p className="text-muted-foreground flex items-center gap-2 text-sm">
          <TriangleAlert className="size-4" />
          Chưa tải đủ hội thoại từ kênh chat, danh sách có thể thiếu.
        </p>
      )}
      {items.length === 0 ? (
        <p className="text-muted-foreground py-8 text-center text-sm">
          Chưa có hoạt động nào.
        </p>
      ) : (
        <ol className="space-y-4">
          {items.map((item) => {
            const Icon = timelineIcon(item);
            const time = item.occurred_at
              ? convertDateTime(item.occurred_at)
              : null;
            return (
              <li key={`${item.kind}-${item.id}`} className="flex gap-3">
                <span className="bg-muted flex size-8 shrink-0 items-center justify-center rounded-full">
                  <Icon className="size-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <TimelineBody item={item} />
                  {time && (
                    <p className="text-muted-foreground mt-0.5 text-xs">
                      {time.date} {time.time}
                    </p>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      )}
      {pagination.total_pages > 1 && (
        <div className="flex items-center justify-end gap-2">
          <span className="text-muted-foreground text-sm">
            Trang {page}/{pagination.total_pages}
          </span>
          <Button
            variant="outline"
            size="icon"
            className="size-8"
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
          >
            <ChevronLeft className="size-4" />
            <span className="sr-only">Trang trước</span>
          </Button>
          <Button
            variant="outline"
            size="icon"
            className="size-8"
            disabled={page >= pagination.total_pages}
            onClick={() => onPageChange(page + 1)}
          >
            <ChevronRight className="size-4" />
            <span className="sr-only">Trang sau</span>
          </Button>
        </div>
      )}
    </div>
  );
}

function NoteForm({ customerId }: { customerId: string }) {
  const [content, setContent] = useState("");
  const addNote = useAddCustomerNote(customerId);

  const submit = () =>
    addNote.mutate(content.trim(), {
      onSuccess: (res) => {
        if (res.status_code < 400) setContent("");
      },
    });

  return (
    <div className="space-y-2">
      <Textarea
        value={content}
        rows={3}
        maxLength={5000}
        placeholder="Thêm ghi chú nội bộ..."
        onChange={(event) => setContent(event.target.value)}
      />
      <div className="flex justify-end">
        <Button
          type="button"
          size="sm"
          disabled={!content.trim() || addNote.isPending}
          onClick={submit}
        >
          {addNote.isPending ? "Đang lưu..." : "Thêm ghi chú"}
        </Button>
      </div>
    </div>
  );
}

function CustomFieldsCard({ profile }: { profile: CustomerProfile }) {
  const { customer, fields, sections } = profile;
  const groups = useMemo(
    () =>
      sections
        .map((section) => ({
          section,
          fields: fields.filter((field) => field.section_id === section.id),
        }))
        .filter((group) => group.fields.length > 0),
    [fields, sections],
  );

  if (groups.length === 0) return null;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Thông tin bổ sung</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {groups.map(({ section, fields: sectionFields }) => (
          <div key={section.id} className="space-y-2">
            {groups.length > 1 && (
              <p className="text-sm font-medium">{section.title}</p>
            )}
            <dl className="space-y-2">
              {sectionFields.map((field) => (
                <div key={field.key}>
                  <dt className="text-muted-foreground text-xs">
                    {field.label}
                  </dt>
                  <dd className="text-sm break-words">
                    {formatObjectFieldValue(
                      field,
                      customer.custom_fields[field.key],
                    ) || "—"}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

export function CustomerProfileView({ customerId }: { customerId: string }) {
  const { hasPermission } = useAuth();
  const { ready, makeCall } = useCGVCallSDK();
  const [page, setPage] = useState(1);
  const [kind, setKind] = useState(ALL_KINDS);
  const [isEditOpen, setIsEditOpen] = useState(false);

  const { data, isLoading } = useCustomerProfile(customerId, {
    page,
    page_size: PAGE_SIZE,
    kind: kind === ALL_KINDS ? undefined : (kind as TimelineKind),
  });
  const { data: customerDetail } = useGetCustomerById(customerId);

  const profile = data && data.status_code < 400 ? data.data : null;
  const canEdit = hasPermission(PERMISSIONS.EDIT_CUSTOMER);

  if (isLoading) {
    return (
      <div className="space-y-4 p-4">
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (!profile) {
    return (
      <EmptyData
        icon={IconUsers}
        title="Không tìm thấy khách hàng"
        description={data?.message ?? "Khách hàng không tồn tại."}
        showButton={false}
        buttonText=""
        onButtonClick={() => null}
      />
    );
  }

  const { customer, summary } = profile;
  const stats = [
    { label: "Ticket", value: summary.tickets },
    { label: "Ticket đang mở", value: summary.open_tickets },
    { label: "Cuộc gọi", value: summary.calls },
    { label: "Ghi chú", value: summary.notes },
  ].filter((stat) => stat.value !== undefined);

  return (
    <div className="@container/main space-y-6 overflow-auto px-4 py-4 lg:px-6">
      <AppBreadcrumb
        items={[
          { label: "Trang chủ", href: "/", icon: <Home className="size-4" /> },
          {
            label: "Quản lý khách hàng",
            href: "/customers",
            icon: <IconUsers className="size-4" />,
          },
          { label: customer.name, href: `/customers/${customer.id}` },
        ]}
      />

      {customer.merged_into && (
        <p className="bg-muted rounded-md px-3 py-2 text-sm">
          Khách hàng này đã được gộp.{" "}
          <Link
            href={`/customers/${customer.merged_into}`}
            className="font-medium underline"
          >
            Mở khách hàng giữ lại
          </Link>
        </p>
      )}

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 space-y-2">
          <h1 className="text-2xl font-semibold tracking-tight">
            {customer.name}
          </h1>
          <div className="text-muted-foreground flex flex-wrap gap-x-4 gap-y-1 text-sm">
            {customer.phone && (
              <span className="flex items-center gap-1.5">
                <Phone className="size-4" />
                {customer.phone}
              </span>
            )}
            {customer.email && (
              <span className="flex items-center gap-1.5">
                <Mail className="size-4" />
                {customer.email}
              </span>
            )}
          </div>
          {customer.tags.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {customer.tags.map((tag) => (
                <Badge
                  key={tag.id}
                  variant="outline"
                  style={
                    tag.color
                      ? {
                          backgroundColor: tag.color,
                          borderColor: tag.color,
                          color: "#ffffff",
                        }
                      : undefined
                  }
                >
                  {tag.name}
                </Badge>
              ))}
            </div>
          )}
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            disabled={!customer.phone || !ready}
            onClick={() =>
              makeCall(customer.phone ?? "", {
                customer_id: customer.id,
                display_name: customer.name,
              })
            }
          >
            <Phone className="size-4" />
            Gọi
          </Button>
          {canEdit && customerDetail?.data && (
            <Button variant="outline" onClick={() => setIsEditOpen(true)}>
              <Pencil className="size-4" />
              Sửa
            </Button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {stats.map((stat) => (
          <Card key={stat.label} className="py-4">
            <CardContent className="px-4">
              <p className="text-2xl font-semibold">{stat.value}</p>
              <p className="text-muted-foreground text-sm">{stat.label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <CustomerTicketList customerId={customer.id} title="Ticket" />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <CardTitle className="text-base">Lịch sử hoạt động</CardTitle>
            <Select
              value={kind}
              onValueChange={(value) => {
                setKind(value);
                setPage(1);
              }}
            >
              <SelectTrigger className="h-8 w-44">
                <SelectValue />
              </SelectTrigger>
              <SelectContent align="end">
                {KIND_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </CardHeader>
          <CardContent className="space-y-6">
            {canEdit && <NoteForm customerId={customer.id} />}
            <Timeline
              timeline={profile.timeline}
              page={page}
              onPageChange={setPage}
            />
          </CardContent>
        </Card>

        <div className="space-y-6">
          <CustomFieldsCard profile={profile} />
          {customer.merged_contacts.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Liên hệ khác</CardTitle>
              </CardHeader>
              <CardContent className="space-y-1 text-sm">
                {customer.merged_contacts.map((contact, index) => (
                  <p key={index}>
                    {[contact.phone, contact.email].filter(Boolean).join(" · ")}
                  </p>
                ))}
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {isEditOpen && customerDetail?.data && (
        <CustomerFormDialog
          customer={customerDetail.data as unknown as Customer}
          open={isEditOpen}
          onOpenChange={setIsEditOpen}
        />
      )}
    </div>
  );
}
