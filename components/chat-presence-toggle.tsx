"use client";



import { asText } from "@/lib/i18n/translate";
import { useLocale } from "@/contexts/locale-context";
import { Check, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  useChatHeartbeat,
  useChatPresence,
  useSetChatPresence,
} from "@/hooks/chat-queue/use-chat-presence";
import type {
  ChatPresence,
  PresenceStatus,
} from "@/services/chat-queue/service";

const OPTIONS: {
  value: PresenceStatus;
  label: string;
  hint: string;
  color: string;
}[] = [
  {
    value: "available",
    label: "Sẵn sàng",
    hint: "Nhận chat mới",
    color: "var(--viz-status-good)",
  },
  {
    value: "busy",
    label: "Bận",
    hint: "Vẫn giữ chat cũ, không nhận chat mới",
    color: "var(--viz-status-warning)",
  },
  {
    value: "away",
    label: "Vắng",
    hint: "Không nhận chat mới",
    color: "var(--viz-status-serious)",
  },
];

function visual(effective: ChatPresence["effective"]) {
  if (effective === "offline")
    return { label: "Ngoại tuyến", color: "var(--muted-foreground)" };
  const option = OPTIONS.find((item) => item.value === effective) ?? OPTIONS[0];
  return { label: option.label, color: option.color };
}

/**
 * Trạng thái nhận chat trên thanh trên cùng. Chỉ hiện khi doanh nghiệp dùng hàng đợi hoặc ca trực (lúc đó mới cần biết ai đang
 * nhận được chat), và cũng là nơi gửi tín hiệu sống 30 giây một lần.
 */
export function ChatPresenceToggle() {
  const { tx: i18n } = useLocale();
  const { data } = useChatPresence();
  const setStatus = useSetChatPresence();
  useChatHeartbeat(!!data?.required);
  if (!data?.required) return null;

  const { label, color } = visual(data.effective);
  const autoAway = data.idle && data.status === "available";
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-9 gap-2 px-2.5"
          aria-label={i18n("Trạng thái nhận chat: {label}", { label: asText(label) })}
        >
          <span
            aria-hidden
            className="size-2.5 rounded-full"
            style={{ backgroundColor: color }}
          />
          <span className="hidden text-sm sm:inline">{i18n(label)}</span>
          <ChevronDown className="text-muted-foreground size-3.5" aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuLabel className="text-muted-foreground text-xs font-normal">
          {autoAway
            ? i18n("Bạn đang vắng vì lâu không thao tác. Thao tác lại để quay về Sẵn sàng.")
            : i18n("Trạng thái nhận chat của bạn")}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {OPTIONS.map((option) => (
          <DropdownMenuItem
            key={option.value}
            className="items-start gap-2.5"
            onSelect={() => setStatus.mutate(option.value)}
          >
            <span
              aria-hidden
              className="mt-1.5 size-2.5 shrink-0 rounded-full"
              style={{ backgroundColor: option.color }}
            />
            <span className="min-w-0 flex-1">
              <span className="block text-sm">{i18n(option.label)}</span>
              <span className="text-muted-foreground block text-xs">
                {i18n(option.hint)}
              </span>
            </span>
            {data.status === option.value && (
              <Check className="mt-0.5 size-4 shrink-0" aria-hidden />
            )}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
