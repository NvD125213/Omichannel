"use client";



import { asText } from "@/lib/i18n/translate";
import { useLocale } from "@/contexts/locale-context";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { useDroppable } from "@dnd-kit/core";
import {
  SortableContext,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { ChevronsLeft, ChevronsRight } from "lucide-react";
import { useMemo } from "react";
import type { Ticket } from "../utils/ticket-schema";
import { TicketKanbanCard } from "./ticket-kanban-card";

interface TicketKanbanColumnProps {
  id: string; // status
  title: string;
  tickets?: Ticket[];
  color: string;
  loading?: boolean;
  /** Tổng thật của cột, có thể lớn hơn số thẻ đang tải */
  total?: number;
  collapsed?: boolean;
  onAssignToMe?: (ticket: Ticket) => void;
  onChangePriority?: (ticket: Ticket, priority: string) => void;
  onToggleCollapsed?: (id: string) => void;
  onEditTicket?: (ticket: Ticket) => void;
  onDeleteTicket?: (id: string) => void;
}

export function TicketKanbanColumn({
  id,
  title,
  tickets = [],
  color,
  loading,
  total,
  collapsed,
  onAssignToMe,
  onChangePriority,
  onToggleCollapsed,
  onEditTicket,
  onDeleteTicket,
}: TicketKanbanColumnProps) {
  const { tx: i18n } = useLocale();
  // Gắn droppable vào cả cột để thả được vào phần trống và vào cột đang thu gọn
  const { setNodeRef, isOver } = useDroppable({
    id,
    data: {
      type: "column",
      status: id,
    },
  });

  const itemIds = useMemo(() => tickets.map((t) => t.id || t.code), [tickets]);
  const count = loading ? (
    <Skeleton className="h-4 w-5 rounded-full" />
  ) : (
    (total ?? tickets.length)
  );

  if (collapsed) {
    return (
      <div
        ref={setNodeRef}
        className={cn(
          "bg-muted/40 flex h-full w-11 shrink-0 flex-col items-center gap-3 rounded-lg border py-2 transition-colors",
          isOver && "ring-primary bg-muted ring-2",
        )}
      >
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-7"
          aria-label={i18n("Mở cột {title}", { title: asText(title) })}
          title={i18n("Mở cột {title}", { title: asText(title) })}
          onClick={() => onToggleCollapsed?.(id)}
        >
          <ChevronsRight className="size-4" />
        </Button>
        <span className="text-muted-foreground text-xs font-semibold tabular-nums">
          {count}
        </span>
        <span className={cn("size-2 shrink-0 rounded-full", color)} />
        <span className="text-sm font-medium whitespace-nowrap [writing-mode:vertical-rl]">
          {title}
        </span>
      </div>
    );
  }

  return (
    <div
      ref={setNodeRef}
      className={cn(
        "bg-muted/40 flex h-full w-64 shrink-0 snap-start flex-col overflow-hidden rounded-lg border transition-colors",
        isOver && "ring-primary bg-muted ring-2",
      )}
    >
      <div className="flex h-10 shrink-0 items-center gap-2 border-b px-3">
        <span className={cn("size-2 shrink-0 rounded-full", color)} />
        <h3 className="min-w-0 truncate text-sm font-semibold">{title}</h3>
        <span className="text-muted-foreground text-xs font-semibold tabular-nums">
          {count}
        </span>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="text-muted-foreground ml-auto size-7"
          aria-label={i18n("Thu gọn cột {title}", { title: asText(title) })}
          title={i18n("Thu gọn cột")}
          onClick={() => onToggleCollapsed?.(id)}
        >
          <ChevronsLeft className="size-4" />
        </Button>
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto p-2">
        <SortableContext
          items={itemIds}
          strategy={verticalListSortingStrategy}
          disabled={loading}
        >
          {loading
            ? Array.from({ length: 3 }).map((_, i) => (
                <TicketKanbanCard key={i} isLoading />
              ))
            : tickets.map((ticket) => (
                <TicketKanbanCard
                  key={ticket.id || ticket.code}
                  ticket={ticket}
                  onEditTicket={onEditTicket}
                  onDeleteTicket={onDeleteTicket}
                  onAssignToMe={onAssignToMe}
                  onChangePriority={onChangePriority}
                />
              ))}
        </SortableContext>
        {!loading && tickets.length === 0 && (
          <p className="text-muted-foreground rounded-md border border-dashed py-6 text-center text-xs">
            {i18n("Không có ticket")}
          </p>
        )}
      </div>
    </div>
  );
}
