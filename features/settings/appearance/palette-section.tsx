"use client";

import { Button } from "@/components/ui/button";
import { useAppearance } from "@/contexts/appearance-context";
import { useLocale } from "@/contexts/locale-context";
import {
  DEFAULT_APPEARANCE,
  PALETTES,
  buildThemeVars,
  type ThemeMode,
} from "@/lib/appearance/theme-engine";
import { Upload } from "lucide-react";
import * as React from "react";
import { ImportThemeDialog } from "./import-theme-dialog";
import { OptionCard, SettingGroup, ThemeThumb } from "./setting-primitives";

export function PaletteSection({ mode }: { mode: ThemeMode }) {
  const { state, setPreset, setImported } = useAppearance();
  const { t } = useLocale();
  const [importOpen, setImportOpen] = React.useState(false);

  const thumbs = React.useMemo(
    () =>
      PALETTES.map((palette) => ({
        palette,
        vars: buildThemeVars(
          { ...DEFAULT_APPEARANCE, preset: palette.value },
          mode,
        ),
      })),
    [mode],
  );
  const importedVars = React.useMemo(
    () =>
      state.imported
        ? buildThemeVars(
            { ...DEFAULT_APPEARANCE, imported: state.imported },
            mode,
          )
        : null,
    [state.imported, mode],
  );

  return (
    <SettingGroup
      title={t("Bảng màu")}
      description={t(
        "Bộ màu nền của toàn ứng dụng. Chọn một bảng rồi tinh chỉnh tiếp ở các mục bên dưới; chọn bảng khác sẽ xóa các chỉnh màu đã làm.",
      )}
    >
      {/* Theo bề rộng của chính khối này (không phải của màn hình): hẹp thì 2 cột để tên bảng màu không bị cắt */}
      <div className="@container">
        <div
          role="group"
          aria-label={t("Bảng màu")}
          className="grid grid-cols-2 gap-2.5 @md:grid-cols-3"
        >
          {thumbs.map(({ palette, vars }) => (
            <OptionCard
              key={palette.value}
              selected={!state.imported && state.preset === palette.value}
              onSelect={() => setPreset(palette.value)}
              className="space-y-2"
            >
              <ThemeThumb vars={vars} />
              <div className="truncate text-sm font-medium">{t(palette.name)}</div>
            </OptionCard>
          ))}
          {importedVars ? (
            <OptionCard
              selected
              onSelect={() => undefined}
              className="space-y-2"
            >
              <ThemeThumb vars={importedVars} />
              <div className="truncate text-sm font-medium">{t("Màu đã nhập")}</div>
            </OptionCard>
          ) : null}
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setImportOpen(true)}
        >
          <Upload className="size-3.5" />
          {t("Nhập màu từ CSS")}
        </Button>
        {state.imported ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setImported(null)}
          >
            {t("Bỏ màu đã nhập")}
          </Button>
        ) : null}
      </div>
      <ImportThemeDialog
        open={importOpen}
        onOpenChange={setImportOpen}
        onImport={setImported}
      />
    </SettingGroup>
  );
}
