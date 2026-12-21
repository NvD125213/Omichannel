"use client";


import { useLocale } from "@/contexts/locale-context";
import { Download, X } from "lucide-react";
import { useEffect, useMemo } from "react";
import debounce from "lodash/debounce";
import { Button } from "@/components/ui/button";
import type { Table } from "@tanstack/react-table";
import { PERMISSIONS } from "@/constants/permission";
import { useAuth } from "@/contexts/auth-context";
import { useExportCustomers } from "@/hooks/customer/use-customer-crm";
import { CustomerFormDialog } from "./customer-data-form";
import { CustomerDuplicatesDialog } from "./customer-duplicates-dialog";
import { CustomerImportDialog } from "./customer-import-dialog";

interface CustomerDataTableToolbarProps<TData> {
  table: Table<TData>;
  search?: string | null;
  onSearchChange?: (value: string | null | undefined) => void;
  title?: string;
  description?: string;
}

export function CustomerDataToolbar<TData>({
  table,
  search = "",
  onSearchChange,
  title = "Danh sách khách hàng",
  description,
}: CustomerDataTableToolbarProps<TData>) {
  const { tx: i18n } = useLocale();
  const isFiltered = table.getState().columnFilters.length > 0;
  const { hasPermission } = useAuth();
  const exportCustomers = useExportCustomers();
  const canCreate = hasPermission(PERMISSIONS.CREATE_CUSTOMER);
  const canMerge = hasPermission(PERMISSIONS.DELETE_CUSTOMER);

  // Gửi giá trị search lên cha với debounce giống toolbar người dùng
  const debouncedSearch = useMemo(
    () =>
      debounce((value: string | null) => {
        onSearchChange?.(value || undefined);
      }, 500),
    [onSearchChange],
  );

  useEffect(() => {
    debouncedSearch(search ?? "");
  }, [search, debouncedSearch]);

  return (
    <div className="space-y-4">
      {/* Title Section */}
      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">{i18n(title)}</h2>
          {description && (
            <p className="text-sm text-muted-foreground">{i18n(description)}</p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {canMerge && <CustomerDuplicatesDialog />}
          {canCreate && <CustomerImportDialog />}
          <Button
            variant="outline"
            disabled={exportCustomers.isPending}
            onClick={() =>
              exportCustomers.mutate({ search: search || undefined })
            }
          >
            <Download className="size-4" />
            {exportCustomers.isPending ? i18n("Đang xuất...") : i18n("Xuất Excel")}
          </Button>
          <CustomerFormDialog />
        </div>
      </div>

      {/* Filters Section */}
      {isFiltered && (
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="ghost"
            onClick={() => table.resetColumnFilters()}
            className="h-8 cursor-pointer px-3"
          >
            Reset
            <X className="ml-1 size-4" />
          </Button>
        </div>
      )}
    </div>
  );
}
