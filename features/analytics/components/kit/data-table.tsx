"use client";


import { useLocale } from "@/contexts/locale-context";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";

export interface Column<T> {
  key: string;
  label: ReactNode;
  align?: "left" | "right";
  /** Có `sortValue` thì cột bấm để sắp xếp được */
  sortValue?: (row: T) => number | string | null;
  render: (row: T) => ReactNode;
  className?: string;
  /** Các cột liền nhau cùng nhóm được gộp dưới một tiêu đề nhóm */
  group?: string;
  /** Cố định cột bên trái khi cuộn ngang (thường là cột tên) */
  sticky?: boolean;
}

type Sort = { key: string; direction: "asc" | "desc" } | null;

function groupsOf<T>(columns: Column<T>[]) {
  const groups: { label: string | null; span: number }[] = [];
  for (const column of columns) {
    const label = column.group ?? null;
    const last = groups[groups.length - 1];
    if (last && last.label === label && label !== null) last.span += 1;
    else groups.push({ label, span: 1 });
  }
  return groups;
}

/**
 * Bảng số liệu sắp xếp được. Số căn phải, chữ số đều nhau để đọc theo cột;
 * giá trị trống luôn nằm cuối dù sắp tăng hay giảm.
 */
export function DataTable<T>({
  columns,
  rows,
  rowKey,
  initialSort = null,
  emptyText = "Chưa có dữ liệu trong khoảng này",
  className,
}: {
  columns: Column<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  initialSort?: Sort;
  emptyText?: string;
  className?: string;
}) {
  const { tx: i18n } = useLocale();
  const [sort, setSort] = useState<Sort>(initialSort);

  const sorted = useMemo(() => {
    const column = columns.find((item) => item.key === sort?.key);
    if (!sort || !column?.sortValue) return rows;
    const read = column.sortValue;
    const factor = sort.direction === "asc" ? 1 : -1;
    return [...rows].sort((a, b) => {
      const left = read(a);
      const right = read(b);
      if (left === null && right === null) return 0;
      if (left === null) return 1;
      if (right === null) return -1;
      if (typeof left === "number" && typeof right === "number") return (left - right) * factor;
      return String(left).localeCompare(String(right), "vi") * factor;
    });
  }, [columns, rows, sort]);

  const groups = columns.some((column) => column.group) ? groupsOf(columns) : null;
  const startsGroup = (index: number) =>
    groups !== null &&
    index > 0 &&
    (columns[index].group ?? null) !== (columns[index - 1].group ?? null);

  const toggle = (key: string) =>
    setSort((current) =>
      current?.key === key
        ? { key, direction: current.direction === "desc" ? "asc" : "desc" }
        : { key, direction: "desc" },
    );

  if (rows.length === 0) {
    return <p className="text-muted-foreground py-8 text-center text-sm">{i18n(emptyText)}</p>;
  }

  return (
    <div className={cn("overflow-x-auto", className)}>
      <Table>
        <TableHeader>
          {groups && (
            <TableRow className="hover:bg-transparent">
              {groups.map((group, index) => (
                <TableHead
                  key={`${group.label ?? "blank"}-${index}`}
                  colSpan={group.span}
                  className={cn(
                    "text-foreground h-8 text-center text-xs font-semibold",
                    index > 0 && group.label && "border-l",
                  )}
                >
                  {i18n(group.label)}
                </TableHead>
              ))}
            </TableRow>
          )}
          <TableRow className="hover:bg-transparent">
            {columns.map((column, index) => {
              const active = sort?.key === column.key;
              const Icon = !active ? ArrowUpDown : sort?.direction === "asc" ? ArrowUp : ArrowDown;
              return (
                <TableHead
                  key={column.key}
                  className={cn(
                    "text-muted-foreground h-9 text-xs font-medium whitespace-nowrap",
                    column.align === "right" && "text-right",
                    column.sticky && "bg-card sticky left-0 z-10",
                    startsGroup(index) && "border-l",
                  )}
                  aria-sort={
                    active ? (sort?.direction === "asc" ? "ascending" : "descending") : undefined
                  }
                >
                  {column.sortValue ? (
                    <button
                      type="button"
                      onClick={() => toggle(column.key)}
                      className={cn(
                        "hover:text-foreground focus-visible:ring-ring -mx-1 inline-flex items-center gap-1 rounded-sm px-1 outline-none focus-visible:ring-2",
                        active && "text-foreground",
                        column.align === "right" && "flex-row-reverse",
                      )}
                    >
                      {i18n(column.label)}
                      <Icon className="size-3" aria-hidden />
                    </button>
                  ) : (
                    i18n(column.label)
                  )}
                </TableHead>
              );
            })}
          </TableRow>
        </TableHeader>
        <TableBody>
          {sorted.map((row) => (
            <TableRow key={rowKey(row)}>
              {columns.map((column, index) => (
                <TableCell
                  key={column.key}
                  className={cn(
                    column.align === "right" && "text-right tabular-nums",
                    column.sticky && "bg-card sticky left-0 z-10",
                    startsGroup(index) && "border-l",
                    column.className,
                  )}
                >
                  {column.render(row)}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
