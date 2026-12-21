"use client";



import { textOrNode } from "@/lib/i18n/text-or-node";
import { useLocale } from "@/contexts/locale-context";
import {
  flexRender,
  getCoreRowModel,
  getFacetedRowModel,
  getFacetedUniqueValues,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type ColumnFiltersState,
  type Row,
  type SortingState,
  type VisibilityState,
} from "@tanstack/react-table";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  EllipsisVertical,
  Pencil,
  Phone,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { EmptyData } from "@/components/empty-data";
import { IconMoodEmpty } from "@tabler/icons-react";
import {
  NumberParam,
  StringParam,
  useQueryParam,
  withDefault,
} from "use-query-params";
import type { Customer } from "@/services/customer/service";
import type { ObjectSchemaField } from "@/services/object-schema/service";
import { formatObjectFieldValue } from "./object-field-input";
import { CustomerDataPagination } from "./customer-pagination";
import { CustomerDataToolbar } from "./customer-data-toolbar";
import { convertDateTime } from "@/utils/convert-time";
import { useCGVCallSDK } from "@/components/cgv-call-sdk-provider";
import { useMe } from "@/hooks/user/use-me";
import {
  ZccCallButton,
  ZccScope,
} from "@/features/zalo-zbs/components/zcc-call-button";

interface CustomerDataTableProps {
  customers: Customer[];
  onDeleteCustomer: (id: string) => void;
  onEditCustomer: (customer: Customer) => void;
  pagination?: {
    total: number;
    page: number;
    page_size: number;
    total_pages: number;
  };
  isLoading?: boolean;
  listFields?: ObjectSchemaField[];
  columnVisibility?: VisibilityState;
  onColumnVisibilityChange?: (visibility: VisibilityState) => void;
}

export function CustomerDataTable({
  customers,
  onDeleteCustomer,
  onEditCustomer,
  pagination,
  isLoading,
  listFields = [],
  columnVisibility: externalColumnVisibility,
  onColumnVisibilityChange,
}: CustomerDataTableProps) {
  const { tx: i18n } = useLocale();
  const [page, setPage] = useQueryParam("page", withDefault(NumberParam, 1));
  const [pageSize, setPageSize] = useQueryParam(
    "page_size",
    withDefault(NumberParam, 10),
  );
  const [search, setSearch] = useQueryParam("search", StringParam);
  const [sortBy, setSortBy] = useQueryParam("sort_by", StringParam);
  const [sortOrder, setSortOrder] = useQueryParam("sort_order", StringParam);

  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  const [internalColumnVisibility, setInternalColumnVisibility] =
    useState<VisibilityState>({});
  const [rowSelection, setRowSelection] = useState({});

  const columnVisibility = externalColumnVisibility ?? internalColumnVisibility;
  const setColumnVisibility = (
    updater: VisibilityState | ((prev: VisibilityState) => VisibilityState),
  ) => {
    const newVisibility =
      typeof updater === "function" ? updater(columnVisibility) : updater;
    if (onColumnVisibilityChange) {
      onColumnVisibilityChange(newVisibility);
    } else {
      setInternalColumnVisibility(newVisibility);
    }
  };

  useEffect(() => {
    if (sortBy && sortOrder) {
      setSorting([{ id: sortBy, desc: sortOrder === "desc" }]);
    } else {
      setSorting([]);
    }
  }, [sortBy, sortOrder]);

  const handleSortingChange = (
    updaterOrValue: SortingState | ((old: SortingState) => SortingState),
  ) => {
    const newSorting =
      typeof updaterOrValue === "function"
        ? updaterOrValue(sorting)
        : updaterOrValue;
    setSorting(newSorting);

    if (newSorting.length > 0) {
      const sort = newSorting[0];
      setSortBy(sort.id);
      setSortOrder(sort.desc ? "desc" : "asc");
    } else {
      setSortBy(undefined);
      setSortOrder(undefined);
    }
  };

  const getStatusColor = (isActive: boolean) => {
    return isActive
      ? "text-green-600 bg-green-50 dark:text-green-400 dark:bg-green-900/20"
      : "text-red-600 bg-red-50 dark:text-red-400 dark:bg-red-900/20";
  };
  const { makeCall, ready } = useCGVCallSDK();
  const { data: currentUser } = useMe();

  const onOpenCallDialog = (customer: Customer) => {
    const phone = customer.phone?.trim();
    if (!phone || !ready) return;
    makeCall(phone, {
      customer_id: customer.id,
      tenant_id: customer.tenant_id,
      user_id: currentUser?.id ?? null,
      display_name: customer.name,
    });
  };

  const columns: ColumnDef<Customer>[] = [
    {
      id: "select",
      header: ({ table }) => (
        <div className="flex items-center justify-center px-2">
          <Checkbox
            checked={
              table.getIsAllPageRowsSelected() ||
              (table.getIsSomePageRowsSelected() && "indeterminate")
            }
            onCheckedChange={(value) =>
              table.toggleAllPageRowsSelected(!!value)
            }
            aria-label="Select all"
          />
        </div>
      ),
      cell: ({ row }) => (
        <div className="flex items-center justify-center px-2">
          <Checkbox
            checked={row.getIsSelected()}
            onCheckedChange={(value) => row.toggleSelected(!!value)}
            aria-label="Select row"
          />
        </div>
      ),
      enableSorting: false,
      enableHiding: false,
      size: 50,
    },
    {
      accessorKey: "name",
      header: ({ column }) => (
        <Button
          variant="ghost"
          className="-ml-4 h-8 data-[state=open]:bg-accent"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        >
          {i18n("Thông tin khách hàng")}
          {column.getIsSorted() === "asc" ? (
            <ArrowUp className="ml-2 h-4 w-4" />
          ) : column.getIsSorted() === "desc" ? (
            <ArrowDown className="ml-2 h-4 w-4" />
          ) : (
            <ArrowUpDown className="ml-2 h-4 w-4" />
          )}
        </Button>
      ),
      cell: ({ row }) => {
        const customer = row.original;
        return (
          <div className="flex flex-col">
            <Link
              href={`/customers/${customer.id}`}
              className="font-medium hover:underline"
            >
              {customer.name}
            </Link>
            <span className="text-sm text-muted-foreground">
              {customer.email}
            </span>
            {/* Điện thoại: cột "Số điện thoại" nằm ngoài màn hình nên hiện luôn số dưới tên khách */}
            {customer.phone && (
              <span className="text-sm text-muted-foreground sm:hidden">
                {customer.phone}
              </span>
            )}
          </div>
        );
      },
    },
    {
      accessorKey: "phone",
      header: ({ column }) => (
        <Button
          variant="ghost"
          className="-ml-4 h-8 data-[state=open]:bg-accent"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        >
          {i18n("Số điện thoại")}
          {column.getIsSorted() === "asc" ? (
            <ArrowUp className="ml-2 h-4 w-4" />
          ) : column.getIsSorted() === "desc" ? (
            <ArrowDown className="ml-2 h-4 w-4" />
          ) : (
            <ArrowUpDown className="ml-2 h-4 w-4" />
          )}
        </Button>
      ),
      cell: ({ row }) => <span className="text-sm">{row.original.phone}</span>,
    },
    ...listFields.map(
      (field): ColumnDef<Customer> => ({
        id: `cf_${field.key}`,
        header: field.label,
        enableSorting: false,
        cell: ({ row }) => (
          <span className="text-sm">
            {formatObjectFieldValue(
              field,
              row.original.custom_fields?.[field.key],
            )}
          </span>
        ),
      }),
    ),
    {
      accessorKey: "tags",
      header: "Tag",
      enableSorting: false,
      cell: ({ row }) => {
        const tags = (row.original as Customer & { tags?: any[] }).tags ?? [];

        if (!tags.length) {
          return (
            <span className="text-xs text-muted-foreground italic">
              {i18n("Không có tag")}
            </span>
          );
        }

        return (
          <div className="flex flex-wrap gap-1.5">
            {tags.map((tag) => (
              <Badge
                key={tag.id}
                variant="secondary"
                style={
                  tag.color
                    ? {
                        backgroundColor: tag.color,
                        borderColor: tag.color,
                        color: "#ffffff",
                      }
                    : undefined
                }
                className="text-[11px] font-medium"
              >
                {tag.name}
              </Badge>
            ))}
          </div>
        );
      },
    },
    {
      accessorKey: "created_at",
      header: ({ column }) => (
        <Button
          variant="ghost"
          className="-ml-4 h-8 data-[state=open]:bg-accent"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        >
          {i18n("Ngày tạo")}
          {column.getIsSorted() === "asc" ? (
            <ArrowUp className="ml-2 h-4 w-4" />
          ) : column.getIsSorted() === "desc" ? (
            <ArrowDown className="ml-2 h-4 w-4" />
          ) : (
            <ArrowUpDown className="ml-2 h-4 w-4" />
          )}
        </Button>
      ),
      cell: ({ row }) => {
        const createdAt = row.original.created_at;
        if (!createdAt) return <span className="text-muted-foreground">-</span>;
        const { date, time } = convertDateTime(createdAt);
        return (
          <div className="flex flex-col text-sm">
            <span>{date}</span>
            <span className="text-muted-foreground text-xs">{time}</span>
          </div>
        );
      },
    },
    {
      accessorKey: "is_active",
      header: ({ column }) => (
        <Button
          variant="ghost"
          className="-ml-4 h-8 data-[state=open]:bg-accent"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        >
          {i18n("Trạng thái")}
          {column.getIsSorted() === "asc" ? (
            <ArrowUp className="ml-2 h-4 w-4" />
          ) : column.getIsSorted() === "desc" ? (
            <ArrowDown className="ml-2 h-4 w-4" />
          ) : (
            <ArrowUpDown className="ml-2 h-4 w-4" />
          )}
        </Button>
      ),
      cell: ({ row }) => {
        const isActive = row.original.is_active;
        return (
          <span
            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${getStatusColor(
              isActive,
            )}`}
          >
            {isActive ? i18n("Hoạt động") : i18n("Không hoạt động")}
          </span>
        );
      },
    },
    {
      id: "actions",
      enableSorting: false,
      header: "Hành động",
      cell: ({ row }) => {
        const customer = row.original;
        return (
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 cursor-pointer"
              onClick={() => onEditCustomer(customer)}
            >
              <Pencil className="size-4" />
              <span className="sr-only">{i18n("Sửa")}</span>
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 cursor-pointer"
              disabled={!customer.phone?.trim() || !ready}
              onClick={() => onOpenCallDialog(customer)}
              title={
                !customer.phone?.trim()
                  ? i18n("Chưa có số điện thoại")
                  : !ready
                    ? i18n("Web call chưa sẵn sàng")
                    : i18n("Liên hệ")
              }
            >
              <Phone className="size-4" />
              <span className="sr-only">{i18n("Liên hệ")}</span>
            </Button>
            <ZccCallButton
              phone={customer.phone}
              customerId={customer.id}
              displayName={customer.name}
              size="icon"
            />
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 cursor-pointer"
                >
                  <EllipsisVertical className="size-4" />
                  <span className="sr-only">{i18n("Hành động")}</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem
                  variant="destructive"
                  className="cursor-pointer"
                  onClick={() => onDeleteCustomer(customer.id)}
                >
                  <Trash2 className="size-4" />
                  {i18n("Xóa")}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        );
      },
    },
  ];

  /* eslint-disable-next-line */
  const table = useReactTable({
    data: customers,
    columns,
    state: {
      sorting,
      columnVisibility,
      rowSelection,
      columnFilters,
    },
    enableRowSelection: true,
    onRowSelectionChange: setRowSelection,
    onSortingChange: handleSortingChange,
    onColumnFiltersChange: setColumnFilters,
    onColumnVisibilityChange: setColumnVisibility,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFacetedRowModel: getFacetedRowModel(),
    getFacetedUniqueValues: getFacetedUniqueValues(),
    getPaginationRowModel: getPaginationRowModel(),
  });

  return (
    <ZccScope phones={customers.map((customer) => customer.phone)}>
      <div className="space-y-4">
        <CustomerDataToolbar
          table={table}
          search={search}
          onSearchChange={(value) => setSearch(value ?? undefined)}
        />
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              {table.getHeaderGroups().map((headerGroup) => (
                <TableRow key={headerGroup.id}>
                  {headerGroup.headers.map((header) => (
                    <TableHead key={header.id} colSpan={header.colSpan}>
                      {header.isPlaceholder
                        ? null
                        : textOrNode(flexRender(
                            header.column.columnDef.header,
                            header.getContext(),
                          ), i18n)}
                    </TableHead>
                  ))}
                </TableRow>
              ))}
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 5 }).map((_, index) => (
                  <TableRow key={index}>
                    {columns.map((column, cellIndex) => (
                      <TableCell key={cellIndex}>
                        <Skeleton className="h-6 w-full" />
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              ) : table.getRowModel().rows?.length ? (
                table.getRowModel().rows.map((row: Row<Customer>) => (
                  <TableRow
                    key={row.id}
                    data-state={row.getIsSelected() && "selected"}
                  >
                    {row.getVisibleCells().map((cell) => (
                      <TableCell key={cell.id}>
                        {flexRender(
                          cell.column.columnDef.cell,
                          cell.getContext(),
                        )}
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell
                    colSpan={columns.length}
                    className="h-24 text-center"
                  >
                    <EmptyData
                      icon={IconMoodEmpty}
                      title={i18n("Dữ liệu khách hàng trống.")}
                      description={i18n("Hãy thử thêm mới khách hàng hoặc thay đổi thông tin tìm kiếm.")}
                      showButton={false}
                      buttonText=""
                      onButtonClick={() => null}
                    />
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
        <CustomerDataPagination
          table={table}
          pagination={pagination}
          currentPage={page}
          currentPageSize={pageSize}
          onPageChange={setPage}
          onPageSizeChange={setPageSize}
        />
      </div>
    </ZccScope>
  );
}
