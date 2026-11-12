"use client";

import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { QuickTicketDialog } from "@/features/tickets/ticket-list/components/quick-ticket-dialog";
import { useCreateTicketForCustomer } from "@/hooks/ticket/ticket-list/use-ticket-workflow";

/** Tạo ticket cho một khách hàng ngay từ hồ sơ của họ. */
export function CreateTicketForCustomerDialog({
  customerId,
  customerName,
  onClose,
}: {
  customerId: string;
  customerName: string;
  onClose: () => void;
}) {
  const router = useRouter();
  const createTicket = useCreateTicketForCustomer();

  return (
    <QuickTicketDialog
      heading="Tạo ticket cho khách hàng"
      hint={`Ticket được gắn với ${customerName}.`}
      defaultTitle={`Hỗ trợ ${customerName}`}
      pending={createTicket.isPending}
      onClose={onClose}
      onSubmit={(values) =>
        createTicket.mutate(
          { ...values, customer_id: customerId },
          {
            onSuccess: (response) => {
              if (response.status_code >= 400) return;
              const { id, code } = response.data;
              toast.success(`Đã tạo ticket ${code}`, {
                action: {
                  label: "Mở ticket",
                  onClick: () => router.push(`/tickets/${id}`),
                },
              });
              onClose();
            },
          },
        )
      }
    />
  );
}
