"use client";


import { useLocale } from "@/contexts/locale-context";
import { Fragment } from "react";
import { comboLabels, comboText } from "@/lib/shortcuts/keys";
import { useShortcutPlatform } from "@/lib/shortcuts/store";
import { cn } from "@/lib/utils";

/** Một tổ hợp phím hiện đúng theo hệ điều hành: ⌘K trên macOS, Ctrl K trên Windows. */
export function ShortcutKeys({
  combo,
  className,
  keyClassName,
}: {
  combo: string;
  className?: string;
  keyClassName?: string;
}) {
  const { tx: i18n } = useLocale();
  const platform = useShortcutPlatform();
  const steps = comboLabels(combo, platform);
  return (
    <span
      className={cn("inline-flex items-center gap-1 whitespace-nowrap", className)}
      aria-label={comboText(combo, platform)}
    >
      {steps.map((keys, index) => (
        <Fragment key={index}>
          {index > 0 && (
            <span aria-hidden className="text-muted-foreground px-0.5 text-[10px]">
              {i18n("rồi")}
            </span>
          )}
          <span aria-hidden className="inline-flex items-center gap-0.5">
            {keys.map((key) => (
              <kbd
                key={key}
                className={cn(
                  "bg-muted text-muted-foreground border-border/70 inline-flex h-5 min-w-5 items-center justify-center rounded border px-1 font-sans text-[11px] leading-none font-medium shadow-[0_1px_0_0_var(--border)]",
                  keyClassName,
                )}
              >
                {key}
              </kbd>
            ))}
          </span>
        </Fragment>
      ))}
    </span>
  );
}
