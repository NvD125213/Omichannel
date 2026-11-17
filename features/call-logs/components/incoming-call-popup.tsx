"use client";



import { tr } from "@/lib/i18n/translate";
import { useLocale } from "@/contexts/locale-context";
import {
  PhoneCall,
  PhoneIncoming,
  PhoneOff,
  PhoneOutgoing,
  UserRound,
  UserRoundPlus,
  X,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useCGVCallSDK } from "@/components/cgv-call-sdk-provider";
import {
  isInternalNavigationClick,
  useSoftphoneVisibility,
} from "@/components/softphone/softphone-visibility";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { PERMISSIONS } from "@/constants/permission";
import { useAuth } from "@/contexts/auth-context";
import { useSocket } from "@/contexts/socket-context";
import { CustomerCandidatesDialog } from "@/features/customers/components/customer-candidates-dialog";
import { formatStamp } from "@/features/customers/components/profile/customer-kit";
import { NoteComposer } from "@/features/customers/components/profile/customer-notes";
import {
  useCallContext,
  useCreateCustomerFromCall,
  usePhoneContext,
} from "@/hooks/call-logs/use-call-logs";
import { needsCustomerChoice } from "@/hooks/customer/use-customer-crm";
import { cn } from "@/lib/utils";
import type { CallContext } from "@/services/call-logs/service";
import type { CustomerBrief } from "@/services/customer/crm-service";
import {
  CallTimer,
  KnownCustomer,
  OpenTicketsSection,
  RecentActivitySection,
  RecentNotesSection,
  UnknownCaller,
} from "./call-popup-sections";
import { CreateTicketFromCallDialog } from "./create-ticket-from-call-dialog";

type CallPhase = "ringing" | "answered" | "ended";

interface CallEvent {
  sip_call_id: string;
  phase: CallPhase;
  direction: string;
  user_id: string | null;
}

function phaseTitle(phase: CallPhase, isOutbound: boolean) {
  if (phase === "ended") return tr("Cuộc gọi đã kết thúc");
  if (phase === "answered") {
    return isOutbound ? tr("Đang nói chuyện (gọi ra)") : tr("Đang nói chuyện (gọi đến)");
  }
  return isOutbound ? tr("Đang gọi ra") : tr("Cuộc gọi đến");
}

/** Phần thân popup: thông tin khách, ticket đang mở, ghi chú và tương tác gần nhất. */
function PopupBody({ context }: { context: CallContext }) {
  const { tx: i18n } = useLocale();
  const { customer, snapshot } = context;
  const recent = context.recent_interactions ?? [];

  return (
    <div className="space-y-4">
      {customer ? (
        <KnownCustomer customer={customer} snapshot={snapshot} />
      ) : (
        <UnknownCaller
          phone={context.phone_number}
          ambiguousCount={
            context.match_status === "ambiguous" ? context.candidates.length : 0
          }
        />
      )}

      <OpenTicketsSection
        tickets={context.open_tickets}
        customerId={customer?.id ?? null}
        linkedTicketId={context.call?.ticket_id ?? null}
      />

      {customer && (
        <RecentNotesSection snapshot={snapshot} customerId={customer.id} />
      )}

      <RecentActivitySection
        items={recent}
        customerId={customer?.id ?? null}
        title={customer ? i18n("Tương tác gần nhất") : i18n("Cuộc gọi trước đó của số này")}
      />
    </div>
  );
}

/** Chân popup luôn hiện: ô ghi chú cuộc gọi và các thao tác chính. */
function PopupFooter({
  context,
  sipCallId,
  isOutbound,
}: {
  context: CallContext;
  sipCallId: string | null;
  isOutbound: boolean;
}) {
  const { tx: i18n } = useLocale();
  const { hasPermission } = useAuth();
  const [isTicketOpen, setIsTicketOpen] = useState(false);
  const [candidates, setCandidates] = useState<CustomerBrief[]>([]);
  const linkCustomer = useCreateCustomerFromCall(sipCallId ?? "");
  const { customer, match_status: status } = context;
  const canLink = hasPermission(PERMISSIONS.CREATE_CUSTOMER);
  const canCreateTicket =
    hasPermission(PERMISSIONS.CREATE_TICKET) && !context.call?.ticket_id;
  const ticketId = context.call?.ticket_id ?? null;
  // Chưa có bản ghi cuộc gọi từ tổng đài thì chưa gắn khách hay tạo ticket được
  const waitingForPbx = !sipCallId;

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

  const ticketDescription = `Cuộc gọi ${isOutbound ? "đi" : "đến"} ${context.phone_number}${
    context.call?.hotline ? ` (hotline ${context.call.hotline})` : ""
  } lúc ${formatStamp(context.call?.started_at ?? new Date().toISOString())}.`;

  return (
    <div className="space-y-3 border-t p-3">
      {customer && hasPermission(PERMISSIONS.EDIT_CUSTOMER) && (
        <NoteComposer
          customerId={customer.id}
          sipCallId={sipCallId}
          rows={1}
          placeholder={i18n("Ghi chú cuộc gọi này vào nhật ký khách hàng...")}
        />
      )}

      <div className="flex flex-wrap gap-2">
        {customer && hasPermission(PERMISSIONS.VIEW_CUSTOMERS) && (
          <Button asChild size="sm" variant="outline">
            <Link href={`/customers/${customer.id}`}>
              <UserRound className="size-4" />
              {i18n("Mở hồ sơ")}
            </Link>
          </Button>
        )}
        {!customer && canLink && (
          <Button
            type="button"
            size="sm"
            disabled={linkCustomer.isPending || waitingForPbx}
            title={
              waitingForPbx
                ? i18n("Đang chờ tổng đài đồng bộ cuộc gọi, vài giây nữa là tạo được")
                : undefined
            }
            onClick={() =>
              status === "ambiguous"
                ? setCandidates(context.candidates)
                : submitCustomer()
            }
          >
            <UserRoundPlus className="size-4" />
            {status === "ambiguous" ? i18n("Chọn khách hàng") : i18n("Tạo khách hàng mới")}
          </Button>
        )}
        {canCreateTicket && (
          <Button
            type="button"
            size="sm"
            variant={customer ? "default" : "outline"}
            disabled={waitingForPbx}
            title={waitingForPbx ? i18n("Đang chờ tổng đài đồng bộ cuộc gọi") : undefined}
            onClick={() => setIsTicketOpen(true)}
          >
            {i18n("Tạo ticket")}
          </Button>
        )}
        {ticketId && hasPermission(PERMISSIONS.VIEW_TICKETS) && (
          <Button asChild size="sm" variant="outline">
            <Link href={`/tickets/${ticketId}`}>{i18n("Xem ticket của cuộc gọi")}</Link>
          </Button>
        )}
      </div>

      {isTicketOpen && sipCallId && (
        <CreateTicketFromCallDialog
          sipCallId={sipCallId}
          phoneNumber={context.phone_number}
          customerName={customer?.name}
          defaultDescription={ticketDescription}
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

interface CallPopupViewProps {
  phase: CallPhase;
  isOutbound: boolean;
  phone: string;
  hotline?: string | null;
  talkingSince: number | string | null;
  context: CallContext | null;
  isLoading: boolean;
  message?: string;
  sipCallId: string | null;
  onDismiss: () => void;
}

/** Giao diện popup, không phụ thuộc socket nên dùng lại được để kiểm tra hiển thị. */
export function CallPopupView({
  phase,
  isOutbound,
  phone,
  hotline,
  talkingSince,
  context,
  isLoading,
  message,
  sipCallId,
  onDismiss,
}: CallPopupViewProps) {
  const { tx: i18n } = useLocale();
  const hideAll = useSoftphoneVisibility((state) => state.hideAll);
  const Icon =
    phase === "ended"
      ? PhoneOff
      : phase === "answered"
        ? PhoneCall
        : isOutbound
          ? PhoneOutgoing
          : PhoneIncoming;
  const tone =
    phase === "ended"
      ? "bg-muted text-muted-foreground"
      : phase === "answered"
        ? "bg-emerald-500/10 text-emerald-500"
        : isOutbound
          ? "bg-sky-500/10 text-sky-500"
          : "bg-amber-500/10 text-amber-500";

  return (
    <div
      role="dialog"
      aria-label={i18n("Thông tin cuộc gọi")}
      // Mở hồ sơ khách, ticket... từ popup: tạm ẩn webphone và popup cho đỡ che trang
      onClick={(event) => {
        if (isInternalNavigationClick(event)) hideAll();
      }}
      className="softphone-call-popup bg-popover text-popover-foreground fixed z-[60] flex max-h-[calc(100vh-var(--softphone-panel-top,4.5rem)-6.5rem)] w-[26rem] max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-xl border shadow-xl"
    >
      <div className="flex shrink-0 items-center gap-3 border-b px-4 py-3">
        <span
          className={cn(
            "flex size-9 shrink-0 items-center justify-center rounded-full",
            tone,
          )}
        >
          <Icon className="size-4" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm leading-tight font-semibold">
            {phaseTitle(phase, isOutbound)}
            {talkingSince !== null && (
              <span className="text-muted-foreground ml-2 font-normal">
                <CallTimer since={talkingSince} />
              </span>
            )}
          </p>
          <p className="text-muted-foreground truncate text-sm tabular-nums">
            {phone}
            {!isOutbound && hotline ? ` → hotline ${hotline}` : ""}
          </p>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-7 shrink-0"
          onClick={onDismiss}
        >
          <X className="size-4" />
          <span className="sr-only">{i18n("Đóng")}</span>
        </Button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-4">
        {isLoading && (
          <div className="space-y-3">
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        )}
        {context && <PopupBody context={context} />}
        {!context && !isLoading && message && (
          <p className="text-muted-foreground text-sm">{message}</p>
        )}
      </div>

      {context && (
        <PopupFooter
          context={context}
          sipCallId={sipCallId}
          isOutbound={isOutbound}
        />
      )}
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
      if (event.direction !== "inbound" && event.direction !== "outbound") return;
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

  // Softphone báo cả cuộc gọi vào và ra, dùng khi webhook chưa tới
  const isSdkCall = !!callSession.direction && callSession.status !== "idle";
  const sdkPhone = isSdkCall ? callSession.phoneNumber : "";

  useEffect(() => {
    if (!sdkPhone) setDismissedPhone(null);
  }, [sdkPhone]);

  const sipCallId = socketCall?.sip_call_id ?? null;
  const phoneLookup =
    !sipCallId && sdkPhone && sdkPhone !== dismissedPhone ? sdkPhone : null;

  const callContext = useCallContext(sipCallId, canView);
  const phoneContext = usePhoneContext(phoneLookup, canView);
  const query = sipCallId ? callContext : phoneContext;

  // Cho nút ở header biết có popup đang ẩn để báo người dùng
  const popupVisible = canView && !!(sipCallId || phoneLookup);
  useEffect(() => {
    useSoftphoneVisibility.getState().setPopupActive(popupVisible);
    return () => useSoftphoneVisibility.getState().setPopupActive(false);
  }, [popupVisible]);

  // Cuộc gọi mới chỉ báo qua tổng đài (softphone của người này không có phiên) thì popup phải
  // hiện dù lần trước đã ẩn. Có phiên softphone thì nút header đã lo việc này, và không được
  // hiện lại giữa chừng khi sự kiện của cùng cuộc gọi tới sau.
  const sdkActiveRef = useRef(isSdkCall);
  useEffect(() => {
    sdkActiveRef.current = isSdkCall;
  });
  useEffect(() => {
    if (sipCallId && !sdkActiveRef.current) {
      useSoftphoneVisibility.getState().showAll();
    }
  }, [sipCallId]);

  if (!canView || (!sipCallId && !phoneLookup)) return null;

  const context =
    query.data && query.data.status_code < 400 ? query.data.data : null;
  const phase: CallPhase =
    socketCall?.phase ??
    (callSession.status === "connected" ? "answered" : "ringing");
  const isOutbound = socketCall
    ? socketCall.direction === "outbound"
    : callSession.direction === "outbound";
  const resolvedSipCallId = sipCallId ?? context?.call?.sip_call_id ?? null;
  const talkingSince =
    phase === "answered"
      ? (callSession.connectedAt ?? context?.call?.answered_at ?? null)
      : null;

  const dismiss = () => {
    if (sipCallId) {
      dismissedCalls.current.add(sipCallId);
      setSocketCall(null);
    }
    setDismissedPhone(sdkPhone || null);
  };

  return (
    <CallPopupView
      phase={phase}
      isOutbound={isOutbound}
      phone={context?.phone_number ?? sdkPhone}
      hotline={context?.call?.hotline}
      talkingSince={talkingSince}
      context={context}
      isLoading={query.isLoading}
      message={query.data && !context ? query.data.message : undefined}
      sipCallId={resolvedSipCallId}
      onDismiss={dismiss}
    />
  );
}
