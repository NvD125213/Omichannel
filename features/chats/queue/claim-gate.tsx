"use client";


import { useLocale } from "@/contexts/locale-context";
import {
  Hourglass,
  LoaderCircle,
  LockKeyhole,
  MessageSquareQuote,
} from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { useClaimChat } from "@/hooks/chat-queue/use-chat-queue";
import { ChatQueueError } from "@/services/chat-queue/service";
import type { QueueItem } from "@/services/chat-queue/service";
import type { ChatConversation } from "../utils/types";
import { BLOCK_TEXT, REASON_LABEL } from "./queue-meta";
import { WaitTime } from "./wait-time";

/**
 * Thay cho khung tin nhắn khi chat còn chờ người nhận: chỉ cho thấy tin gần nhất của khách (đã được chốt cho phép xem trước),
 * còn toàn bộ cuộc trò chuyện và ô trả lời chỉ mở sau khi nhận thành công. Máy chủ cũng chặn đọc/gửi nên đây không chỉ là che giao diện.
 */
export function ClaimGate({
  conversation,
  item,
  onLost,
}: {
  conversation: ChatConversation | undefined;
  item: QueueItem;
  /** Người khác nhận trước: đóng cuộc chat này lại thay vì để người dùng rơi vào chat của đồng nghiệp */
  onLost?: () => void;
}) {
  const { tx: i18n } = useLocale();
  const claim = useClaimChat();
  const takenByOther = item.state === "claiming" && !item.mine;
  const blockedText = item.blocked ? BLOCK_TEXT[item.blocked] : null;
  const name = conversation?.name || "Khách";
  const preview = conversation?.lastMessage?.content?.trim();

  return (
    <div className="flex flex-1 items-center justify-center overflow-y-auto p-4">
      <div className="bg-card w-full max-w-md space-y-5 rounded-2xl border p-6 text-center shadow-xs">
        <div
          className="mx-auto flex size-12 items-center justify-center rounded-full"
          style={{
            backgroundColor:
              "color-mix(in oklab, var(--viz-2) 14%, transparent)",
          }}
        >
          <LockKeyhole
            className="size-6"
            style={{ color: "var(--viz-2)" }}
            aria-hidden
          />
        </div>

        <div className="space-y-1">
          <h2 className="text-base font-semibold tracking-tight">
            {i18n("Nhận chat để bắt đầu trả lời")}
          </h2>
          <p className="text-muted-foreground text-sm">
            {i18n("Toàn bộ cuộc trò chuyện sẽ mở sau khi bạn nhận chat này.")}
          </p>
        </div>

        <div className="bg-muted/40 space-y-3 rounded-xl p-4 text-left">
          <div className="flex items-center gap-3">
            <Avatar className="size-10">
              <AvatarImage src={conversation?.avatar} alt={name} />
              <AvatarFallback className="text-xs font-semibold">
                {name.slice(0, 2).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{name}</p>
              <p className="text-muted-foreground flex flex-wrap items-center gap-x-1.5 text-xs">
                <span>{i18n(REASON_LABEL[item.reason])}</span>
                <span aria-hidden>·</span>
                <span
                  className="inline-flex items-center gap-1"
                  style={{ color: "var(--viz-2)" }}
                >
                  <Hourglass className="size-3" aria-hidden />
                  {i18n("Chờ")} <WaitTime since={item.enqueued_at} />
                </span>
              </p>
            </div>
          </div>
          {preview && (
            <p className="text-foreground/80 flex items-start gap-2 text-sm">
              <MessageSquareQuote
                className="text-muted-foreground mt-0.5 size-4 shrink-0"
                aria-hidden
              />
              <span className="line-clamp-4 break-words">{preview}</span>
            </p>
          )}
        </div>

        {takenByOther ? (
          <p className="text-muted-foreground text-sm">
            {item.claimed_by?.name ?? i18n("Một đồng nghiệp")} {i18n("đang nhận chat này.")}
          </p>
        ) : (
          <div className="space-y-2">
            <Button
              type="button"
              size="lg"
              className="w-full gap-2"
              disabled={claim.isPending || !!item.blocked}
              onClick={() =>
                claim.mutate(item.conversation_id, {
                  onError: (error) => {
                    if (
                      error instanceof ChatQueueError &&
                      error.code === "already_claimed"
                    )
                      onLost?.();
                  },
                })
              }
            >
              {claim.isPending && (
                <LoaderCircle className="size-4 animate-spin" aria-hidden />
              )}
              {i18n("Nhận chat")}
            </Button>
            {blockedText && (
              <p className="text-muted-foreground text-xs">{blockedText}</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
