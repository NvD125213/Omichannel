"use client";


import { useLocale } from "@/contexts/locale-context";
import { Mail, Phone, UserRoundPlus, X } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useCGVCallSDK } from "@/components/cgv-call-sdk-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Skeleton } from "@/components/ui/skeleton";
import { PERMISSIONS } from "@/constants/permission";
import { useAuth } from "@/contexts/auth-context";
import { formatObjectFieldValue } from "@/features/customers/components/object-field-input";
import {
  CopyValue,
  CustomerAvatar,
  CustomerTagList,
  timeAgo,
} from "@/features/customers/components/profile/customer-kit";
import { NoteCard, NoteComposer } from "@/features/customers/components/profile/customer-notes";
import { useGetCustomers } from "@/hooks/customer/use-customer";
import {
  useCreateCustomerFromConversation,
  useCustomerSnapshot,
} from "@/hooks/customer/use-customer-crm";
import {
  useSetTicketCustomer,
  useTicketConversationLinks,
  useTicketCustomer,
} from "@/hooks/ticket/ticket-list/use-ticket-workflow";
import { useMe } from "@/hooks/user/use-me";
import { ZccCallButton } from "@/features/zalo-zbs/components/zcc-call-button";

function CustomerPicker({
  ticketId,
  label,
}: {
  ticketId: string;
  label: string;
}) {
  const { tx: i18n } = useLocale();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const setCustomer = useSetTicketCustomer(ticketId);
  const { data } = useGetCustomers({
    search: search.trim() || undefined,
    page_size: 10,
  });
  const customers = data?.data.items ?? [];

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button type="button" variant="outline" size="sm">
          <UserRoundPlus className="size-4" />
          {i18n(label)}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-72 space-y-2 p-2">
        <Input
          value={search}
          placeholder={i18n("Tìm khách hàng")}
          onChange={(event) => setSearch(event.target.value)}
        />
        <div className="max-h-56 overflow-y-auto">
          {customers.map((customer) => (
            <button
              key={customer.id}
              type="button"
              className="hover:bg-muted w-full rounded-md px-2 py-1.5 text-left"
              onClick={() =>
                setCustomer.mutate(customer.id, {
                  onSuccess: () => setOpen(false),
                })
              }
            >
              <p className="truncate text-sm font-medium">{customer.name}</p>
              <p className="text-muted-foreground truncate text-xs">
                {customer.phone || customer.email}
              </p>
            </button>
          ))}
          {customers.length === 0 && (
            <p className="text-muted-foreground py-3 text-center text-sm">
              {i18n("Không tìm thấy khách hàng")}
            </p>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}

function TicketContactFallback({
  ticketId,
  canEdit,
}: {
  ticketId: string;
  canEdit: boolean;
}) {
  const { tx: i18n } = useLocale();
  const { hasPermission } = useAuth();
  const { data: links } = useTicketConversationLinks(
    ticketId,
    hasPermission(PERMISSIONS.VIEW_TICKETS),
  );
  const link =
    links?.find((item) => item.link_role === "primary") ?? links?.[0];
  const meta = link?.meta_data;
  const createCustomer = useCreateCustomerFromConversation(
    link?.conversation_id ?? 0,
  );
  const setCustomer = useSetTicketCustomer(ticketId);

  if (!meta?.contact_name && !meta?.contact_phone && !meta?.contact_email) {
    return (
      <p className="text-muted-foreground text-sm">
        {i18n("Chưa có khách hàng. Hệ thống tự gắn khi ticket có hội thoại kèm số điện thoại hoặc email.")}
      </p>
    );
  }

  const createAndLink = () =>
    createCustomer.mutate(
      {},
      {
        onSuccess: (response) => {
          const customerId = response.data?.customer_id;
          if (customerId) setCustomer.mutate(customerId);
        },
      },
    );

  return (
    <div className="space-y-2 text-sm">
      <p className="text-muted-foreground text-xs">{i18n("Thông tin từ hội thoại")}</p>
      {meta.contact_name && <p className="font-medium">{meta.contact_name}</p>}
      {meta.contact_phone && (
        <p className="text-muted-foreground flex items-center gap-2">
          <Phone className="size-3.5" />
          {meta.contact_phone}
        </p>
      )}
      {meta.contact_email && (
        <p className="text-muted-foreground flex items-center gap-2">
          <Mail className="size-3.5" />
          <span className="truncate">{meta.contact_email}</span>
        </p>
      )}
      {canEdit && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={createCustomer.isPending || setCustomer.isPending}
          onClick={createAndLink}
        >
          <UserRoundPlus className="size-4" />
          {i18n("Tạo khách hàng")}
        </Button>
      )}
    </div>
  );
}

export function TicketCustomerCard({
  ticketId,
  tenantId,
}: {
  ticketId: string;
  tenantId: string;
}) {
  const { tx: i18n } = useLocale();
  const { hasPermission } = useAuth();
  const canView = hasPermission(PERMISSIONS.VIEW_CUSTOMERS);
  const canEdit = hasPermission(PERMISSIONS.EDIT_TICKET);
  const canNote = hasPermission(PERMISSIONS.EDIT_CUSTOMER);
  const { data: customer, isLoading } = useTicketCustomer(ticketId, canView);
  const { data: snapshot } = useCustomerSnapshot(customer?.id, canView);
  const setCustomer = useSetTicketCustomer(ticketId);
  const { makeCall, ready } = useCGVCallSDK();
  const { data: currentUser } = useMe();

  if (!canView) return null;

  const summary = snapshot?.summary;
  const notes = snapshot?.recent_notes ?? [];

  return (
    <section className="space-y-4 rounded-lg border p-4">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold">{i18n("Khách hàng")}</h3>
        {canEdit && (
          <CustomerPicker
            ticketId={ticketId}
            label={customer ? i18n("Đổi") : i18n("Chọn")}
          />
        )}
      </div>

      {isLoading ? (
        <Skeleton className="h-20 w-full" />
      ) : !customer ? (
        <TicketContactFallback ticketId={ticketId} canEdit={canEdit} />
      ) : (
        <div className="space-y-4">
          <div className="flex items-start gap-3">
            <CustomerAvatar name={customer.name} />
            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex items-start justify-between gap-2">
                <Link
                  href={`/customers/${customer.id}`}
                  className="truncate text-sm font-semibold hover:underline"
                  title={i18n("Mở hồ sơ khách hàng")}
                >
                  {customer.name}
                </Link>
                {canEdit && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="-mt-1 -mr-1 size-7 shrink-0"
                    aria-label={i18n("Gỡ khách hàng")}
                    onClick={() => setCustomer.mutate(null)}
                  >
                    <X className="size-3.5" />
                  </Button>
                )}
              </div>
              <CustomerTagList tags={snapshot?.tags ?? []} limit={4} />
            </div>
          </div>

          <div className="space-y-1.5 text-sm">
            {customer.phone && (
              <div className="flex items-center justify-between gap-2">
                <CopyValue
                  value={customer.phone}
                  label={i18n("số điện thoại")}
                  className="text-muted-foreground"
                  icon={<Phone className="size-3.5 shrink-0" />}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-7"
                  disabled={!ready}
                  title={ready ? i18n("Gọi khách hàng") : i18n("Web call chưa sẵn sàng")}
                  onClick={() =>
                    makeCall(customer.phone ?? "", {
                      customer_id: customer.id,
                      ticket_id: ticketId,
                      tenant_id: tenantId,
                      user_id: currentUser?.id ?? null,
                      display_name: customer.name,
                    })
                  }
                >
                  {i18n("Gọi")}
                </Button>
                <ZccCallButton
                  phone={customer.phone}
                  customerId={customer.id}
                  ticketId={ticketId}
                  displayName={customer.name}
                  className="h-7"
                />
              </div>
            )}
            {customer.email && (
              <CopyValue
                value={customer.email}
                label="email"
                className="text-muted-foreground"
                icon={<Mail className="size-3.5 shrink-0" />}
              />
            )}
          </div>

          {summary && (
            <dl className="bg-muted/40 grid grid-cols-3 gap-2 rounded-lg p-2.5 text-center">
              <div>
                <dt className="text-muted-foreground text-[11px]">Ticket</dt>
                <dd className="text-sm font-semibold tabular-nums">
                  {summary.tickets ?? "—"}
                  {(summary.open_tickets ?? 0) > 0 && (
                    <span className="ml-1 text-[11px] font-normal text-amber-600 dark:text-amber-400">
                      ({summary.open_tickets} {i18n("mở)")}
                    </span>
                  )}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground text-[11px]">{i18n("Cuộc gọi")}</dt>
                <dd className="text-sm font-semibold tabular-nums">
                  {summary.calls ?? "—"}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground text-[11px]">{i18n("Liên hệ cuối")}</dt>
                <dd className="text-sm font-semibold">
                  {summary.last_interaction_at
                    ? timeAgo(summary.last_interaction_at).replace(" trước", "")
                    : "—"}
                </dd>
              </div>
            </dl>
          )}

          {(snapshot?.highlights.length ?? 0) > 0 && (
            <dl className="space-y-1.5 border-t pt-3">
              {snapshot?.highlights.map(({ field, value }) => (
                <div key={field.key} className="text-sm">
                  <dt className="text-muted-foreground text-xs">{i18n(field.label)}</dt>
                  <dd className="break-words">
                    {formatObjectFieldValue(field, value)}
                  </dd>
                </div>
              ))}
            </dl>
          )}

          {(canNote || notes.length > 0) && (
            <div className="space-y-2 border-t pt-3">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-xs font-semibold">{i18n("Ghi chú về khách")}</h4>
                <Link
                  href={`/customers/${customer.id}?tab=notes`}
                  className="text-muted-foreground hover:text-foreground text-xs hover:underline"
                >
                  {i18n("Xem tất cả")}{summary?.notes ? ` (${summary.notes})` : ""}
                </Link>
              </div>
              {canNote && (
                <NoteComposer
                  customerId={customer.id}
                  ticketId={ticketId}
                  rows={2}
                  placeholder={i18n("Ghi chú cho khách, gắn với ticket này...")}
                />
              )}
              {notes.map((note) => (
                <NoteCard
                  key={note.id}
                  note={note}
                  customerId={customer.id}
                  compact
                />
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
