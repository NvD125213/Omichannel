"use client";


import { useLocale } from "@/contexts/locale-context";
import { Eye, Search } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { TenantFormDialog } from "@/features/tenants/components/tenant-form-modal";
import {
  useEnterTenantView,
  usePlatformTenants,
} from "@/hooks/platform/use-platform";

function Metric({ label, value }: { label: string; value: number }) {
  const { tx: i18n } = useLocale();
  return (
    <div className="rounded-lg border p-4">
      <p className="text-muted-foreground text-xs">{i18n(label)}</p>
      <p className="text-2xl font-semibold tabular-nums">{value}</p>
    </div>
  );
}

export function TenantOverview() {
  const { tx: i18n } = useLocale();
  const { data, isLoading } = usePlatformTenants();
  const enterView = useEnterTenantView();
  const [search, setSearch] = useState("");

  const tenants = useMemo(() => {
    const term = search.trim().toLowerCase();
    const items = data?.items ?? [];
    return term
      ? items.filter((tenant) => tenant.name.toLowerCase().includes(term))
      : items;
  }, [data, search]);

  return (
    <div className="space-y-6 px-4 py-4 lg:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Super Admin</h1>
          <p className="text-muted-foreground text-sm">
            {i18n("Quản lý, cấu hình và chuyển sang xem từng doanh nghiệp.")}
          </p>
        </div>
        <TenantFormDialog />
      </div>

      {isLoading || !data ? (
        <Skeleton className="h-24 w-full" />
      ) : (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
          <Metric
            label={i18n("Doanh nghiệp hoạt động")}
            value={data.totals.active_tenants}
          />
          <Metric label={i18n("Người dùng")} value={data.totals.users} />
          <Metric label={i18n("Khách hàng")} value={data.totals.customers} />
          <Metric label={i18n("Ticket đang mở")} value={data.totals.open_tickets} />
          <Metric label={i18n("Cuộc gọi 30 ngày")} value={data.totals.calls_30d} />
        </div>
      )}

      <div className="relative max-w-sm">
        <Search className="text-muted-foreground absolute top-2.5 left-2.5 size-4" />
        <Input
          value={search}
          className="pl-8"
          placeholder={i18n("Tìm doanh nghiệp")}
          aria-label={i18n("Tìm doanh nghiệp")}
          onChange={(event) => setSearch(event.target.value)}
        />
      </div>

      <div className="overflow-x-auto rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{i18n("Doanh nghiệp")}</TableHead>
              <TableHead>{i18n("Trạng thái")}</TableHead>
              <TableHead>Messaging</TableHead>
              <TableHead className="text-right">{i18n("Người dùng")}</TableHead>
              <TableHead className="text-right">{i18n("Khách hàng")}</TableHead>
              <TableHead className="text-right">{i18n("Ticket mở")}</TableHead>
              <TableHead className="text-right">{i18n("Cuộc gọi 30 ngày")}</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {tenants.map((tenant) => (
              <TableRow key={tenant.id}>
                <TableCell className="font-medium">
                  <Link
                    href={`/admin/tenants/${tenant.id}`}
                    className="hover:underline"
                  >
                    {tenant.name}
                  </Link>
                </TableCell>
                <TableCell>
                  <Badge
                    variant={tenant.is_active === 1 ? "secondary" : "outline"}
                  >
                    {tenant.is_active === 1 ? i18n("Hoạt động") : i18n("Tạm ngưng")}
                  </Badge>
                </TableCell>
                <TableCell>
                  {tenant.messaging_account_id
                    ? `#${tenant.messaging_account_id}`
                    : i18n("Chưa có")}
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {tenant.stats.users}
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {tenant.stats.customers}
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {tenant.stats.open_tickets}
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {tenant.stats.calls_30d}
                </TableCell>
                <TableCell className="text-right">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={enterView.isPending}
                    onClick={() =>
                      enterView.mutate({ id: tenant.id, name: tenant.name })
                    }
                  >
                    <Eye className="size-4" />
                    Xem
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
