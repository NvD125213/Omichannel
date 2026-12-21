"use client";


import { useLocale } from "@/contexts/locale-context";
import { ChartColumn, Table2 } from "lucide-react";
import { useState, type ReactNode } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { EmptyNote, Panel } from "./panel";

export interface LegendItem {
  label: string;
  color: string;
  /** "line" cho đường, "rect" cho cột và vùng tô */
  kind?: "rect" | "line";
}

export interface TableViewColumn {
  key: string;
  label: string;
  align?: "left" | "right";
  format?: (value: unknown, row: Record<string, unknown>) => ReactNode;
}

export interface TableView {
  columns: TableViewColumn[];
  rows: Record<string, unknown>[];
}

/** Chú giải: luôn có khi từ hai chuỗi trở lên, một chuỗi thì tiêu đề đã nói đủ. */
export function Legend({ items }: { items: LegendItem[] }) {
  const { tx: i18n } = useLocale();
  if (items.length < 2) return null;
  return (
    <ul className="text-muted-foreground flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
      {items.map((item) => (
        <li key={item.label} className="flex items-center gap-1.5">
          <span
            aria-hidden
            className={cn(
              "inline-block shrink-0",
              item.kind === "line" ? "h-0.5 w-3.5 rounded-full" : "size-2.5 rounded-[3px]",
            )}
            style={{ backgroundColor: item.color }}
          />
          {i18n(item.label)}
        </li>
      ))}
    </ul>
  );
}

function ViewToggle({
  view,
  onChange,
}: {
  view: "chart" | "table";
  onChange: (view: "chart" | "table") => void;
}) {
  const { tx: i18n } = useLocale();
  const base =
    "inline-flex size-7 items-center justify-center rounded-md outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring";
  return (
    <div className="bg-muted flex rounded-lg p-0.5" role="group" aria-label={i18n("Cách xem")}>
      <button
        type="button"
        className={cn(base, view === "chart" ? "bg-background text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground")}
        aria-pressed={view === "chart"}
        aria-label={i18n("Xem biểu đồ")}
        title={i18n("Biểu đồ")}
        onClick={() => onChange("chart")}
      >
        <ChartColumn className="size-4" aria-hidden />
      </button>
      <button
        type="button"
        className={cn(base, view === "table" ? "bg-background text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground")}
        aria-pressed={view === "table"}
        aria-label={i18n("Xem dạng bảng")}
        title={i18n("Bảng số liệu")}
        onClick={() => onChange("table")}
      >
        <Table2 className="size-4" aria-hidden />
      </button>
    </div>
  );
}

export function DataGrid({ table }: { table: TableView }) {
  const { tx: i18n } = useLocale();
  return (
    <div className="max-h-72 overflow-auto rounded-md border">
      <Table>
        <TableHeader className="bg-muted/50 sticky top-0">
          <TableRow>
            {table.columns.map((column) => (
              <TableHead
                key={column.key}
                className={cn("whitespace-nowrap", column.align === "right" && "text-right")}
              >
                {i18n(column.label)}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {table.rows.map((row, index) => (
            <TableRow key={index}>
              {table.columns.map((column) => (
                <TableCell
                  key={column.key}
                  className={cn("tabular-nums", column.align === "right" && "text-right")}
                >
                  {column.format
                    ? column.format(row[column.key], row)
                    : String(row[column.key] ?? "—")}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

/**
 * Khối biểu đồ: tiêu đề, chú giải, và bảng số liệu tương đương cho người không xem được màu
 * hoặc muốn đối chiếu con số chính xác. Mọi giá trị trong tooltip đều có trong bảng này.
 */
export function ChartCard({
  title,
  description,
  legend,
  table,
  empty,
  emptyText = "Chưa có dữ liệu trong khoảng này",
  actions,
  children,
  className,
}: {
  title: string;
  description?: ReactNode;
  legend?: LegendItem[];
  table?: TableView;
  empty?: boolean;
  emptyText?: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  const { tx: i18n } = useLocale();
  const [view, setView] = useState<"chart" | "table">("chart");
  const showToggle = Boolean(table) && !empty;

  return (
    <Panel
      title={title}
      description={description}
      className={className}
      actions={
        <>
          {actions}
          {showToggle && <ViewToggle view={view} onChange={setView} />}
        </>
      }
    >
      {empty ? (
        <EmptyNote>{i18n(emptyText)}</EmptyNote>
      ) : view === "table" && table ? (
        <DataGrid table={table} />
      ) : (
        <div className="space-y-3">
          {legend && <Legend items={legend} />}
          {children}
        </div>
      )}
    </Panel>
  );
}
