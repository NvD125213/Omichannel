"use client";

import { Button } from "@/components/ui/button";
import { useLocale } from "@/contexts/locale-context";
import { Input } from "@/components/ui/input";
import { normalizeHex } from "@/lib/appearance/theme-engine";
import { cn } from "@/lib/utils";
import { RotateCcw } from "lucide-react";
import * as React from "react";

/**
 * Ô chọn một màu: ô vuông bấm mở bảng màu của trình duyệt, kèm ô gõ mã #rrggbb.
 * Gõ dở dang thì chưa áp dụng; chỉ khi mã hợp lệ mới báo ra ngoài, rời ô mà mã sai thì trả về mã hiện tại.
 */
export function ColorField({
  value,
  onChange,
  label,
  className,
  inputClassName,
}: {
  /** Màu hiện tại dạng #rrggbb; null khi không đọc được (hiện ô xám) */
  value: string | null;
  onChange: (hex: string) => void;
  /** Tên đọc cho trình đọc màn hình */
  label: string;
  className?: string;
  inputClassName?: string;
}) {
  const { tx: i18n } = useLocale();
  const { t } = useLocale();
  const [draft, setDraft] = React.useState<string | null>(null);
  const shown = draft ?? value ?? "";
  const invalid = draft !== null && normalizeHex(draft) === null;

  return (
    <div className={cn("flex items-center gap-2", className)}>
      <label
        className="border-border focus-within:ring-ring/50 relative block size-8 shrink-0 cursor-pointer overflow-hidden rounded-md border shadow-xs focus-within:ring-[3px]"
        style={{ background: value ?? "var(--muted)" }}
      >
        <input
          type="color"
          aria-label={i18n(label)}
          value={value ?? "#000000"}
          onChange={(event) => {
            setDraft(null);
            onChange(event.target.value);
          }}
          className="absolute inset-0 size-full cursor-pointer opacity-0"
        />
      </label>
      <Input
        aria-label={t("Mã màu: {label}", { label })}
        aria-invalid={invalid || undefined}
        value={shown}
        spellCheck={false}
        maxLength={7}
        onChange={(event) => {
          const text = event.target.value;
          // Chỉ áp dụng khi đã đủ 6 chữ số; dạng rút gọn (#abc) để dành lúc rời ô, kẻo gõ dở "#256" bị đổi ngay
          if (/^#?[0-9a-f]{6}$/i.test(text)) {
            setDraft(null);
            onChange(normalizeHex(text) as string);
          } else {
            setDraft(text);
          }
        }}
        onBlur={() => {
          const hex = draft === null ? null : normalizeHex(draft);
          if (hex) onChange(hex);
          setDraft(null);
        }}
        className={cn(
          "h-8 w-[5.5rem] px-2 font-mono text-xs uppercase",
          inputClassName,
        )}
      />
    </div>
  );
}

/** Nút nhỏ "bỏ chỉnh, dùng lại màu gốc" đặt cạnh ô chọn màu. */
export function ResetColorButton({
  onClick,
  label,
}: {
  onClick: () => void;
  label: string;
}) {
  const { tx: i18n } = useLocale();
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon-sm"
      onClick={onClick}
      aria-label={i18n(label)}
      title={i18n(label)}
      className="text-muted-foreground size-8"
    >
      <RotateCcw className="size-3.5" />
    </Button>
  );
}
