"use client";

import { useLocale } from "@/contexts/locale-context";
import type { Locale } from "@/lib/i18n/translate";
import { toast } from "sonner";
import { OptionCard, SettingGroup } from "./setting-primitives";

const OPTIONS: { value: Locale; name: string; nativeHint: string }[] = [
  { value: "vi", name: "Tiếng Việt", nativeHint: "Vietnamese" },
  { value: "en", name: "English", nativeHint: "Tiếng Anh" },
];

/** Tên ngôn ngữ giữ nguyên chữ của ngôn ngữ đó, để vẫn nhận ra khi giao diện đang ở ngôn ngữ kia. */
export function LanguageSection() {
  const { locale, setLocale, t } = useLocale();

  return (
    <SettingGroup
      title={t("Ngôn ngữ")}
      description={t(
        "Ngôn ngữ của menu, trang này và các màn hình đã có bản dịch. Lưu trên trình duyệt này.",
      )}
    >
      <div role="group" aria-label={t("Ngôn ngữ")} className="grid grid-cols-1 gap-2.5 min-[420px]:grid-cols-2">
        {OPTIONS.map((option) => (
          <OptionCard
            key={option.value}
            selected={locale === option.value}
            onSelect={() => {
              if (option.value === locale) return;
              setLocale(option.value);
              toast.success(
                option.value === "en" ? "Switched to English" : "Đã đổi sang tiếng Việt",
              );
            }}
            className="p-3"
          >
            <div className="pr-5">
              <div className="text-sm font-medium">{option.name}</div>
              <div className="text-muted-foreground text-xs leading-snug">{option.nativeHint}</div>
            </div>
          </OptionCard>
        ))}
      </div>
    </SettingGroup>
  );
}
