"use client";

import { useLocale } from "@/contexts/locale-context";
import { SHORTCUT_GROUPS, SHORTCUTS, type ShortcutDef } from "@/lib/shortcuts/definitions";
import { parseCombo, stepHasCommandModifier } from "@/lib/shortcuts/keys";
import { useShortcutStore } from "@/lib/shortcuts/store";
import { hasShortcutHandler } from "@/lib/shortcuts/use-shortcut";
import { fold } from "@/lib/text-fold";
import { cn } from "@/lib/utils";
import { ShortcutKeys } from "./shortcut-keys";

function isSingleKey(def: ShortcutDef) {
  return !def.displayOnly && !stepHasCommandModifier(parseCombo(def.keys[0])[0]);
}

/**
 * Danh sách phím tắt theo nhóm, dùng chung cho hộp "Phím tắt" và trang cài đặt.
 * Mục "Đi tới" chỉ hiện trang người dùng được vào.
 */
export function ShortcutList({ query = "", columns = 2 }: { query?: string; columns?: 1 | 2 }) {
  const enabled = useShortcutStore((state) => state.enabled);
  const singleKeys = useShortcutStore((state) => state.singleKeys);
  const { t } = useLocale();
  const needle = fold(query.trim());
  const matches = (label: string) =>
    !needle || fold(label).includes(needle) || fold(t(label)).includes(needle);

  const groups = SHORTCUT_GROUPS.map((group) => ({
    ...group,
    items: SHORTCUTS.filter(
      (def) =>
        def.group === group.id &&
        // Phím chung và Đi tới chỉ hiện khi đang dùng được (vd. không có softphone thì ẩn phím bàn phím gọi)
        (def.displayOnly || !(def.href || def.group === "general") || hasShortcutHandler(def.id)) &&
        matches(def.label),
    ),
  })).filter((group) => group.items.length > 0);

  if (groups.length === 0) {
    return <p className="text-muted-foreground py-8 text-center text-sm text-pretty">{t("Không có phím tắt nào khớp.")}</p>;
  }

  return (
    <div className={cn("grid gap-x-8 gap-y-6", columns === 2 && "md:grid-cols-2")}>
      {groups.map((group) => (
        <section key={group.id} className="min-w-0">
          <div className="mb-1.5 flex items-baseline justify-between gap-2">
            <h4 className="min-w-0 text-xs font-semibold tracking-wide uppercase break-words">{t(group.label)}</h4>
            {group.hint ? (
              <span className="text-muted-foreground max-w-[55%] text-right text-[11px] leading-snug">
                {t(group.hint)}
              </span>
            ) : null}
          </div>
          <ul className="divide-border/60 divide-y">
            {group.items.map((def) => {
              const off = !enabled || (!singleKeys && isSingleKey(def));
              return (
                <li key={def.id} className="flex min-h-9 items-center justify-between gap-3 py-1.5">
                  <span className={cn("min-w-0 flex-1 text-sm leading-snug break-words", off && "text-muted-foreground line-through decoration-1")}>
                    {t(def.label)}
                  </span>
                  <span className="flex shrink-0 items-center gap-1.5">
                    {def.keys.map((combo, index) => (
                      <span key={combo} className="flex items-center gap-1.5">
                        {index > 0 && <span className="text-muted-foreground text-[11px]">{t("hoặc")}</span>}
                        <ShortcutKeys combo={combo} className={cn(off && "opacity-50")} />
                      </span>
                    ))}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
