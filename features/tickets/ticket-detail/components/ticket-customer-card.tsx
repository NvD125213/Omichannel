"use client";

import { Mail, Phone, UserRoundPlus, X } from "lucide-react";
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
import { useGetCustomers } from "@/hooks/customer/use-customer";
import { useGetObjectSchema } from "@/hooks/object-schema/use-object-schema";
import { useCreateCustomerFromConversation } from "@/hooks/customer/use-customer-crm";
import {
  useSetTicketCustomer,
  useTicketConversationLinks,
  useTicketCustomer,
} from "@/hooks/ticket/ticket-list/use-ticket-workflow";
import { useMe } from "@/hooks/user/use-me";

function CustomerPicker({
  ticketId,
  label,
}: {
  ticketId: string;
  label: string;
}) {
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
          {label}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-72 space-y-2 p-2">
        <Input
          value={search}
          placeholder="Tìm khách hàng"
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
              Không tìm thấy khách hàng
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
        Chưa có khách hàng. Hệ thống tự gắn khi ticket có hội thoại kèm số điện
        thoại hoặc email.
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
      <p className="text-muted-foreground text-xs">Thông tin từ hội thoại</p>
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
          Tạo khách hàng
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
  const { hasPermission } = useAuth();
  const canView = hasPermission(PERMISSIONS.VIEW_CUSTOMERS);
  const canEdit = hasPermission(PERMISSIONS.EDIT_TICKET);
  const { data: customer, isLoading } = useTicketCustomer(ticketId, canView);
  const { data: schema } = useGetObjectSchema("customer", tenantId);
  const setCustomer = useSetTicketCustomer(ticketId);
  const { makeCall, ready } = useCGVCallSDK();
  const { data: currentUser } = useMe();

  if (!canView) return null;

  const fields = (schema?.fields ?? []).filter(
    (field) =>
      field.active && !field.system && customer?.custom_fields?.[field.key],
  );

  return (
    <section className="space-y-3 rounded-lg border p-4">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold">Khách hàng</h3>
        {canEdit && (
          <CustomerPicker
            ticketId={ticketId}
            label={customer ? "Đổi" : "Chọn"}
          />
        )}
      </div>

      {isLoading ? (
        <Skeleton className="h-20 w-full" />
      ) : !customer ? (
        <TicketContactFallback ticketId={ticketId} canEdit={canEdit} />
      ) : (
        <div className="space-y-2">
          <div className="flex items-start justify-between gap-2">
            <p className="text-sm font-medium">{customer.name}</p>
            {canEdit && (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-6"
                aria-label="Gỡ khách hàng"
                onClick={() => setCustomer.mutate(null)}
              >
                <X className="size-3.5" />
              </Button>
            )}
          </div>
          {customer.phone && (
            <div className="flex items-center justify-between gap-2 text-sm">
              <span className="text-muted-foreground flex items-center gap-2">
                <Phone className="size-3.5" />
                {customer.phone}
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-7"
                disabled={!ready}
                title={ready ? "Gọi khách hàng" : "Web call chưa sẵn sàng"}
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
                Gọi
              </Button>
            </div>
          )}
          {customer.email && (
            <p className="text-muted-foreground flex items-center gap-2 text-sm">
              <Mail className="size-3.5" />
              <span className="truncate">{customer.email}</span>
            </p>
          )}
          {fields.length > 0 && (
            <dl className="space-y-1.5 border-t pt-2">
              {fields.map((field) => (
                <div key={field.key} className="text-sm">
                  <dt className="text-muted-foreground text-xs">
                    {field.label}
                  </dt>
                  <dd>
                    {formatObjectFieldValue(
                      field,
                      customer.custom_fields[field.key],
                    )}
                  </dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      )}
    </section>
  );
}
