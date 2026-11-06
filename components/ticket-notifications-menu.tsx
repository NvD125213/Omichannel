"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { formatDistanceToNow } from "date-fns";
import { vi } from "date-fns/locale";
import { Ticket } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useSocket } from "@/contexts/socket-context";
import { ticketKeys } from "@/hooks/ticket/ticket-list/use-ticket-workflow";
import { cn } from "@/lib/utils";
import { notificationService } from "@/services/notification/services";
import { parseApiDateTime } from "@/utils/convert-time";

const QUERY_KEY = ["ticket-notifications"];

interface TicketNotification {
  id: string;
  title: string;
  message: string;
  is_read: boolean;
  created_at: string;
  data: { ticket_id?: string; url?: string };
}

interface SocketNotification {
  title?: string;
  message?: string;
  type?: string;
  data?: { ticket_id?: string; url?: string };
}

export function TicketNotificationsMenu() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { socket } = useSocket();

  const { data } = useQuery({
    queryKey: QUERY_KEY,
    queryFn: () =>
      notificationService.getNotificationsHistory({
        page: 1,
        page_size: 30,
        unread_only: false,
        notification_type: "ticket_update",
      }),
    select: (res): TicketNotification[] => res?.data?.notifications ?? [],
  });

  const notifications = data ?? [];
  const unreadCount = notifications.filter((item) => !item.is_read).length;

  useEffect(() => {
    if (!socket) return;

    const onNotification = (payload: SocketNotification) => {
      if (payload?.type !== "ticket_update") return;
      const ticketId = payload.data?.ticket_id;
      const url = payload.data?.url;

      queryClient.invalidateQueries({ queryKey: QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: ["tickets"] });
      if (ticketId) {
        queryClient.invalidateQueries({ queryKey: ["ticket", ticketId] });
        queryClient.invalidateQueries({ queryKey: ["ticket-events"] });
        queryClient.invalidateQueries({
          queryKey: ticketKeys.workflow(ticketId),
        });
      }
      toast.info(payload.title ?? "Cập nhật ticket", {
        description: payload.message,
        action: url
          ? { label: "Mở", onClick: () => router.push(url) }
          : undefined,
      });
    };

    socket.on("notification", onNotification);
    return () => {
      socket.off("notification", onNotification);
    };
  }, [socket, queryClient, router]);

  const openNotification = async (item: TicketNotification) => {
    if (item.data?.url) router.push(item.data.url);
    if (!item.is_read) {
      await notificationService.markNotification(item.id);
      queryClient.invalidateQueries({ queryKey: QUERY_KEY });
    }
  };

  const markAllRead = async () => {
    await notificationService.readAllNotifications();
    queryClient.invalidateQueries({ queryKey: QUERY_KEY });
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="relative text-muted-foreground hover:text-foreground"
        >
          <Ticket className="h-[1.2rem] w-[1.2rem]" />
          {unreadCount > 0 && (
            <Badge className="absolute -top-1 -right-1 h-4 min-w-4 rounded-full px-1 text-[10px] leading-none">
              {unreadCount > 9 ? "9+" : unreadCount}
            </Badge>
          )}
          <span className="sr-only">Thông báo ticket</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-96 max-w-[90vw] p-0">
        <div className="flex items-center justify-between border-b px-3 py-2">
          <p className="text-sm font-medium">Thông báo ticket</p>
          {unreadCount > 0 && (
            <Button
              type="button"
              variant="link"
              size="sm"
              className="h-auto p-0 text-xs"
              onClick={markAllRead}
            >
              Đánh dấu đã đọc
            </Button>
          )}
        </div>
        <div className="max-h-96 overflow-y-auto">
          {notifications.length === 0 ? (
            <p className="text-muted-foreground px-3 py-6 text-center text-sm">
              Chưa có thông báo
            </p>
          ) : (
            notifications.map((item) => (
              <DropdownMenuItem
                key={item.id}
                className={cn(
                  "flex cursor-pointer flex-col items-start gap-0.5 rounded-none border-b px-3 py-2 last:border-b-0",
                  !item.is_read && "bg-primary/5",
                )}
                onClick={() => openNotification(item)}
              >
                <span className="text-sm font-medium">{item.title}</span>
                <span className="text-muted-foreground text-xs whitespace-normal">
                  {item.message}
                </span>
                <span className="text-muted-foreground text-[11px]">
                  {formatDistanceToNow(parseApiDateTime(item.created_at), {
                    addSuffix: true,
                    locale: vi,
                  })}
                </span>
              </DropdownMenuItem>
            ))
          )}
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
