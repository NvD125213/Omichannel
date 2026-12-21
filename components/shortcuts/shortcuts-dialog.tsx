"use client";

import Link from "next/link";
import { Keyboard, Search, Settings2 } from "lucide-react";
import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useLocale } from "@/contexts/locale-context";
import { Input } from "@/components/ui/input";
import { useShortcutPlatform, useShortcutStore } from "@/lib/shortcuts/store";
import { ShortcutList } from "./shortcut-list";

/** Hộp "Phím tắt", mở bằng ? hoặc ⌘/ (Ctrl /). */
export function ShortcutsDialog() {
  const open = useShortcutStore((state) => state.helpOpen);
  const setOpen = useShortcutStore((state) => state.setHelpOpen);
  const enabled = useShortcutStore((state) => state.enabled);
  const platform = useShortcutPlatform();
  const { t } = useLocale();
  const [query, setQuery] = useState("");
  const platformName = platform === "mac" ? "macOS (⌘ Command)" : "Windows (Ctrl)";

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setQuery("");
      }}
    >
      <DialogContent className="flex max-h-[min(90vh,46rem)] flex-col gap-0 p-0 sm:max-w-3xl">
        <DialogHeader className="border-b px-5 pt-5 pb-4 text-left">
          <DialogTitle className="flex items-center gap-2">
            <Keyboard className="size-5" aria-hidden />
            {t("Phím tắt")}
          </DialogTitle>
          <DialogDescription className="text-pretty">
            {t("Đang hiện phím cho {platform}.", { platform: platformName })}
            {enabled ? "" : t(" Phím tắt đang tắt trong cài đặt.")}
          </DialogDescription>
          <div className="relative mt-3">
            <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t("Tìm phím tắt, vd. ticket, gửi, menu")}
              className="pl-9"
              aria-label={t("Tìm phím tắt")}
            />
          </div>
        </DialogHeader>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
          <ShortcutList query={query} />
        </div>
        <div className="text-muted-foreground flex flex-wrap items-center justify-between gap-2 border-t px-5 py-3 text-xs">
          <span className="min-w-0 flex-1 leading-snug text-pretty">
            {t("Phím tắt một phím không chạy khi đang gõ trong ô nhập. Bấm Esc để rời ô.")}
          </span>
          <Link
            href="/settings/shortcuts"
            onClick={() => setOpen(false)}
            className="text-primary inline-flex shrink-0 items-center gap-1 font-medium hover:underline"
          >
            <Settings2 className="size-3.5" aria-hidden />
            {t("Cài đặt phím tắt")}
          </Link>
        </div>
      </DialogContent>
    </Dialog>
  );
}
