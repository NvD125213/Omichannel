"use client";


import { useLocale } from "@/contexts/locale-context";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { CustomerBrief } from "@/services/customer/crm-service";

export function CustomerCandidatesDialog({
  candidates,
  onClose,
  onSelect,
  isPending,
}: {
  candidates: CustomerBrief[];
  onClose: () => void;
  onSelect: (customerId: string) => void;
  isPending?: boolean;
}) {
  const { tx: i18n } = useLocale();
  return (
    <Dialog
      open={candidates.length > 0}
      onOpenChange={(open) => !open && onClose()}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{i18n("Chọn khách hàng")}</DialogTitle>
          <DialogDescription>
            {i18n("Có nhiều khách hàng trùng thông tin. Hãy chọn đúng khách để gắn.")}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-2">
          {candidates.map((customer) => (
            <Button
              key={customer.id}
              type="button"
              variant="outline"
              disabled={isPending}
              className="h-auto w-full flex-col items-start gap-0.5 py-2"
              onClick={() => onSelect(customer.id)}
            >
              <span className="font-medium">{customer.name}</span>
              <span className="text-muted-foreground text-xs">
                {[customer.phone, customer.email].filter(Boolean).join(" · ")}
              </span>
            </Button>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
