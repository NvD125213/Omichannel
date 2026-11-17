"use client";


import { useLocale } from "@/contexts/locale-context";
import { Combine } from "lucide-react";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useCustomerDuplicates,
  useMergeCustomers,
  useMergePreview,
} from "@/hooks/customer/use-customer-crm";
import type { DuplicateGroup } from "@/services/customer/crm-service";

const PAGE_SIZE = 10;
const MATCH_LABELS = { phone: "Số điện thoại", email: "Email" };

export function MergeConfirmDialog({
  targetId,
  sourceIds,
  onClose,
}: {
  targetId: string;
  sourceIds: string[];
  onClose: () => void;
}) {
  const { tx: i18n } = useLocale();
  const { data, isLoading } = useMergePreview(targetId, sourceIds);
  const merge = useMergeCustomers();
  const preview = data && data.status_code < 400 ? data.data : null;

  const submit = () =>
    merge.mutate(
      { targetId, sourceIds },
      {
        onSuccess: (res) => {
          if (res.status_code < 400) onClose();
        },
      },
    );

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{i18n("Xác nhận gộp khách hàng")}</DialogTitle>
          <DialogDescription>
            {i18n("Khách bị gộp sẽ ngừng hoạt động. Thao tác này không tự hoàn tác được.")}
          </DialogDescription>
        </DialogHeader>

        {isLoading && <Skeleton className="h-24 w-full" />}
        {data && !preview && (
          <p className="text-destructive text-sm">{data.message}</p>
        )}
        {preview && (
          <div className="max-h-80 space-y-3 overflow-auto text-sm">
            <p>
              {i18n("Giữ lại:")}{" "}
              <span className="font-medium">{preview.target.name}</span>
            </p>
            {preview.sources.map((source) => {
              const conflicts = Object.keys(source.custom_field_conflicts);
              const differences = Object.values(
                source.contact_differences,
              ).filter(Boolean);
              return (
                <div key={source.id} className="rounded-md border p-2">
                  <p className="font-medium">{source.name}</p>
                  <p className="text-muted-foreground">
                    {i18n("Chuyển")} {source.tickets} ticket, {source.calls} {i18n("cuộc gọi,")}{" "}
                    {source.notes} {i18n("ghi chú,")} {source.tags} tag
                  </p>
                  {conflicts.length > 0 && (
                    <p className="text-muted-foreground">
                      {i18n("Trường khác giá trị, giữ của khách giữ lại:")}{" "}
                      {conflicts.join(", ")}
                    </p>
                  )}
                  {differences.length > 0 && (
                    <p className="text-muted-foreground">
                      {i18n("Lưu thành liên hệ khác:")} {differences.join(", ")}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}

        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            {i18n("Hủy")}
          </Button>
          <Button
            type="button"
            variant="destructive"
            disabled={!preview || merge.isPending}
            onClick={submit}
          >
            {merge.isPending ? i18n("Đang gộp...") : i18n("Gộp khách hàng")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function DuplicateGroupCard({ group }: { group: DuplicateGroup }) {
  const { tx: i18n } = useLocale();
  const [targetId, setTargetId] = useState(group.customers[0].id);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const sourceIds = group.customers
    .map((customer) => customer.id)
    .filter((id) => id !== targetId);

  return (
    <div className="space-y-2 rounded-md border p-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex gap-1">
          {group.match_on.map((reason) => (
            <Badge key={reason} variant="secondary">
              {i18n("Trùng")} {i18n(MATCH_LABELS[reason])}
            </Badge>
          ))}
        </div>
        <Button size="sm" onClick={() => setIsConfirmOpen(true)}>
          {i18n("Gộp")}
        </Button>
      </div>
      <fieldset className="space-y-1">
        <legend className="text-muted-foreground text-xs">
          {i18n("Chọn khách hàng giữ lại")}
        </legend>
        {group.customers.map((customer) => (
          <label
            key={customer.id}
            className="flex cursor-pointer items-center gap-2 text-sm"
          >
            <input
              type="radio"
              checked={customer.id === targetId}
              onChange={() => setTargetId(customer.id)}
            />
            <span className="font-medium">{customer.name}</span>
            <span className="text-muted-foreground truncate">
              {[customer.phone, customer.email].filter(Boolean).join(" · ")}
            </span>
          </label>
        ))}
      </fieldset>
      {isConfirmOpen && (
        <MergeConfirmDialog
          targetId={targetId}
          sourceIds={sourceIds}
          onClose={() => setIsConfirmOpen(false)}
        />
      )}
    </div>
  );
}

export function CustomerDuplicatesDialog() {
  const { tx: i18n } = useLocale();
  const [open, setOpen] = useState(false);
  const [page, setPage] = useState(1);
  const { data, isLoading } = useCustomerDuplicates(
    { page, page_size: PAGE_SIZE },
    open,
  );
  const groups = data?.data?.items ?? [];
  const totalPages = data?.data?.pagination.total_pages ?? 1;

  return (
    <>
      <Button variant="outline" onClick={() => setOpen(true)}>
        <Combine className="size-4" />
        {i18n("Khách trùng")}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{i18n("Khách hàng trùng")}</DialogTitle>
            <DialogDescription>
              {i18n("Phát hiện theo số điện thoại và email đã chuẩn hóa.")}
            </DialogDescription>
          </DialogHeader>

          <div className="max-h-[60vh] space-y-3 overflow-auto">
            {isLoading && <Skeleton className="h-24 w-full" />}
            {!isLoading && groups.length === 0 && (
              <p className="text-muted-foreground py-8 text-center text-sm">
                {i18n("Không có khách hàng trùng.")}
              </p>
            )}
            {groups.map((group) => (
              <DuplicateGroupCard
                key={group.customers.map((customer) => customer.id).join(",")}
                group={group}
              />
            ))}
          </div>

          {totalPages > 1 && (
            <DialogFooter className="items-center sm:justify-between">
              <span className="text-muted-foreground text-sm">
                Trang {page}/{totalPages}
              </span>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage(page - 1)}
                >
                  {i18n("Trước")}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page >= totalPages}
                  onClick={() => setPage(page + 1)}
                >
                  Sau
                </Button>
              </div>
            </DialogFooter>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
