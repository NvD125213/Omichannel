"use client";


import { tr } from "@/lib/i18n/translate";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import {
  needsCustomerChoice,
  useConvertLead,
} from "@/hooks/customer/use-customer-crm";
import type {
  ConvertLeadRequest,
  CustomerBrief,
} from "@/services/customer/crm-service";
import { CustomerCandidatesDialog } from "../customer-candidates-dialog";

/** Chuyển lead, có khách trùng thì mở hộp chọn. */
export function useLeadConversion() {
  const router = useRouter();
  const convertLead = useConvertLead();
  const [pending, setPending] = useState<ConvertLeadRequest | null>(null);
  const [candidates, setCandidates] = useState<CustomerBrief[]>([]);

  const convert = (request: ConvertLeadRequest) =>
    convertLead.mutate(request, {
      onSuccess: (res) => {
        if (needsCustomerChoice(res)) {
          setPending(request);
          setCandidates(res.data.candidates ?? []);
          return;
        }
        setCandidates([]);
        const customerId = res.data?.customer_id;
        if (res.status_code < 400 && customerId) {
          toast("Mở hồ sơ khách hàng?", {
            action: {
              label: tr("Mở hồ sơ"),
              onClick: () => router.push(`/customers/${customerId}`),
            },
          });
        }
      },
    });

  const dialog = (
    <CustomerCandidatesDialog
      candidates={candidates}
      isPending={convertLead.isPending}
      onClose={() => setCandidates([])}
      onSelect={(customerId) => {
        if (pending) convert({ ...pending, customer_id: customerId });
      }}
    />
  );

  return { convert, dialog, isPending: convertLead.isPending };
}
