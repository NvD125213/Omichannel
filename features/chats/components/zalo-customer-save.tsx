"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Combine, Loader2, UserCheck, UserPlus } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { PERMISSIONS } from "@/constants/permission";
import { useAuth } from "@/contexts/auth-context";
import { useLocale } from "@/contexts/locale-context";
import { MergeConfirmDialog } from "@/features/customers/components/customer-duplicates-dialog";
import { cn } from "@/lib/utils";
import {
  saveZaloInfoToCustomer,
  type ZaloCustomerBrief,
  type ZaloCustomerPlan,
  type ZaloMergeSuggestion,
} from "@/services/chatwoot/zalo-oa";

function CustomerLine({ customer, tag }: { customer: ZaloCustomerBrief; tag?: string }) {
  const { tx: i18n } = useLocale();
  return (
    <span className="flex min-w-0 flex-wrap items-baseline gap-x-2">
      <Link
        href={`/customers/${customer.id}`}
        target="_blank"
        className="truncate font-medium hover:underline"
      >
        {customer.name}
      </Link>
      <span className="text-muted-foreground text-xs tabular-nums">
        {customer.phone || i18n("chưa có SĐT")}
      </span>
      {tag ? <span className="text-muted-foreground text-xs">· {i18n(tag)}</span> : null}
    </span>
  );
}

/**
 * Lưu thông tin khách đã chia sẻ qua Zalo vào khách hàng. Server quyết định khách nào (đang nối, cùng SĐT, hay tạo
 * mới) và đọc lại thông tin từ Zalo; ở đây chỉ chọn khi có nhiều khách cùng SĐT và mở hộp thoại gộp khi cần.
 */
export function ZaloCustomerSave({
  plan,
  tenantId,
  conversationId,
}: {
  plan: ZaloCustomerPlan;
  tenantId: string;
  conversationId: number;
}) {
  const { tx: i18n } = useLocale();
  const { hasPermission } = useAuth();
  const queryClient = useQueryClient();
  const canCreate = hasPermission(PERMISSIONS.CREATE_CUSTOMER);
  const canEdit = hasPermission(PERMISSIONS.EDIT_CUSTOMER);
  const canMerge = hasPermission(PERMISSIONS.DELETE_CUSTOMER);
  const [chosen, setChosen] = useState<string>(plan.matches[0]?.id ?? "");
  const [merge, setMerge] = useState<ZaloMergeSuggestion | null>(null);

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ["zalo-conversation-info", tenantId, conversationId] });
    queryClient.invalidateQueries({ queryKey: ["customer-profile"] });
    queryClient.invalidateQueries({ queryKey: ["customers"] });
    // Bảng khách hàng bên phải khung chat
    queryClient.invalidateQueries({ queryKey: ["conversation-customer"] });
  };

  const save = useMutation({
    mutationFn: (customerId?: string) => saveZaloInfoToCustomer(tenantId, conversationId, customerId),
    onSuccess: (res) => {
      if (res.status_code >= 400) {
        toast.error(i18n(res.message));
        return;
      }
      toast.success(i18n(res.message));
      refresh();
    },
    onError: () => toast.error(i18n("Chưa lưu được. Bạn thử lại nhé.")),
  });

  const status = plan.status;
  const willCreate = status === "new";
  const allowed = willCreate ? canCreate : canEdit;
  const actionable = ["new", "match", "linked", "conflict", "ambiguous"].includes(status);

  return (
    <div className="space-y-2 rounded-lg border border-dashed p-3">
      <p className="text-muted-foreground text-xs font-medium">{i18n("Lưu vào khách hàng")}</p>
      <p className={cn("text-sm", !actionable && "text-muted-foreground")}>{i18n(plan.status_text)}</p>

      {plan.linked ? (
        <div className="text-sm">
          <CustomerLine customer={plan.linked} tag="đang nối với hội thoại" />
        </div>
      ) : null}

      {status === "ambiguous" ? (
        <div className="space-y-1" role="radiogroup" aria-label={i18n("Chọn khách hàng")}>
          {plan.matches.map((match) => (
            <label key={match.id} className="flex cursor-pointer items-center gap-2 text-sm">
              <input
                type="radio"
                name="zalo-customer"
                className="accent-primary"
                checked={chosen === match.id}
                onChange={() => setChosen(match.id)}
              />
              <CustomerLine customer={match} />
            </label>
          ))}
        </div>
      ) : plan.matches.length > 0 && status !== "hidden" ? (
        <div className="space-y-1 text-sm">
          {plan.matches.map((match) => (
            <CustomerLine key={match.id} customer={match} tag="cùng số điện thoại" />
          ))}
        </div>
      ) : null}

      {actionable ? (
        <div className="flex flex-wrap gap-2 pt-1">
          <Button
            size="sm"
            variant={plan.merge_suggestion ? "outline" : "default"}
            disabled={!allowed || save.isPending || (status === "ambiguous" && !chosen)}
            title={allowed ? undefined : i18n("Bạn chưa có quyền này")}
            onClick={() => save.mutate(status === "ambiguous" ? chosen : undefined)}
          >
            {save.isPending ? (
              <Loader2 className="size-4 animate-spin" aria-hidden />
            ) : willCreate ? (
              <UserPlus className="size-4" aria-hidden />
            ) : (
              <UserCheck className="size-4" aria-hidden />
            )}
            {willCreate
              ? i18n("Tạo khách hàng")
              : status === "match"
                ? i18n("Nối và lưu")
                : status === "ambiguous"
                  ? i18n("Lưu vào khách đã chọn")
                  : i18n("Lưu vào khách đang nối")}
          </Button>
          {plan.merge_suggestion && canMerge ? (
            <Button size="sm" onClick={() => setMerge(plan.merge_suggestion)}>
              <Combine className="size-4" aria-hidden />
              {i18n("Gộp vào {name}", { name: plan.merge_suggestion.target.name })}
            </Button>
          ) : null}
        </div>
      ) : null}

      {plan.merge_suggestion ? (
        <p className="text-muted-foreground text-xs">
          {canMerge
            ? i18n("Gộp chuyển ticket, cuộc gọi, ghi chú và hội thoại của khách đang nối sang khách có số điện thoại này.")
            : i18n("Cần quyền xóa khách hàng để gộp. Nhờ quản trị viên gộp hai hồ sơ này.")}
        </p>
      ) : null}

      {merge ? (
        <MergeConfirmDialog
          targetId={merge.target.id}
          sourceIds={[merge.source.id]}
          onClose={() => {
            setMerge(null);
            refresh();
          }}
        />
      ) : null}
    </div>
  );
}
