"use client";

import { useLocale } from "@/contexts/locale-context";
import { SHORTCUTS } from "@/lib/shortcuts/definitions";
import { parseCombo, stepLabels } from "@/lib/shortcuts/keys";
import { useShortcutPlatform, useShortcutStore } from "@/lib/shortcuts/store";
import { hasShortcutHandler } from "@/lib/shortcuts/use-shortcut";

/** Sau khi bấm G: nhắc các phím thứ hai đang dùng được, ở góc dưới màn hình. */
export function ShortcutSequenceHint() {
  const pending = useShortcutStore((state) => state.pending);
  const platform = useShortcutPlatform();
  const { t } = useLocale();
  if (!pending) return null;

  const next = SHORTCUTS.flatMap((def) =>
    def.keys
      .map((combo) => parseCombo(combo))
      .filter((steps) => steps.length === 2 && steps[0].key === pending.split("+").pop())
      .filter(() => !def.displayOnly && hasShortcutHandler(def.id))
      .map((steps) => ({ id: def.id, label: def.label, key: stepLabels(steps[1], platform).join("") })),
  );
  if (next.length === 0) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="bg-popover text-popover-foreground animate-in fade-in slide-in-from-bottom-2 fixed bottom-4 left-1/2 z-[60] w-[min(92vw,34rem)] -translate-x-1/2 rounded-xl border p-3 shadow-lg"
    >
      <div className="text-muted-foreground mb-2 flex items-center gap-2 text-xs">
        <kbd className="bg-muted rounded border px-1.5 py-0.5 font-sans text-[11px] font-medium">
          {pending.split("+").pop()?.toUpperCase()}
        </kbd>
        <span className="min-w-0 leading-snug break-words">
          {t("Bấm tiếp một phím để đi tới (Esc để hủy)")}
        </span>
      </div>
      <ul className="grid grid-cols-2 gap-x-4 gap-y-1.5 sm:grid-cols-3">
        {next.map((item) => (
          <li key={item.id} className="flex min-w-0 items-center gap-2 text-sm">
            <kbd className="bg-primary/10 text-primary inline-flex size-5 shrink-0 items-center justify-center rounded font-sans text-[11px] font-semibold">
              {item.key}
            </kbd>
            <span className="min-w-0 truncate">{t(item.label)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
