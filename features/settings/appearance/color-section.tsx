"use client";

import { Button } from "@/components/ui/button";
import { useAppearance } from "@/contexts/appearance-context";
import {
  BRAND_SWATCHES,
  buildThemeVars,
  normalizeHex,
  type PageBackgroundStyle,
  type SidebarColorStyle,
  type ThemeMode,
} from "@/lib/appearance/theme-engine";
import { cn } from "@/lib/utils";
import { Check } from "lucide-react";
import * as React from "react";
import { ColorField } from "./color-field";
import {
  OptionCard,
  SettingGroup,
  SubLabel,
  ThemeThumb,
} from "./setting-primitives";

const SIDEBAR_STYLES: { value: SidebarColorStyle; label: string }[] = [
  { value: "palette", label: "Theo bảng màu" },
  { value: "brand", label: "Theo màu chủ đạo" },
  { value: "neutral", label: "Trung tính" },
];

const PAGE_BACKGROUNDS: { value: PageBackgroundStyle; label: string }[] = [
  { value: "palette", label: "Theo bảng màu" },
  { value: "flat", label: "Nền phẳng" },
  { value: "brand", label: "Chuyển sắc nhẹ" },
];

export function ColorSection({ mode }: { mode: ThemeMode }) {
  const { state, setBrand, setSidebarStyle, setPageBackground, resolveHex } =
    useAppearance();

  // Mỗi phương án vẽ thử đúng bộ màu sẽ có nếu chọn nó (giữ nguyên các lựa chọn khác)
  const sidebarThumbs = React.useMemo(
    () =>
      SIDEBAR_STYLES.map((option) => ({
        ...option,
        vars: buildThemeVars({ ...state, sidebarStyle: option.value }, mode),
      })),
    [state, mode],
  );
  const backgroundThumbs = React.useMemo(
    () =>
      PAGE_BACKGROUNDS.map((option) => ({
        ...option,
        vars: buildThemeVars({ ...state, pageBackground: option.value }, mode),
      })),
    [state, mode],
  );

  const currentPrimary = state.brand ?? resolveHex(mode, "primary");

  return (
    <SettingGroup
      title="Màu chủ đạo và phối màu"
      description="Chọn một màu thương hiệu: nút bấm, liên kết, viền khi chọn, thanh menu và nền sẽ đổi theo."
    >
      <div>
        <SubLabel hint="Bấm một màu gợi ý hoặc chọn màu riêng.">
          Màu chủ đạo
        </SubLabel>
        <div
          role="group"
          aria-label="Màu chủ đạo gợi ý"
          className="flex flex-wrap gap-2"
        >
          {BRAND_SWATCHES.map((swatch) => {
            const selected = state.brand === normalizeHex(swatch.value);
            return (
              <button
                key={swatch.value}
                type="button"
                aria-pressed={selected}
                aria-label={swatch.name}
                title={swatch.name}
                onClick={() => setBrand(swatch.value)}
                className={cn(
                  "focus-visible:ring-ring/50 flex size-8 cursor-pointer items-center justify-center rounded-full border-2 outline-none transition-transform hover:scale-110 focus-visible:ring-[3px]",
                  selected
                    ? "border-foreground"
                    : "border-transparent ring-1 ring-black/10 dark:ring-white/15",
                )}
                style={{ backgroundColor: swatch.value }}
              >
                {selected ? (
                  <Check
                    className="size-4 text-white drop-shadow"
                    strokeWidth={3}
                  />
                ) : null}
              </button>
            );
          })}
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <ColorField
            label="Màu chủ đạo riêng"
            value={currentPrimary}
            onChange={setBrand}
          />
          {state.brand ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setBrand(null)}
            >
              Dùng màu của bảng màu
            </Button>
          ) : (
            <span className="text-muted-foreground text-xs">
              Đang dùng màu của bảng màu
            </span>
          )}
        </div>
      </div>

      <div>
        <SubLabel hint="Màu của thanh menu bên trái.">Thanh menu</SubLabel>
        <div
          role="group"
          aria-label="Màu thanh menu"
          className="grid grid-cols-3 gap-2.5"
        >
          {sidebarThumbs.map((option) => (
            <OptionCard
              key={option.value}
              selected={state.sidebarStyle === option.value}
              onSelect={() => setSidebarStyle(option.value)}
              className="space-y-2"
            >
              <ThemeThumb vars={option.vars} focus="sidebar" />
              <div className="text-xs font-medium">{option.label}</div>
            </OptionCard>
          ))}
        </div>
      </div>

      <div>
        <SubLabel hint="Màu phía sau nội dung các trang.">Nền trang</SubLabel>
        <div
          role="group"
          aria-label="Nền trang"
          className="grid grid-cols-3 gap-2.5"
        >
          {backgroundThumbs.map((option) => (
            <OptionCard
              key={option.value}
              selected={state.pageBackground === option.value}
              onSelect={() => setPageBackground(option.value)}
              className="space-y-2"
            >
              <ThemeThumb vars={option.vars} focus="page" />
              <div className="text-xs font-medium">{option.label}</div>
            </OptionCard>
          ))}
        </div>
      </div>
    </SettingGroup>
  );
}
