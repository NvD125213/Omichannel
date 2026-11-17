"use client";

import { Apple, Keyboard, Monitor, RotateCcw, Sparkles } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { ShortcutKeys } from "@/components/shortcuts/shortcut-keys";
import { ShortcutList } from "@/components/shortcuts/shortcut-list";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { useLocale } from "@/contexts/locale-context";
import { OptionCard, SettingGroup } from "@/features/settings/appearance/setting-primitives";
import { describeEvent, isModifierOnly } from "@/lib/shortcuts/keys";
import { type PlatformSetting, useShortcutPlatform, useShortcutStore } from "@/lib/shortcuts/store";

const PLATFORM_OPTIONS: {
  value: PlatformSetting;
  title: string;
  hint: string;
  icon: typeof Monitor;
}[] = [
  { value: "auto", title: "Tự nhận", hint: "Theo máy đang dùng", icon: Sparkles },
  { value: "windows", title: "Windows, Linux", hint: "Phím Ctrl, Alt", icon: Monitor },
  { value: "mac", title: "macOS", hint: "Phím ⌘ Command, ⌥ Option", icon: Apple },
];

/** Ô bấm thử: hiện đúng tổ hợp vừa bấm theo hệ điều hành đang chọn, để kiểm tra bàn phím. */
function KeyTester() {
  const platform = useShortcutPlatform();
  const { t } = useLocale();
  const [keys, setKeys] = useState<string[] | null>(null);
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => setKeys(null), [platform]);
  return (
    <div className="space-y-2">
      <Input
        ref={ref}
        readOnly
        placeholder={t("Bấm vào đây rồi bấm một tổ hợp phím")}
        aria-label={t("Ô bấm thử phím tắt")}
        onKeyDown={(event) => {
          if (event.key === "Tab") return;
          event.preventDefault();
          event.stopPropagation();
          if (isModifierOnly(event.nativeEvent)) return;
          setKeys(describeEvent(event.nativeEvent, platform));
        }}
      />
      <div className="text-muted-foreground flex min-h-6 items-center gap-2 text-xs">
        {keys ? (
          <>
            <span>{t("Bạn vừa bấm")}</span>
            <span className="inline-flex gap-0.5">
              {keys.map((key, index) => (
                <kbd
                  key={`${key}-${index}`}
                  className="bg-muted text-foreground inline-flex h-5 min-w-5 items-center justify-center rounded border px-1 font-sans text-[11px] font-medium"
                >
                  {key}
                </kbd>
              ))}
            </span>
          </>
        ) : (
          <span className="leading-snug text-pretty">
            {t("Phím đọc theo vị trí trên bàn phím nên vẫn đúng khi đang bật bộ gõ tiếng Việt.")}
          </span>
        )}
      </div>
    </div>
  );
}

export function ShortcutSettings() {
  const state = useShortcutStore();
  const platform = useShortcutPlatform();
  const { t } = useLocale();
  const [query, setQuery] = useState("");
  const detectedName = state.detected === "mac" ? "macOS" : t("Windows hoặc Linux");

  return (
    <div className="space-y-4">
      <SettingGroup
        title={t("Bàn phím của bạn")}
        description={t(
          "Quyết định phím bổ trợ và cách hiện phím trong toàn bộ sản phẩm. Lưu trên trình duyệt này, nên mỗi máy chọn riêng được.",
        )}
      >
        <div className="grid gap-2 sm:grid-cols-3">
          {PLATFORM_OPTIONS.map((option) => {
            const Icon = option.icon;
            return (
              <OptionCard
                key={option.value}
                selected={state.platform === option.value}
                onSelect={() => state.update({ platform: option.value })}
                className="p-3"
              >
                <div className="flex items-center gap-2 pr-5">
                  <Icon className="text-muted-foreground size-4 shrink-0" aria-hidden />
                  <span className="min-w-0 text-sm leading-tight font-medium break-words">{t(option.title)}</span>
                </div>
                <p className="text-muted-foreground mt-1 text-xs leading-snug break-words">
                  {option.value === "auto"
                    ? t("Máy này: {name}", { name: detectedName })
                    : t(option.hint)}
                </p>
              </OptionCard>
            );
          })}
        </div>
        <div className="bg-muted/40 grid gap-3 rounded-lg border p-3 text-sm sm:grid-cols-2">
          <div className="flex items-center justify-between gap-2">
            <span className="min-w-0 leading-snug break-words">{t("Tìm kiếm")}</span>
            <ShortcutKeys combo="mod+k" />
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="min-w-0 leading-snug break-words">{t("Xem phím tắt")}</span>
            <ShortcutKeys combo="mod+/" />
          </div>
          <p className="text-muted-foreground text-xs leading-snug text-pretty sm:col-span-2">
            {platform === "mac"
              ? t("Đang dùng ⌘ Command. Nếu bạn cắm bàn phím Windows vào Mac, phím Win đóng vai ⌘.")
              : t("Đang dùng Ctrl. Nếu bạn dùng Mac qua máy ảo hoặc điều khiển từ xa sang Windows, chọn Windows.")}
          </p>
        </div>
        <KeyTester />
      </SettingGroup>

      <SettingGroup
        title={t("Bật hoặc tắt")}
        description={t("Phím của trình duyệt (tải lại trang, sao chép, dán…) không bị ảnh hưởng.")}
        action={
          state.platform !== "auto" || !state.enabled || !state.singleKeys ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-8 shrink-0"
              onClick={() => state.update({ platform: "auto", enabled: true, singleKeys: true })}
            >
              <RotateCcw className="size-3.5" aria-hidden />
              {t("Mặc định")}
            </Button>
          ) : null
        }
      >
        <label className="flex cursor-pointer items-start justify-between gap-4">
          <span>
            <span className="block text-sm font-medium">{t("Dùng phím tắt")}</span>
            <span className="text-muted-foreground block text-xs leading-snug text-pretty">
              {t("Tắt thì mọi phím tắt của sản phẩm ngừng chạy.")}
            </span>
          </span>
          <Switch checked={state.enabled} onCheckedChange={(enabled) => state.update({ enabled })} />
        </label>
        <label className="flex cursor-pointer items-start justify-between gap-4">
          <span>
            <span className="block text-sm font-medium">{t("Phím tắt một phím")}</span>
            <span className="text-muted-foreground block text-xs leading-snug text-pretty">
              {t(
                "Các phím như J, K, R, E, Shift N hay G rồi D. Tắt nếu bạn hay bấm nhầm hoặc dùng trình đọc màn hình; các tổ hợp có {mod} vẫn chạy.",
                { mod: platform === "mac" ? "⌘" : "Ctrl" },
              )}
            </span>
          </span>
          <Switch
            checked={state.singleKeys}
            disabled={!state.enabled}
            onCheckedChange={(singleKeys) => state.update({ singleKeys })}
          />
        </label>
      </SettingGroup>

      <SettingGroup
        title={t("Danh sách phím tắt")}
        description={t(
          "Mục Đi tới chỉ có trang bạn được vào. Mở nhanh danh sách này ở bất kỳ đâu bằng phím ?.",
        )}
        action={<Keyboard className="text-muted-foreground size-4 shrink-0" aria-hidden />}
      >
        <Input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={t("Tìm phím tắt")}
          aria-label={t("Tìm phím tắt")}
        />
        <ShortcutList query={query} columns={1} />
      </SettingGroup>
    </div>
  );
}
