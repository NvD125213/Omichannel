"use client";



import { asText } from "@/lib/i18n/translate";
import { useLocale } from "@/contexts/locale-context";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { TicketSlaBadge } from "@/features/tickets/ticket-sla/components/ticket-sla-badge";
import { cn } from "@/lib/utils";
import { convertDateTime } from "@/utils/convert-time";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  Eye,
  Flag,
  MoreHorizontal,
  Pencil,
  Trash2,
  UserCheck,
  UserRound,
} from "lucide-react";
import Link from "next/link";
import type { ComponentProps, Ref } from "react";
import type { Ticket } from "../utils/ticket-schema";

interface TicketKanbanCardProps {
  ticket?: Ticket;
  isLoading?: boolean;
  onEditTicket?: (ticket: Ticket) => void;
  onDeleteTicket?: (id: string) => void;
  onAssignToMe?: (ticket: Ticket) => void;
  onChangePriority?: (ticket: Ticket, priority: string) => void;
}

const MAX_VISIBLE_TAGS = 2;

const PRIORITY_STYLES: Record<
  string,
  { label: string; bar: string; chip: string }
> = {
  low: {
    label: "Thấp",
    bar: "bg-blue-400",
    chip: "bg-blue-500/10 text-blue-700 dark:text-blue-300",
  },
  medium: {
    label: "Trung bình",
    bar: "bg-cyan-400",
    chip: "bg-cyan-500/10 text-cyan-700 dark:text-cyan-300",
  },
  high: {
    label: "Cao",
    bar: "bg-orange-500",
    chip: "bg-orange-500/10 text-orange-700 dark:text-orange-300",
  },
  urgent: {
    label: "Khẩn cấp",
    bar: "bg-red-500",
    chip: "bg-red-500/10 text-red-700 dark:text-red-300",
  },
  critical: {
    label: "Rất khẩn cấp",
    bar: "bg-purple-600",
    chip: "bg-purple-500/15 text-purple-700 dark:text-purple-300",
  },
};

const tagColors: Record<string, string> = {
  red: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400",
  blue: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400",
  green: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400",
  yellow:
    "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400",
  purple:
    "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400",
  orange:
    "bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400",
  pink: "bg-pink-100 text-pink-800 dark:bg-pink-900/30 dark:text-pink-400",
  indigo:
    "bg-indigo-100 text-indigo-800 dark:bg-indigo-900/30 dark:text-indigo-400",
  default: "bg-muted text-muted-foreground",
};

function getInitials(name: string) {
  // Bỏ phần không phải chữ như "(CGV)" để không hiện ký tự ngoặc trên avatar
  const words = name.split(" ").filter((word) => /^\p{L}/u.test(word));
  return (
    words
      .map((word) => word[0])
      .join("")
      .toUpperCase()
      .slice(0, 2) || "?"
  );
}

interface TicketCardViewProps extends ComponentProps<typeof Card> {
  ticket: Ticket;
  cardRef?: Ref<HTMLDivElement>;
  onEditTicket?: (ticket: Ticket) => void;
  onDeleteTicket?: (id: string) => void;
  onAssignToMe?: (ticket: Ticket) => void;
  onChangePriority?: (ticket: Ticket, priority: string) => void;
}

/** Phần hiển thị, dùng chung cho thẻ trên cột và thẻ đang kéo. */
export function TicketKanbanCardView({
  ticket,
  cardRef,
  className,
  onEditTicket,
  onDeleteTicket,
  onAssignToMe,
  onChangePriority,
  ...cardProps
}: TicketCardViewProps) {
  const { tx: i18n } = useLocale();
  const priority = PRIORITY_STYLES[ticket.priority?.toLowerCase()];
  const detailHref = `/tickets/${ticket.id || ticket.code}`;
  const tags = ticket.tags ?? [];
  const hiddenTags = tags.slice(MAX_VISIBLE_TAGS);

  return (
    <Card
      ref={cardRef}
      {...cardProps}
      className={cn(
        "group relative w-full shrink-0 cursor-grab gap-1.5 overflow-hidden rounded-md border py-2 pr-2 pl-3 shadow-xs transition-shadow hover:shadow-md",
        className,
      )}
    >
      <span
        className={cn(
          "absolute inset-y-0 left-0 w-1",
          priority?.bar ?? "bg-border",
        )}
      />

      <div className="flex h-6 items-center gap-1.5">
        <span className="text-muted-foreground truncate text-[11px] font-medium">
          #{ticket.code}
        </span>
        <span className="ml-auto" />
        <TicketSlaBadge
          status={ticket.sla_status}
          dueAt={ticket.resolution_due_at}
          compact
        />
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              aria-label={i18n("Thao tác ticket")}
              className="text-muted-foreground size-6 shrink-0 opacity-0 group-hover:opacity-100 focus-visible:opacity-100 data-[state=open]:opacity-100 [@media(hover:none)]:opacity-100"
            >
              <MoreHorizontal className="size-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-40">
            <DropdownMenuItem asChild>
              <Link href={detailHref}>
                <Eye className="mr-2 size-4" />
                {i18n("Xem chi tiết")}
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => onEditTicket?.(ticket)}>
              <Pencil className="mr-2 size-4" />
              {i18n("Chỉnh sửa")}
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => onAssignToMe?.(ticket)}>
              <UserCheck className="mr-2 size-4" />
              {i18n("Giao cho tôi")}
            </DropdownMenuItem>
            <DropdownMenuSub>
              <DropdownMenuSubTrigger>
                <Flag className="mr-2 size-4" />
                {i18n("Độ ưu tiên")}
              </DropdownMenuSubTrigger>
              <DropdownMenuSubContent>
                {Object.entries(PRIORITY_STYLES).map(([value, style]) => (
                  <DropdownMenuItem
                    key={value}
                    disabled={ticket.priority?.toLowerCase() === value}
                    onClick={() => onChangePriority?.(ticket, value)}
                  >
                    {i18n(style.label)}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuSubContent>
            </DropdownMenuSub>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              className="text-destructive focus:text-destructive"
              onClick={() => ticket.id && onDeleteTicket?.(ticket.id)}
            >
              <Trash2 className="mr-2 size-4" />
              {i18n("Xóa")}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <Link
        href={detailHref}
        className="hover:text-primary line-clamp-2 text-sm leading-snug font-medium break-words transition-colors"
        title={ticket.description || ticket.title}
        onClick={(event) => event.stopPropagation()}
        onPointerDown={(event) => event.stopPropagation()}
      >
        {ticket.title}
      </Link>

      {ticket.customer_name && (
        <p
          className="text-muted-foreground flex min-w-0 items-center gap-1 text-xs"
          title={i18n("Khách hàng")}
        >
          <UserRound className="size-3 shrink-0" />
          <span className="truncate">{ticket.customer_name}</span>
        </p>
      )}

      {tags.length > 0 && (
        <div className="flex min-w-0 items-center gap-1">
          {tags.slice(0, MAX_VISIBLE_TAGS).map((tag) => (
            <Badge
              key={tag.id}
              variant="secondary"
              className={cn(
                "h-5 min-w-0 truncate border-0 px-1.5 py-0 text-[10px] font-medium",
                tagColors[tag.color || "default"] ?? "text-white",
              )}
              style={
                !tagColors[tag.color || "default"] && tag.color
                  ? { backgroundColor: tag.color }
                  : undefined
              }
            >
              {tag.name}
            </Badge>
          ))}
          {hiddenTags.length > 0 && (
            <span
              className="text-muted-foreground shrink-0 text-[10px]"
              title={hiddenTags.map((tag) => tag.name).join(", ")}
            >
              +{hiddenTags.length}
            </span>
          )}
        </div>
      )}

      <div className="flex min-w-0 items-center gap-2 pt-0.5">
        {priority && (
          <span
            className={cn(
              "shrink-0 rounded px-1.5 py-0.5 text-[10px] font-medium",
              priority.chip,
            )}
          >
            {i18n(priority.label)}
          </span>
        )}
        {ticket.created_at && (
          <span
            className="text-muted-foreground shrink-0 text-[11px]"
            title={i18n("Ngày tạo")}
          >
            {convertDateTime(ticket.created_at, "short").date}
          </span>
        )}
        <span
          className="ml-auto flex min-w-0 items-center gap-1.5"
          title={i18n("Đảm nhiệm: {v0}", { v0: asText(ticket.assigned_to_name || "Chưa giao") })}
        >
          <span className="text-muted-foreground truncate text-[11px]">
            {ticket.assigned_to_name || i18n("Chưa giao")}
          </span>
          <Avatar className="size-5 shrink-0">
            <AvatarFallback className="bg-muted text-muted-foreground text-[9px] font-medium">
              {getInitials(ticket.assigned_to_name || "")}
            </AvatarFallback>
          </Avatar>
        </span>
      </div>
    </Card>
  );
}

function SortableTicketCard({
  ticket,
  onEditTicket,
  onDeleteTicket,
  onAssignToMe,
  onChangePriority,
}: TicketKanbanCardProps & { ticket: Ticket }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: ticket.id || ticket.code,
    data: { type: "ticket", ticket, priority: ticket.priority },
  });

  return (
    <TicketKanbanCardView
      ticket={ticket}
      cardRef={setNodeRef}
      onEditTicket={onEditTicket}
      onDeleteTicket={onDeleteTicket}
      onAssignToMe={onAssignToMe}
      onChangePriority={onChangePriority}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn(isDragging && "opacity-40")}
      {...attributes}
      {...listeners}
    />
  );
}

export function TicketKanbanCard({
  ticket,
  isLoading,
  onEditTicket,
  onDeleteTicket,
  onAssignToMe,
  onChangePriority,
}: TicketKanbanCardProps) {
  if (isLoading) {
    return (
      <Card className="shrink-0 gap-2 rounded-md p-3">
        <Skeleton className="h-3 w-20" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-3 w-3/4" />
      </Card>
    );
  }

  if (!ticket) return null;

  return (
    <SortableTicketCard
      ticket={ticket}
      onEditTicket={onEditTicket}
      onDeleteTicket={onDeleteTicket}
      onAssignToMe={onAssignToMe}
      onChangePriority={onChangePriority}
    />
  );
}
