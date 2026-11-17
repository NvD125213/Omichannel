"use client";


import { useLocale } from "@/contexts/locale-context";
import { PhoneIncoming, PhoneOff, PhoneOutgoing } from "lucide-react";
import { EmptyData } from "@/components/empty-data";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useTicketCalls } from "@/hooks/ticket/ticket-list/use-ticket-workflow";
import type { CallLog } from "@/services/call-logs/service";
import { convertDateTime } from "@/utils/convert-time";

const STATUS_LABELS: Record<string, string> = {
  created: "Khởi tạo",
  ringing: "Đang đổ chuông",
  answered: "Đã nghe",
  ended: "Kết thúc",
  missed: "Nhỡ",
  busy: "Máy bận",
  no_answer: "Không nghe",
  failed: "Thất bại",
};

function formatDuration(seconds?: number | null) {
  const total = seconds ?? 0;
  const minutes = Math.floor(total / 60);
  return `${minutes}:${String(total % 60).padStart(2, "0")}`;
}

function CallRow({ call, ticketId }: { call: CallLog; ticketId: string }) {
  const { tx: i18n } = useLocale();
  const started = call.started_at ? convertDateTime(call.started_at) : null;
  const Icon = call.direction === "inbound" ? PhoneIncoming : PhoneOutgoing;

  return (
    <li className="flex flex-wrap items-center gap-3 rounded-md border px-3 py-2">
      <Icon className="text-muted-foreground size-4 shrink-0" />
      <div className="min-w-40 flex-1">
        <p className="text-sm font-medium">{call.phone_number}</p>
        <p className="text-muted-foreground text-xs">
          {started ? `${started.date} ${started.time}` : "—"}
          {call.username_action_call ? ` · ${call.username_action_call}` : ""}
        </p>
      </div>
      {call.ticket_id !== ticketId && (
        <Badge variant="outline">{i18n("Từ khách hàng")}</Badge>
      )}
      <Badge variant="secondary">
        {i18n(STATUS_LABELS[call.status ?? ""]) ?? call.status ?? "—"}
      </Badge>
      <span className="text-muted-foreground w-12 text-right text-xs tabular-nums">
        {formatDuration(call.billsec || call.duration)}
      </span>
      {call.recording_url && (
        <audio
          controls
          preload="none"
          src={call.recording_url}
          className="h-8 w-full max-w-72"
        />
      )}
    </li>
  );
}

export function TicketCallsPanel({ ticketId }: { ticketId: string }) {
  const { tx: i18n } = useLocale();
  const { data, isLoading } = useTicketCalls(ticketId, true);
  const calls = data?.items ?? [];

  if (isLoading) return <Skeleton className="h-40 w-full" />;
  if (calls.length === 0) {
    return (
      <EmptyData
        icon={PhoneOff}
        title={i18n("Chưa có cuộc gọi")}
        description={i18n("Cuộc gọi của ticket và của khách hàng trên ticket sẽ hiện ở đây.")}
        showButton={false}
        buttonText=""
        onButtonClick={() => null}
      />
    );
  }

  return (
    <ul className="space-y-2">
      {calls.map((call) => (
        <CallRow key={call.sip_call_id} call={call} ticketId={ticketId} />
      ))}
    </ul>
  );
}
