"use client";


import { useLocale } from "@/contexts/locale-context";
import {
  Clock,
  Home,
  Mail,
  Pencil,
  Phone,
  PlusCircle,
  Pin,
} from "lucide-react";
import { IconUsers } from "@tabler/icons-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { AppBreadcrumb } from "@/components/breadcrumb";
import { useCGVCallSDK } from "@/components/cgv-call-sdk-provider";
import { EmptyData } from "@/components/empty-data";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PERMISSIONS } from "@/constants/permission";
import { useAuth } from "@/contexts/auth-context";
import { CustomerTicketList } from "@/features/tickets/ticket-list/components/customer-ticket-list";
import { useGetCustomerById } from "@/hooks/customer/use-customer";
import {
  useCustomerProfile,
  useCustomerTimeline,
} from "@/hooks/customer/use-customer-crm";
import { cn } from "@/lib/utils";
import type {
  CompanyMember,
  TimelineKind,
} from "@/services/customer/crm-service";
import { CustomerFormDialog } from "./customer-data-form";
import {
  CopyValue,
  CustomerAvatar,
  CustomerTagList,
  formatDate,
  formatStamp,
  Pager,
  timeAgo,
} from "./profile/customer-kit";
import { CustomerKpis } from "./profile/customer-kpis";
import { NoteCard, NoteComposer, NotesJournal } from "./profile/customer-notes";
import { CreateTicketForCustomerDialog } from "./profile/create-ticket-for-customer-dialog";
import { CustomerSidebar, DuplicatesNotice } from "./profile/customer-sidebar";
import { ActivityTimeline } from "./profile/customer-timeline";
import type { Customer } from "../utils/schema";
import { ZccCallButton } from "@/features/zalo-zbs/components/zcc-call-button";

const PAGE_SIZE = 20;

type ProfileTab = "activity" | "tickets" | "calls" | "conversations" | "notes";

const PROFILE_TABS: ProfileTab[] = [
  "activity",
  "tickets",
  "calls",
  "conversations",
  "notes",
];

/** Liên kết từ popup hoặc ticket có thể mở thẳng một tab bằng ?tab=. */
function tabFromQuery(value: string | null): ProfileTab {
  return PROFILE_TABS.find((tab) => tab === value) ?? "activity";
}

const TIMELINE_KIND: Partial<Record<ProfileTab, TimelineKind>> = {
  calls: "call",
  conversations: "conversation",
};

function CountBadge({ count }: { count?: number }) {
  if (!count) return null;
  return (
    <Badge variant="secondary" className="ml-1 h-5 min-w-5 px-1.5 text-[11px]">
      {count}
    </Badge>
  );
}

/** Dòng thời gian của một tab (tất cả, cuộc gọi hoặc hội thoại). */
function TimelinePane({
  customerId,
  tab,
  members = [],
  kindOverride,
}: {
  customerId: string;
  tab: ProfileTab;
  /** Hồ sơ công ty: các đầu mối được gộp vào, lọc được theo từng người */
  members?: CompanyMember[];
  kindOverride?: TimelineKind;
}) {
  const { tx: i18n } = useLocale();
  const [page, setPage] = useState(1);
  const [contactId, setContactId] = useState<string | undefined>();
  const memberNames = useMemo(
    () => Object.fromEntries(members.map((member) => [member.id, member.name])),
    [members],
  );
  const { data, isLoading } = useCustomerTimeline(customerId, {
    page,
    page_size: PAGE_SIZE,
    kind: kindOverride ?? TIMELINE_KIND[tab],
    contact_id: contactId,
  });
  const timeline = data && data.status_code < 400 ? data.data : null;

  if (isLoading) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-14 w-full" />
        <Skeleton className="h-14 w-full" />
        <Skeleton className="h-14 w-full" />
      </div>
    );
  }
  if (!timeline) {
    return (
      <p className="text-muted-foreground py-10 text-center text-sm">
        {data?.message ?? i18n("Không tải được dòng thời gian.")}
      </p>
    );
  }

  const emptyText =
    tab === "calls"
      ? "Chưa có cuộc gọi nào với khách hàng này."
      : tab === "conversations"
        ? "Chưa có hội thoại nào với khách hàng này."
        : "Chưa có hoạt động nào.";

  return (
    <div className="space-y-4">
      {members.length > 0 && (
        <div
          className="flex flex-wrap items-center gap-1.5"
          role="group"
          aria-label={i18n("Lọc theo đầu mối")}
        >
          {[{ id: undefined, name: "Tất cả đầu mối" }, ...members].map(
            (member) => (
              <Button
                key={member.id ?? "all"}
                type="button"
                size="sm"
                variant={contactId === member.id ? "secondary" : "outline"}
                className="h-7 text-xs"
                aria-pressed={contactId === member.id}
                onClick={() => {
                  setContactId(member.id);
                  setPage(1);
                }}
              >
                {member.name}
              </Button>
            ),
          )}
        </div>
      )}
      <ActivityTimeline
        items={timeline.items}
        customerId={customerId}
        partial={timeline.conversations_partial}
        emptyText={i18n(emptyText)}
        memberNames={members.length > 0 ? memberNames : undefined}
      />
      <Pager
        page={page}
        totalPages={timeline.pagination.total_pages}
        onChange={setPage}
      />
    </div>
  );
}

export function CustomerProfileView({ customerId }: { customerId: string }) {
  const { tx: i18n } = useLocale();
  const { hasPermission } = useAuth();
  const { ready, makeCall } = useCGVCallSDK();
  const searchParams = useSearchParams();
  const [tab, setTab] = useState<ProfileTab>(() =>
    tabFromQuery(searchParams.get("tab")),
  );
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isTicketOpen, setIsTicketOpen] = useState(false);

  // Chỉ lấy phần khung (số liệu, ghim, bên cạnh); dòng thời gian tải riêng theo tab
  const { data, isLoading } = useCustomerProfile(customerId, {
    page: 1,
    page_size: 1,
    kind: "note",
  });
  const { data: customerDetail } = useGetCustomerById(customerId);

  const profile = data && data.status_code < 400 ? data.data : null;
  const canEdit = hasPermission(PERMISSIONS.EDIT_CUSTOMER);
  const canCreateTicket = hasPermission(PERMISSIONS.CREATE_TICKET);

  if (isLoading) {
    return (
      <div className="space-y-4 p-4">
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-20 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (!profile) {
    return (
      <EmptyData
        icon={IconUsers}
        title={i18n("Không tìm thấy khách hàng")}
        description={data?.message ?? i18n("Khách hàng không tồn tại.")}
        showButton={false}
        buttonText=""
        onButtonClick={() => null}
      />
    );
  }

  const { customer, summary } = profile;
  const active = customer.is_active === 1;

  return (
    <div className="@container/main space-y-4 overflow-auto px-4 py-4 lg:px-6">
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
          {i18n("Khách hàng này đã được gộp.")}{" "}
          <Link
            href={`/customers/${customer.merged_into}`}
            className="font-medium underline"
          >
            {i18n("Mở khách hàng giữ lại")}
          </Link>
        </p>
      )}

      <section className="bg-card rounded-xl border p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex min-w-0 items-start gap-4">
            <CustomerAvatar
              name={customer.name}
              className="size-14 text-lg"
            />
            <div className="min-w-0 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="min-w-0 text-2xl font-semibold tracking-tight break-words">
                  {customer.name}
                </h1>
                <Badge
                  variant="outline"
                  className={cn(
                    "h-5 px-1.5 text-[11px]",
                    active
                      ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                      : "text-muted-foreground",
                  )}
                >
                  {active ? i18n("Đang hoạt động") : i18n("Ngừng hoạt động")}
                </Badge>
              </div>
              <div className="text-muted-foreground flex flex-wrap items-center gap-x-5 gap-y-1 text-sm">
                {customer.phone && (
                  <CopyValue
                    value={customer.phone}
                    label={i18n("số điện thoại")}
                    icon={<Phone className="size-4 shrink-0" />}
                  />
                )}
                {customer.email && (
                  <CopyValue
                    value={customer.email}
                    label="email"
                    icon={<Mail className="size-4 shrink-0" />}
                  />
                )}
              </div>
              <CustomerTagList tags={customer.tags} />
              <p className="text-muted-foreground flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
                <span>{i18n("Khách hàng từ")} {formatDate(customer.created_at)}</span>
                {summary.last_interaction_at && (
                  <span
                    className="flex items-center gap-1"
                    title={formatStamp(summary.last_interaction_at)}
                  >
                    <Clock className="size-3.5" />
                    {i18n("Tương tác gần nhất")} {timeAgo(summary.last_interaction_at)}
                  </span>
                )}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              disabled={!customer.phone || !ready}
              title={ready ? undefined : i18n("Web call chưa sẵn sàng")}
              onClick={() =>
                makeCall(customer.phone ?? "", {
                  customer_id: customer.id,
                  display_name: customer.name,
                })
              }
            >
              <Phone className="size-4" />
              {i18n("Gọi")}
            </Button>
            <ZccCallButton
              phone={customer.phone}
              customerId={customer.id}
              displayName={customer.name}
              size="default"
            />
            {canCreateTicket && active && (
              <Button variant="outline" onClick={() => setIsTicketOpen(true)}>
                <PlusCircle className="size-4" />
                {i18n("Tạo ticket")}
              </Button>
            )}
            {canEdit && customerDetail?.data && (
              <Button variant="outline" onClick={() => setIsEditOpen(true)}>
                <Pencil className="size-4" />
                {i18n("Sửa")}
              </Button>
            )}
          </div>
        </div>
      </section>

      <CustomerKpis summary={summary} />
      <DuplicatesNotice profile={profile} />

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <section className="bg-card min-w-0 rounded-xl border p-4">
          <Tabs value={tab} onValueChange={(value) => setTab(value as ProfileTab)}>
            <TabsList className="h-auto max-w-full flex-wrap justify-start">
              <TabsTrigger value="activity">{i18n("Hoạt động")}</TabsTrigger>
              {summary.tickets !== undefined && (
                <TabsTrigger value="tickets">
                  Ticket
                  <CountBadge count={summary.tickets} />
                </TabsTrigger>
              )}
              {summary.calls !== undefined && (
                <TabsTrigger value="calls">
                  {i18n("Cuộc gọi")}
                  <CountBadge count={summary.calls} />
                </TabsTrigger>
              )}
              {summary.conversations !== undefined && (
                <TabsTrigger value="conversations">
                  {i18n("Hội thoại")}
                  <CountBadge count={summary.conversations} />
                </TabsTrigger>
              )}
              <TabsTrigger value="notes">
                {i18n("Ghi chú")}
                <CountBadge count={summary.notes} />
              </TabsTrigger>
            </TabsList>

            <TabsContent value="activity" className="space-y-5 pt-3">
              {profile.pinned_notes.length > 0 && (
                <section className="space-y-2">
                  <h4 className="flex items-center gap-1.5 text-xs font-medium text-amber-600 dark:text-amber-400">
                    <Pin className="size-3.5" />
                    {i18n("Ghi chú đã ghim")}
                  </h4>
                  {profile.pinned_notes.map((note) => (
                    <NoteCard
                      key={note.id}
                      note={note}
                      customerId={customer.id}
                    />
                  ))}
                </section>
              )}
              {canEdit && (
                <NoteComposer
                  customerId={customer.id}
                  rows={2}
                  placeholder={i18n("Ghi nhanh một ghi chú vào nhật ký khách hàng...")}
                />
              )}
              <TimelinePane
                customerId={customer.id}
                tab="activity"
                members={profile.members}
              />
            </TabsContent>

            {summary.tickets !== undefined && (
              <TabsContent value="tickets" className="pt-3">
                {profile.members.length > 0 ? (
                  // Công ty: ticket của mọi đầu mối, khớp với số đếm ở thẻ Ticket
                  <TimelinePane
                    customerId={customer.id}
                    tab="tickets"
                    members={profile.members}
                    kindOverride="ticket"
                  />
                ) : (
                  <CustomerTicketList
                    customerId={customer.id}
                    title={i18n("Ticket của khách hàng")}
                  />
                )}
              </TabsContent>
            )}

            {summary.calls !== undefined && (
              <TabsContent value="calls" className="pt-3">
                <TimelinePane
                  customerId={customer.id}
                  tab="calls"
                  members={profile.members}
                />
              </TabsContent>
            )}

            {summary.conversations !== undefined && (
              <TabsContent value="conversations" className="pt-3">
                <TimelinePane customerId={customer.id} tab="conversations" />
              </TabsContent>
            )}

            <TabsContent value="notes" className="pt-3">
              <NotesJournal customerId={customer.id} canWrite={canEdit} />
            </TabsContent>
          </Tabs>
        </section>

        <CustomerSidebar profile={profile} />
      </div>

      {isEditOpen && customerDetail?.data && (
        <CustomerFormDialog
          customer={customerDetail.data as unknown as Customer}
          open={isEditOpen}
          onOpenChange={setIsEditOpen}
        />
      )}
      {isTicketOpen && (
        <CreateTicketForCustomerDialog
          customerId={customer.id}
          customerName={customer.name}
          onClose={() => setIsTicketOpen(false)}
        />
      )}
    </div>
  );
}
