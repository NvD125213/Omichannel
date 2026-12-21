"use client";



import { asText } from "@/lib/i18n/translate";
import { useLocale } from "@/contexts/locale-context";
import { Pencil, Plus, Timer, Trash2 } from "lucide-react";
import { useState } from "react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { EmptyData } from "@/components/empty-data";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { PERMISSIONS } from "@/constants/permission";
import { useAuth } from "@/contexts/auth-context";
import {
  useDeleteSla,
  useGetSlas,
  useUpdateSla,
} from "@/hooks/ticket/ticket-slas/use-ticket-sla";
import type { Sla } from "@/services/ticket/ticket-slas/services";
import { SLA_PRIORITIES, SlaFormDialog } from "./sla-form-dialog";

const PAGE_SIZE = 20;

function formatMinutes(total: number) {
  const days = Math.floor(total / 1440);
  const hours = Math.floor((total % 1440) / 60);
  const minutes = total % 60;
  const parts = [
    days && `${days} ngày`,
    hours && `${hours} giờ`,
    minutes && `${minutes} phút`,
  ].filter(Boolean);
  return parts.join(" ");
}

function priorityLabel(priority: string) {
  return (
    SLA_PRIORITIES.find((item) => item.value === priority)?.label ?? priority
  );
}

export function SlaList() {
  const { tx: i18n } = useLocale();
  const { hasPermission } = useAuth();
  const canCreate = hasPermission(PERMISSIONS.MANAGE_TICKET_SLAS);
  const canEdit = hasPermission(PERMISSIONS.MANAGE_TICKET_SLAS);
  const canDelete = hasPermission(PERMISSIONS.MANAGE_TICKET_SLAS);

  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Sla | null>(null);
  const [deleting, setDeleting] = useState<Sla | null>(null);

  const { data, isLoading } = useGetSlas({
    page,
    page_size: PAGE_SIZE,
    search: search.trim() || undefined,
    sort_by: "priority",
    sort_order: "asc",
  });
  const updateSla = useUpdateSla();
  const deleteSla = useDeleteSla();

  const slas = data?.data?.slas ?? [];
  const totalPages = data?.data?.pagination?.total_pages ?? 1;

  const openForm = (sla: Sla | null) => {
    setEditing(sla);
    setFormOpen(true);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <Input
          className="sm:max-w-xs"
          placeholder={i18n("Tìm theo tên hoặc mô tả...")}
          value={search}
          onChange={(event) => {
            setSearch(event.target.value);
            setPage(1);
          }}
        />
        {canCreate && (
          <Button size="sm" onClick={() => openForm(null)}>
            <Plus className="size-4" />
            {i18n("Thêm SLA")}
          </Button>
        )}
      </div>

      {isLoading ? (
        <Skeleton className="h-48 w-full" />
      ) : slas.length === 0 ? (
        <EmptyData
          icon={Timer}
          title={i18n("Chưa có SLA")}
          description={i18n("Tạo SLA để ticket có hạn phản hồi và hạn xử lý.")}
          showButton={false}
        />
      ) : (
        <div className="overflow-x-auto rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{i18n("Tên")}</TableHead>
                <TableHead>{i18n("Ưu tiên")}</TableHead>
                <TableHead>{i18n("Phản hồi")}</TableHead>
                <TableHead>{i18n("Xử lý")}</TableHead>
                <TableHead>{i18n("Tính giờ")}</TableHead>
                <TableHead>{i18n("Áp dụng")}</TableHead>
                <TableHead className="w-24" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {slas.map((sla) => (
                <TableRow key={sla.id}>
                  <TableCell>
                    <p className="font-medium">{sla.name}</p>
                    {sla.description && (
                      <p className="text-muted-foreground max-w-xs truncate text-xs">
                        {sla.description}
                      </p>
                    )}
                  </TableCell>
                  <TableCell>
                    <Badge variant="secondary">
                      {priorityLabel(sla.priority)}
                    </Badge>
                  </TableCell>
                  <TableCell>{formatMinutes(sla.response_time)}</TableCell>
                  <TableCell>{formatMinutes(sla.resolution_time)}</TableCell>
                  <TableCell className="text-sm">
                    {sla.use_business_hours
                      ? `${sla.work_start} - ${sla.work_end}`
                      : "24/7"}
                  </TableCell>
                  <TableCell>
                    <Switch
                      checked={sla.is_active}
                      disabled={!canEdit || updateSla.isPending}
                      aria-label={i18n("Áp dụng {name}", { name: asText(sla.name) })}
                      onCheckedChange={(is_active) =>
                        updateSla.mutate({
                          id: sla.id,
                          payload: { is_active },
                        })
                      }
                    />
                  </TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-1">
                      {canEdit && (
                        <Button
                          size="icon"
                          variant="ghost"
                          className="size-8"
                          aria-label={i18n("Sửa {name}", { name: asText(sla.name) })}
                          onClick={() => openForm(sla)}
                        >
                          <Pencil className="size-4" />
                        </Button>
                      )}
                      {canDelete && (
                        <Button
                          size="icon"
                          variant="ghost"
                          className="size-8"
                          aria-label={i18n("Xóa {name}", { name: asText(sla.name) })}
                          onClick={() => setDeleting(sla)}
                        >
                          <Trash2 className="size-4" />
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-end gap-2 text-sm">
          <Button
            size="sm"
            variant="outline"
            disabled={page <= 1}
            onClick={() => setPage(page - 1)}
          >
            {i18n("Trước")}
          </Button>
          <span className="text-muted-foreground">
            Trang {page}/{totalPages}
          </span>
          <Button
            size="sm"
            variant="outline"
            disabled={page >= totalPages}
            onClick={() => setPage(page + 1)}
          >
            Sau
          </Button>
        </div>
      )}

      <SlaFormDialog open={formOpen} onOpenChange={setFormOpen} sla={editing} />

      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={i18n("Xóa SLA")}
        description={
          <span>
            {i18n("Xóa")} <span className="font-semibold">{deleting?.name}</span>{i18n("? SLA đang được ticket hoặc mẫu dùng thì chỉ tắt được, không xóa được.")}
          </span>
        }
        confirmText={i18n("Xóa")}
        cancelText={i18n("Hủy")}
        confirmVariant="destructive"
        onConfirm={async () => {
          if (deleting) await deleteSla.mutateAsync(deleting.id);
          setDeleting(null);
        }}
      />
    </div>
  );
}
