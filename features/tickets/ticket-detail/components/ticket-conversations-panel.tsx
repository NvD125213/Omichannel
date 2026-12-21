"use client";



import { tr, asText } from "@/lib/i18n/translate";
import { useLocale } from "@/contexts/locale-context";
import { MessagesSquare, Plus, Search, Unlink } from "lucide-react";
import { useCallback, useMemo, useState } from "react";
import { EmptyData } from "@/components/empty-data";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { PERMISSIONS } from "@/constants/permission";
import { useAuth } from "@/contexts/auth-context";
import { MessageInput } from "@/features/chats/components/message-input";
import { MessageList } from "@/features/chats/components/message-list";
import {
  extractMessagingSearchConversations,
  normalizeSearchConversation,
} from "@/features/chats/utils/normalize-search-conversation";
import { useChatStore, type ReplyDraft } from "@/features/chats/utils/use-chat";
import { useSearchTenantConversations } from "@/hooks/chatwoot/use-chatwoot";
import {
  useLinkTicketConversation,
  useTicketConversationLinks,
  useUnlinkTicketConversation,
} from "@/hooks/ticket/ticket-list/use-ticket-workflow";
import { cn } from "@/lib/utils";
import type { TicketConversationLink } from "@/services/ticket/tickets/workflow";

type PendingMessages = NonNullable<
  React.ComponentProps<typeof MessageList>["pendingMessages"]
>;

const STATUS_LABELS: Record<string, string> = {
  open: "Đang mở",
  resolved: "Đã xử lý",
  pending: "Chờ",
  snoozed: "Tạm hoãn",
};

function channelLabel(channel?: string) {
  return channel?.replace("Channel::", "") ?? tr("Hội thoại");
}

function LinkConversationDialog({
  ticketId,
  tenantId,
  open,
  onOpenChange,
}: {
  ticketId: string;
  tenantId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { tx: i18n } = useLocale();
  const [query, setQuery] = useState("");
  const link = useLinkTicketConversation(ticketId);
  const term = query.trim();
  const { data, isFetching } = useSearchTenantConversations(
    tenantId,
    { q: term },
    { enabled: open && term.length >= 2 },
  );

  const results = useMemo(
    () =>
      (data?.pages ?? [])
        .flatMap((page) => extractMessagingSearchConversations(page))
        .map(normalizeSearchConversation),
    [data],
  );
  const directId = /^\d+$/.test(term) ? Number(term) : null;

  const attach = (conversationId: number) =>
    link.mutate(conversationId, {
      onSuccess: (response) => {
        const status = (response as { status_code?: number })?.status_code;
        if (status && status >= 400) return;
        setQuery("");
        onOpenChange(false);
      },
    });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{i18n("Gắn hội thoại vào ticket")}</DialogTitle>
          <DialogDescription>
            {i18n("Tìm theo tên, số điện thoại hoặc nhập mã hội thoại.")}
          </DialogDescription>
        </DialogHeader>
        <div className="relative">
          <Search className="text-muted-foreground absolute top-2.5 left-2.5 size-4" />
          <Input
            value={query}
            className="pl-8"
            placeholder={i18n("Nhập từ khóa")}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>
        <div className="max-h-72 space-y-1 overflow-y-auto">
          {directId !== null && (
            <Button
              type="button"
              variant="outline"
              className="w-full justify-start"
              disabled={link.isPending}
              onClick={() => attach(directId)}
            >
              {i18n("Gắn hội thoại #")}{directId}
            </Button>
          )}
          {results.map((conversation) => (
            <button
              key={conversation.id}
              type="button"
              disabled={link.isPending}
              className="hover:bg-muted w-full rounded-md px-3 py-2 text-left"
              onClick={() => attach(Number(conversation.id))}
            >
              <p className="truncate text-sm font-medium">
                {conversation.name}
              </p>
              <p className="text-muted-foreground text-xs">
                #{conversation.id}
              </p>
            </button>
          ))}
          {term.length >= 2 && !isFetching && results.length === 0 && (
            <p className="text-muted-foreground py-4 text-center text-sm">
              {i18n("Không tìm thấy hội thoại")}
            </p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

function ConversationView({
  link,
  tenantId,
  canSend,
}: {
  link: TicketConversationLink;
  tenantId: string;
  canSend: boolean;
}) {
  const { tx: i18n } = useLocale();
  const conversationId = String(link.conversation_id);
  const messages = useChatStore((state) => state.messages[conversationId]);
  const [pendingMessages, setPendingMessages] = useState<PendingMessages>([]);
  const [replyDraft, setReplyDraft] = useState<ReplyDraft | null>(null);

  const handleBeforeSend = useCallback(
    (id: string, content: string, filesCount: number) => {
      setPendingMessages((prev) => [
        ...prev,
        {
          id,
          content,
          filesCount,
          created_at: new Date().toISOString(),
          status: "sending",
          conversationId,
        },
      ]);
    },
    [conversationId],
  );

  const handleSendResult = useCallback(
    (id: string, succeeded: boolean, retry?: () => Promise<void>) => {
      setPendingMessages((prev) =>
        succeeded
          ? prev.filter((message) => message.id !== id)
          : prev.map((message) =>
              message.id === id
                ? { ...message, status: "failed", retry }
                : message,
            ),
      );
    },
    [],
  );

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <MessageList
        messages={messages ?? []}
        users={[]}
        tenantId={tenantId}
        conversationId={conversationId}
        onReplyToMessage={setReplyDraft}
        pendingMessages={pendingMessages}
      />
      {canSend && (
        <MessageInput
          tenantId={tenantId}
          conversationId={conversationId}
          onSendMessage={() => undefined}
          placeholder={i18n("Nhắn tin cho {v0}...", { v0: asText(link.meta_data?.contact_name ?? "khách hàng") })}
          replyDraft={replyDraft}
          onClearReply={() => setReplyDraft(null)}
          onBeforeSend={handleBeforeSend}
          onSendResult={handleSendResult}
        />
      )}
    </div>
  );
}

export function TicketConversationsPanel({
  ticketId,
  tenantId,
}: {
  ticketId: string;
  tenantId: string;
}) {
  const { tx: i18n } = useLocale();
  const { hasPermission } = useAuth();
  const canEdit = hasPermission(PERMISSIONS.EDIT_TICKET);
  const canSend = hasPermission(PERMISSIONS.SEND_MESSAGING_MESSAGE);
  const { data: links, isLoading } = useTicketConversationLinks(ticketId, true);
  const unlink = useUnlinkTicketConversation(ticketId);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [linkDialogOpen, setLinkDialogOpen] = useState(false);

  const items = links ?? [];
  const selected =
    items.find((item) => item.id === selectedId) ??
    items.find((item) => item.link_role === "primary") ??
    items[0];

  if (isLoading) return <Skeleton className="h-96 w-full" />;

  return (
    <div className="flex h-[calc(100vh-20rem)] min-h-[32rem] flex-col gap-3 md:flex-row">
      <aside className="flex shrink-0 flex-col gap-2 md:w-60">
        {canEdit && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setLinkDialogOpen(true)}
          >
            <Plus className="size-4" />
            {i18n("Gắn hội thoại")}
          </Button>
        )}
        <div className="flex gap-2 overflow-x-auto md:flex-col md:overflow-y-auto">
          {items.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setSelectedId(item.id)}
              className={cn(
                "min-w-48 rounded-md border px-3 py-2 text-left md:min-w-0",
                item.id === selected?.id
                  ? "border-primary bg-primary/5"
                  : "hover:bg-muted",
              )}
            >
              <p className="truncate text-sm font-medium">
                {item.meta_data?.contact_name ?? `#${item.conversation_id}`}
              </p>
              <p className="text-muted-foreground truncate text-xs">
                {channelLabel(item.meta_data?.channel)} · #
                {item.conversation_id}
              </p>
              <div className="mt-1 flex flex-wrap gap-1">
                {item.link_role === "primary" && (
                  <Badge variant="secondary">{i18n("Chính")}</Badge>
                )}
                {item.meta_data?.conversation_status && (
                  <Badge variant="outline">
                    {i18n(STATUS_LABELS[item.meta_data.conversation_status]) ??
                      item.meta_data.conversation_status}
                  </Badge>
                )}
              </div>
            </button>
          ))}
        </div>
      </aside>

      <section className="flex min-h-0 min-w-0 flex-1 flex-col rounded-md border">
        {selected ? (
          <>
            <div className="flex items-center justify-between gap-2 border-b px-3 py-2">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">
                  {selected.meta_data?.contact_name ??
                    i18n("Hội thoại #{conversation_id}", { conversation_id: asText(selected.conversation_id) })}
                </p>
                <p className="text-muted-foreground truncate text-xs">
                  {[
                    selected.meta_data?.contact_phone,
                    selected.meta_data?.contact_email,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </div>
              {canEdit && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={unlink.isPending}
                  onClick={() => unlink.mutate(selected.id)}
                >
                  <Unlink className="size-4" />
                  {i18n("Gỡ")}
                </Button>
              )}
            </div>
            <ConversationView
              key={selected.id}
              link={selected}
              tenantId={tenantId}
              canSend={canSend}
            />
          </>
        ) : (
          <div className="flex flex-1 items-center justify-center p-4">
            <EmptyData
              icon={MessagesSquare}
              title={i18n("Chưa có phiên chat")}
              description={i18n("Gắn hội thoại để xem và trả lời ngay trên ticket.")}
              showButton={false}
              buttonText=""
              onButtonClick={() => null}
            />
          </div>
        )}
      </section>

      <LinkConversationDialog
        ticketId={ticketId}
        tenantId={tenantId}
        open={linkDialogOpen}
        onOpenChange={setLinkDialogOpen}
      />
    </div>
  );
}
