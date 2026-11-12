"use client";

import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useSoftphoneVisibility } from "@/components/softphone/softphone-visibility";
import { QuickTicketDialog } from "@/features/tickets/ticket-list/components/quick-ticket-dialog";
import { useCreateTicketFromCall } from "@/hooks/call-logs/use-call-logs";

export function CreateTicketFromCallDialog({
  sipCallId,
  phoneNumber,
  customerName,
  defaultDescription,
  onClose,
}: {
  sipCallId: string;
  phoneNumber: string;
  customerName?: string | null;
  defaultDescription?: string;
  onClose: () => void;
}) {
  const router = useRouter();
  const createTicket = useCreateTicketFromCall(sipCallId);

  return (
    <QuickTicketDialog
      heading="Tạo ticket từ cuộc gọi"
      hint="Ticket được gắn với cuộc gọi và khách hàng của cuộc gọi."
      defaultTitle={`Cuộc gọi từ ${customerName || phoneNumber}`}
      defaultDescription={defaultDescription}
      pending={createTicket.isPending}
      onClose={onClose}
      onSubmit={(values) =>
        createTicket.mutate(values, {
          onSuccess: (response) => {
            if (response.status_code >= 400) return;
            const { id, code } = response.data;
            toast.success(`Đã tạo ticket ${code}`, {
              action: {
                label: "Mở ticket",
                onClick: () => {
                  // Sang trang ticket thì webphone và popup tạm ẩn cho đỡ che
                  useSoftphoneVisibility.getState().hideAll();
                  router.push(`/tickets/${id}`);
                },
              },
            });
            onClose();
          },
        })
      }
    />
  );
}
