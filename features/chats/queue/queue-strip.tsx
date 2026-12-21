"use client";



import { asText } from "@/lib/i18n/translate";
import { useLocale } from "@/contexts/locale-context";
import { Hourglass, LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  useChatQueueEntry,
  useClaimChat,
} from "@/hooks/chat-queue/use-chat-queue";
import { BLOCK_TEXT, REASON_LABEL } from "./queue-meta";
import { WaitTime } from "./wait-time";

/**
 * Dải "Chờ nhận" ở cuối một dòng hội thoại đang nằm trong hàng nhận chat: đã chờ bao lâu, vì sao, và nút Nhận.
 * Không có dòng hàng chờ thì không vẽ gì (hội thoại bình thường không tốn thêm).
 */
export function QueueStrip({ conversationId }: { conversationId: string }) {
  const { tx: i18n } = useLocale();
  const item = useChatQueueEntry(conversationId);
  const claim = useClaimChat();
  if (!item) return null;

  const takenByOther = item.state === "claiming" && !item.mine;
  const blockedText = item.blocked ? BLOCK_TEXT[item.blocked] : null;
  return (
    <div className="flex min-w-0 items-center gap-2 pt-0.5">
      <span
        className="inline-flex min-w-0 shrink items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold"
        style={{
          color: "var(--viz-2)",
          backgroundColor: "color-mix(in oklab, var(--viz-2) 14%, transparent)",
        }}
        title={`${REASON_LABEL[item.reason]}${blockedText ? `. ${blockedText}` : ""}`}
      >
        <Hourglass className="size-3 shrink-0" aria-hidden />
        <span className="truncate">
          {takenByOther
            ? i18n("{v0} đang nhận", { v0: asText(item.claimed_by?.name ?? "Có người") })
            : i18n("Chờ nhận")}
        </span>
        {!takenByOther && (
          <span className="shrink-0 font-normal">
            · <WaitTime since={item.enqueued_at} />
          </span>
        )}
      </span>
      <span className="text-foreground/55 min-w-0 flex-1 truncate text-[10px]">
        {i18n(REASON_LABEL[item.reason])}
      </span>
      {!takenByOther && (
        <Button
          type="button"
          size="sm"
          className="h-6 shrink-0 gap-1 px-2.5 text-[11px]"
          disabled={claim.isPending || !!item.blocked}
          title={blockedText ?? i18n("Nhận chat này về bạn")}
          onClick={(event) => {
            event.stopPropagation();
            claim.mutate(item.conversation_id);
          }}
          onKeyDown={(event) => event.stopPropagation()}
        >
          {claim.isPending && (
            <LoaderCircle className="size-3 animate-spin" aria-hidden />
          )}
          {i18n("Nhận")}
        </Button>
      )}
    </div>
  );
}
