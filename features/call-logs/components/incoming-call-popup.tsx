"use client";

import { Phone, PhoneOff, UserRound, UserRoundPlus, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useCGVCallSDK } from "@/components/cgv-call-sdk-provider";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { PERMISSIONS } from "@/constants/permission";
import { useAuth } from "@/contexts/auth-context";
import { useSocket } from "@/contexts/socket-context";
import { CustomerCandidatesDialog } from "@/features/customers/components/customer-candidates-dialog";
import {
  useCallContext,
  useCreateCustomerFromCall,
  usePhoneContext,
} from "@/hooks/call-logs/use-call-logs";
import { needsCustomerChoice } from "@/hooks/customer/use-customer-crm";
import type { CallContext } from "@/services/call-logs/service";
import type { CustomerBrief } from "@/services/customer/crm-service";
import { CreateTicketFromCallDialog } from "./create-ticket-from-call-dialog";

type CallPhase = "ringing" | "answered" | "ended";

interface CallEvent {
  sip_call_id: string;
  phase: CallPhase;
  direction: string;
  user_id: string | null;
}

const PHASE_LABELS: Record<CallPhase, string> = {
  ringing: "Cuộc gọi đến",
  answered: "Đang trong cuộc gọi",
  ended: "Cuộc gọi đã kết thúc",
};

function PopupBody({
  context,
  sipCallId,
}: {
  context: CallContext;
  sipCallId: string | null;
}) {
  const { hasPermission } = useAuth();
  const [isTicketOpen, setIsTicketOpen] = useState(false);
  const [candidates, setCandidates] = useState<CustomerBrief[]>([]);
  const linkCustomer = useCreateCustomerFromCall(sipCallId ?? "");
  const { customer, match_status: status, open_tickets: tickets } = context;
  const canLink = !!sipCallId && hasPermission(PERMISSIONS.CREATE_CUSTOMER);
  const canCreateTicket =
    !!sipCallId &&
    !context.call?.ticket_id &&
    hasPermission(PERMISSIONS.CREATE_TICKET);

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

  return (
    <div className="space-y-3">
      {customer ? (
        <div>
          <p className="truncate font-medium">{customer.name}</p>
          {customer.email && (
            <p className="text-muted-foreground truncate text-sm">
              {customer.email}
            </p>
          )}
        </div>
      ) : (
        <p className="text-muted-foreground text-sm">
          {status === "ambiguous"
            ? "Có nhiều khách hàng trùng số này."
            : "Số này chưa có trong danh sách khách hàng."}
        </p>
      )}

      {tickets.length > 0 && (
        <div className="space-y-1">
          <p className="text-muted-foreground text-xs">
            Ticket đang mở ({tickets.length})
          </p>
          {tickets.slice(0, 3).map((ticket) => (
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

      <div className="flex flex-wrap gap-2">
        {customer && hasPermission(PERMISSIONS.VIEW_CUSTOMERS) && (
          <Button asChild size="sm" variant="outline">
            <Link href={`/customers/${customer.id}`}>
              <UserRound className="size-4" />
              Mở hồ sơ
            </Link>
          </Button>
        )}
        {!customer && canLink && (
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={linkCustomer.isPending}
            onClick={() =>
              status === "ambiguous"
                ? setCandidates(context.candidates)
                : submitCustomer()
            }
          >
            <UserRoundPlus className="size-4" />
            {status === "ambiguous" ? "Chọn khách hàng" : "Tạo khách hàng"}
          </Button>
        )}
        {canCreateTicket && (
          <Button type="button" size="sm" onClick={() => setIsTicketOpen(true)}>
            Tạo ticket
          </Button>
        )}
      </div>

      {isTicketOpen && sipCallId && (
        <CreateTicketFromCallDialog
          sipCallId={sipCallId}
          phoneNumber={context.phone_number}
          customerName={customer?.name}
          onClose={() => setIsTicketOpen(false)}
        />
      )}
      <CustomerCandidatesDialog
        candidates={candidates}
        isPending={linkCustomer.isPending}
        onClose={() => setCandidates([])}
        onSelect={submitCustomer}
      />
    </div>
  );
}

/**
 * Nguồn chính là socket `call_event` từ webhook tổng đài. Sự kiện softphone là dự
 * phòng khi webhook chưa tới, lúc đó chỉ biết số điện thoại.
 */
export function IncomingCallPopup() {
  const { socket, isAuthenticated } = useSocket();
  const { hasPermission, user } = useAuth();
  const { callSession } = useCGVCallSDK();
  const canView = hasPermission(PERMISSIONS.VIEW_CALL_LOGS);
  const userId = user?.id;

  const [socketCall, setSocketCall] = useState<CallEvent | null>(null);
  const [dismissedPhone, setDismissedPhone] = useState<string | null>(null);
  const dismissedCalls = useRef(new Set<string>());

  useEffect(() => {
    if (!socket || !isAuthenticated || !canView) return;

    const onCallEvent = (event: CallEvent) => {
      if (event.direction !== "inbound") return;
      if (dismissedCalls.current.has(event.sip_call_id)) return;
      const isMine = !!event.user_id && event.user_id === userId;

      setSocketCall((current) => {
        if (event.phase === "ringing") {
          return current && current.phase !== "ended" ? current : event;
        }
        if (current?.sip_call_id !== event.sip_call_id) return current;
        // Người khác đã nghe hoặc cuộc gọi không dành riêng cho mình thì đóng
        return isMine ? event : null;
      });
    };

    socket.on("call_event", onCallEvent);
    return () => {
      socket.off("call_event", onCallEvent);
    };
  }, [socket, isAuthenticated, canView, userId]);

  const isSdkInbound =
    callSession.direction === "inbound" && callSession.status !== "idle";
  const sdkPhone = isSdkInbound ? callSession.phoneNumber : "";

  useEffect(() => {
    if (!sdkPhone) setDismissedPhone(null);
  }, [sdkPhone]);

  const sipCallId = socketCall?.sip_call_id ?? null;
  const phoneLookup =
    !sipCallId && sdkPhone && sdkPhone !== dismissedPhone ? sdkPhone : null;

  const callContext = useCallContext(sipCallId, canView);
  const phoneContext = usePhoneContext(phoneLookup, canView);
  const query = sipCallId ? callContext : phoneContext;

  if (!canView || (!sipCallId && !phoneLookup)) return null;

  const context =
    query.data && query.data.status_code < 400 ? query.data.data : null;
  const phase: CallPhase =
    socketCall?.phase ??
    (callSession.status === "ringing" ? "ringing" : "answered");
  const resolvedSipCallId = sipCallId ?? context?.call?.sip_call_id ?? null;

  const dismiss = () => {
    if (sipCallId) {
      dismissedCalls.current.add(sipCallId);
      setSocketCall(null);
    }
    setDismissedPhone(sdkPhone || null);
  };

  return (
    <div className="bg-background fixed right-4 bottom-4 z-50 w-80 max-w-[calc(100vw-2rem)] space-y-3 rounded-lg border p-4 shadow-lg">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-sm font-semibold">
            {phase === "ended" ? (
              <PhoneOff className="size-4" />
            ) : (
              <Phone className="size-4" />
            )}
            {PHASE_LABELS[phase]}
          </p>
          <p className="text-muted-foreground truncate text-sm">
            {context?.phone_number ?? sdkPhone}
          </p>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-7"
          onClick={dismiss}
        >
          <X className="size-4" />
          <span className="sr-only">Đóng</span>
        </Button>
      </div>

      {query.isLoading && <Skeleton className="h-16 w-full" />}
      {context && (
        <PopupBody context={context} sipCallId={resolvedSipCallId} />
      )}
      {query.data && !context && (
        <p className="text-muted-foreground text-sm">{query.data.message}</p>
      )}
    </div>
  );
}
