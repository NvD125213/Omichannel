"use client";


import { useLocale } from "@/contexts/locale-context";
import { useQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { usePlatformTenants } from "@/hooks/platform/use-platform";
import { platformService } from "@/services/platform/service";
import { convertDateTime } from "@/utils/convert-time";

const ALL_TENANTS = "__all__";
const PAGE_SIZE = 20;

export function ActivityLog() {
  const { tx: i18n } = useLocale();
  const [search, setSearch] = useState("");
  const [tenantId, setTenantId] = useState(ALL_TENANTS);
  const [page, setPage] = useState(1);
  const { data: tenants } = usePlatformTenants();
  const { data, isLoading } = useQuery({
    queryKey: ["platform-logs", search, tenantId, page],
    queryFn: () =>
      platformService.listLogs({
        page,
        page_size: PAGE_SIZE,
        search: search.trim() || undefined,
        tenant_id: tenantId === ALL_TENANTS ? undefined : tenantId,
      }),
    select: (res) => res.data,
  });
  const logs = data?.logs ?? [];

  return (
    <div className="space-y-6 px-4 py-4 lg:px-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          {i18n("Nhật ký hoạt động")}
        </h1>
        <p className="text-muted-foreground text-sm">
          {i18n("Các thao tác ghi dữ liệu, gồm cả lần vào xem tenant.")}
        </p>
      </div>

      <div className="flex flex-wrap gap-3">
        <div className="relative w-full max-w-sm">
          <Search className="text-muted-foreground absolute top-2.5 left-2.5 size-4" />
          <Input
            value={search}
            className="pl-8"
            placeholder={i18n("Tìm theo người dùng hoặc thao tác")}
            aria-label={i18n("Tìm nhật ký")}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
          />
        </div>
        <Select
          value={tenantId}
          onValueChange={(value) => {
            setTenantId(value);
            setPage(1);
          }}
        >
          <SelectTrigger className="w-56" aria-label={i18n("Doanh nghiệp")}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL_TENANTS}>{i18n("Tất cả doanh nghiệp")}</SelectItem>
            {(tenants?.items ?? []).map((tenant) => (
              <SelectItem key={tenant.id} value={tenant.id}>
                {tenant.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <Skeleton className="h-64 w-full" />
      ) : (
        <div className="overflow-x-auto rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{i18n("Thời gian")}</TableHead>
                <TableHead>{i18n("Người dùng")}</TableHead>
                <TableHead>{i18n("Thao tác")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {logs.map((log) => {
                const time = convertDateTime(log.create_time);
                return (
                  <TableRow key={log.id}>
                    <TableCell className="whitespace-nowrap">
                      {time.date} {time.time}
                    </TableCell>
                    <TableCell>{log.user_name}</TableCell>
                    <TableCell>{log.action}</TableCell>
                  </TableRow>
                );
              })}
              {logs.length === 0 && (
                <TableRow>
                  <TableCell
                    colSpan={3}
                    className="text-muted-foreground text-center"
                  >
                    {i18n("Không có nhật ký phù hợp")}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      )}

      <div className="flex justify-end gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={page === 1}
          onClick={() => setPage((value) => value - 1)}
        >
          {i18n("Trang trước")}
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={logs.length < PAGE_SIZE}
          onClick={() => setPage((value) => value + 1)}
        >
          Trang sau
        </Button>
      </div>
    </div>
  );
}
