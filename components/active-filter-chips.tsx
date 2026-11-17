"use client";



import { asText } from "@/lib/i18n/translate";
import { useLocale } from "@/contexts/locale-context";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";

export type ActiveFilterChip = {
  key: string;
  label: string;
  onRemove: () => void;
};

/** Hiện bộ lọc đang áp dụng ngoài panel để không phải mở panel mới biết đang lọc gì. */
export function ActiveFilterChips({
  chips,
  onClearAll,
}: {
  chips: ActiveFilterChip[];
  onClearAll: () => void;
}) {
  const { tx: i18n } = useLocale();
  if (chips.length === 0) return null;

  return (
    <div className="flex min-w-0 flex-wrap items-center gap-1.5">
      {chips.map((chip) => (
        <span
          key={chip.key}
          className="bg-muted inline-flex h-7 max-w-56 items-center gap-1 rounded-md border pr-1 pl-2 text-xs"
        >
          <span className="truncate">{i18n(chip.label)}</span>
          <button
            type="button"
            aria-label={i18n("Bỏ lọc {label}", { label: asText(chip.label) })}
            className="text-muted-foreground hover:text-foreground rounded-sm"
            onClick={chip.onRemove}
          >
            <X className="size-3.5" />
          </button>
        </span>
      ))}
      {chips.length > 1 && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="text-muted-foreground h-7 px-2 text-xs"
          onClick={onClearAll}
        >
          {i18n("Xóa tất cả")}
        </Button>
      )}
    </div>
  );
}
