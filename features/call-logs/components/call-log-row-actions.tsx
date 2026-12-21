"use client";


import { useLocale } from "@/contexts/locale-context";
import { EllipsisVertical, Ticket, UserRound, UserRoundPlus } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { PERMISSIONS } from "@/constants/permission";
import { useAuth } from "@/contexts/auth-context";
import { CustomerCandidatesDialog } from "@/features/customers/components/customer-candidates-dialog";
import { useCreateCustomerFromCall } from "@/hooks/call-logs/use-call-logs";
import { needsCustomerChoice } from "@/hooks/customer/use-customer-crm";
import type { CallLog } from "@/services/call-logs/service";
import type { CustomerBrief } from "@/services/customer/crm-service";
import { CreateTicketFromCallDialog } from "./create-ticket-from-call-dialog";

export function CallLogRowActions({ log }: { log: CallLog }) {
  const { tx: i18n } = useLocale();
  const { hasPermission } = useAuth();
  const [isTicketOpen, setIsTicketOpen] = useState(false);
  const [candidates, setCandidates] = useState<CustomerBrief[]>([]);
  const linkCustomer = useCreateCustomerFromCall(log.sip_call_id);

  const canViewCustomer = hasPermission(PERMISSIONS.VIEW_CUSTOMERS);
  const canCreateCustomer = hasPermission(PERMISSIONS.CREATE_CUSTOMER);
  const canCreateTicket = hasPermission(PERMISSIONS.CREATE_TICKET);
  const canViewTicket = hasPermission(PERMISSIONS.VIEW_TICKETS);
  const isInternal = log.direction === "internal";

  const submitCustomer = (customerId?: string) =>
    linkCustomer.mutate(
      { customer_id: customerId },
      {
        onSuccess: (res) =>
          setCandidates(
            needsCustomerChoice(res) ? (res.data.candidates ?? []) : [],
          ),
      },
    );

  const showOpenCustomer = !!log.customer_id && canViewCustomer;
  const showCreateCustomer =
    !log.customer_id && canCreateCustomer && !isInternal;
  const showOpenTicket = !!log.ticket_id && canViewTicket;
  const showCreateTicket = !log.ticket_id && canCreateTicket;
  if (
    !showOpenCustomer &&
    !showCreateCustomer &&
    !showOpenTicket &&
    !showCreateTicket
  ) {
    return null;
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className="size-10 cursor-pointer sm:size-8"
          >
            <EllipsisVertical className="size-4" />
            <span className="sr-only">{i18n("Hành động")}</span>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {showOpenCustomer && (
            <DropdownMenuItem asChild>
              <Link
                href={`/customers/${log.customer_id}`}
                className="cursor-pointer"
              >
                <UserRound className="size-4" />
                {i18n("Mở khách hàng")}
              </Link>
            </DropdownMenuItem>
          )}
          {showCreateCustomer && (
            <DropdownMenuItem
              className="cursor-pointer"
              disabled={linkCustomer.isPending}
              onClick={() => submitCustomer()}
            >
              <UserRoundPlus className="size-4" />
              {i18n("Tạo khách hàng")}
            </DropdownMenuItem>
          )}
          {showOpenTicket && (
            <DropdownMenuItem asChild>
              <Link href={`/tickets/${log.ticket_id}`} className="cursor-pointer">
                <Ticket className="size-4" />
                {i18n("Mở ticket")}
              </Link>
            </DropdownMenuItem>
          )}
          {showCreateTicket && (
            <DropdownMenuItem
              className="cursor-pointer"
              onClick={() => setIsTicketOpen(true)}
            >
              <Ticket className="size-4" />
              {i18n("Tạo ticket")}
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      {isTicketOpen && (
        <CreateTicketFromCallDialog
          sipCallId={log.sip_call_id}
          phoneNumber={log.phone_number}
          onClose={() => setIsTicketOpen(false)}
        />
      )}
      <CustomerCandidatesDialog
        candidates={candidates}
        isPending={linkCustomer.isPending}
        onClose={() => setCandidates([])}
        onSelect={submitCustomer}
      />
    </>
  );
}
