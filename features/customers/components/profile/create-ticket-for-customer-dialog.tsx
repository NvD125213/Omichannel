"use client";



import { asText } from "@/lib/i18n/translate";
import { useLocale } from "@/contexts/locale-context";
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
  const { tx: i18n } = useLocale();
  const router = useRouter();
  const createTicket = useCreateTicketForCustomer();

  return (
    <QuickTicketDialog
      heading={i18n("Tạo ticket cho khách hàng")}
      hint={i18n("Ticket được gắn với {customerName}.", { customerName: asText(customerName) })}
      defaultTitle={i18n("Hỗ trợ {customerName}", { customerName: asText(customerName) })}
      pending={createTicket.isPending}
      onClose={onClose}
      onSubmit={(values) =>
        createTicket.mutate(
          { ...values, customer_id: customerId },
          {
            onSuccess: (response) => {
              if (response.status_code >= 400) return;
              const { id, code } = response.data;
              toast.success(i18n("Đã tạo ticket {code}", { code: asText(code) }), {
                action: {
                  label: i18n("Mở ticket"),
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
