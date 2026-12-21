"use client";

import { FONT_OPTIONS, FONT_SIZE_OPTIONS } from "@/config/app-fonts";
import { useFont } from "@/contexts/font-context";
import { useLocale } from "@/contexts/locale-context";
import { OptionCard, SettingGroup, SubLabel } from "./setting-primitives";

export function TypographySection() {
  const { tx: i18n } = useLocale();
  const { font, setFont, fontSize, setFontSize } = useFont();
  const { t } = useLocale();

  return (
    <SettingGroup
      title={t("Chữ")}
      description={t(
        "Phông chữ và cỡ chữ của toàn bộ giao diện làm việc. Mọi phông đều có đủ dấu tiếng Việt.",
      )}
    >
      <div>
        <SubLabel hint={t("Phông chỉ được tải khi bạn chọn nên không làm chậm trang.")}>
          {t("Phông chữ")}
        </SubLabel>
        <div
          role="group"
          aria-label={t("Phông chữ")}
          className="grid grid-cols-1 gap-2.5 min-[420px]:grid-cols-2"
        >
          {FONT_OPTIONS.map((option) => (
            <OptionCard
              key={option.value}
              selected={font === option.value}
              onSelect={() => setFont(option.value)}
              className="space-y-1"
            >
              <div
                className="truncate pr-5 text-xl leading-tight"
                style={{ fontFamily: option.sample }}
              >
                {i18n("Aa Ăă Ơơ Ưư")}
              </div>
              <div className="text-sm font-medium break-words">{t(option.label)}</div>
              <div className="text-muted-foreground text-xs leading-snug break-words">
                {t(option.hint)}
              </div>
            </OptionCard>
          ))}
        </div>
      </div>

      <div>
        <SubLabel hint={t("Phóng to hoặc thu nhỏ toàn bộ chữ và khoảng cách.")}>
          {t("Cỡ chữ")}
        </SubLabel>
        <div
          role="group"
          aria-label={t("Cỡ chữ")}
          className="grid grid-cols-4 gap-2.5"
        >
          {FONT_SIZE_OPTIONS.map((option) => (
            <OptionCard
              key={option.value}
              selected={fontSize === option.value}
              onSelect={() => setFontSize(option.value)}
              className="flex flex-col items-center gap-1 px-1 py-2.5"
            >
              {/* Cỡ mẫu tính bằng px để không bị nhân đôi với cỡ gốc đang áp dụng */}
              <span
                aria-hidden
                className="flex h-6 items-end font-semibold leading-none"
                style={{ fontSize: `${option.percent * 0.16}px` }}
              >
                Aa
              </span>
              <span className="text-center text-xs leading-tight font-medium break-words">{t(option.label)}</span>
              <span className="text-muted-foreground text-[11px]">
                {option.percent}%
              </span>
            </OptionCard>
          ))}
        </div>
      </div>
    </SettingGroup>
  );
}
