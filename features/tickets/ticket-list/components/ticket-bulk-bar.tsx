"use client";

import { useQueryClient } from "@tanstack/react-query";
import type { Table } from "@tanstack/react-table";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAuth } from "@/contexts/auth-context";
import {
  assignTicketApi,
  statusTicketApi,
} from "@/services/ticket/tickets/action-tickets";
import type { Ticket } from "../utils/ticket-schema";

const STATUS_OPTIONS = [
  { value: "open", label: "Đang mở" },
  { value: "in_progress", label: "Đang xử lý" },
  { value: "on_hold", label: "Tạm dừng" },
  { value: "resolved", label: "Đã giải quyết" },
  { value: "closed", label: "Đã đóng" },
];

/** Thanh thao tác khi đã chọn nhiều ticket. Ticket bị luồng chặn được báo riêng. */
export function TicketBulkBar<TData>({ table }: { table: Table<TData> }) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [isRunning, setIsRunning] = useState(false);
  const rows = table.getFilteredSelectedRowModel().rows;
  if (rows.length === 0) return null;

  const tickets = rows.map((row) => row.original as unknown as Ticket);

  const run = async (action: (id: string) => Promise<{ status_code?: number }>) => {
    setIsRunning(true);
    const results = await Promise.allSettled(
      tickets.flatMap((ticket) => (ticket.id ? [action(ticket.id)] : [])),
    );
    const done = results.filter(
      (result) =>
        result.status === "fulfilled" && (result.value.status_code ?? 200) < 400,
    ).length;
    setIsRunning(false);
    table.resetRowSelection();
    void queryClient.invalidateQueries({ queryKey: ["tickets"] });
    if (done === results.length) {
      toast.success(`Đã cập nhật ${done} ticket`);
    } else {
      toast.warning(
        `Đã cập nhật ${done}/${results.length} ticket. Các ticket còn lại bị luồng xử lý hoặc quyền chặn.`,
      );
    }
  };

  return (
    <div className="bg-muted/50 flex flex-wrap items-center gap-2 rounded-md border px-3 py-2 text-sm">
      <span className="font-medium">Đã chọn {rows.length}</span>
      <Button
        type="button"
        size="sm"
        variant="outline"
        className="h-8"
        disabled={isRunning || !user?.id}
        onClick={() =>
          void run((id) => assignTicketApi(id, { assigned_to: user?.id ?? "" }))
        }
      >
        Giao cho tôi
      </Button>
      <Select
        value=""
        disabled={isRunning}
        onValueChange={(status) =>
          void run(async (id) => {
            const response = await statusTicketApi(id, { status });
            return response;
          })
        }
      >
        <SelectTrigger className="h-8 w-40" aria-label="Đổi trạng thái">
          <SelectValue placeholder="Đổi trạng thái" />
        </SelectTrigger>
        <SelectContent>
          {STATUS_OPTIONS.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Button
        type="button"
        size="sm"
        variant="ghost"
        className="ml-auto h-8"
        onClick={() => table.resetRowSelection()}
      >
        Bỏ chọn
      </Button>
    </div>
  );
}
