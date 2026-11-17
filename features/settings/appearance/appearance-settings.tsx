"use client";

import { Button } from "@/components/ui/button";
import { useAppearance } from "@/contexts/appearance-context";
import { useLocale } from "@/contexts/locale-context";
import { useFont } from "@/contexts/font-context";
import { useSidebarConfig } from "@/contexts/sidebar-context";
import type { ThemeMode } from "@/lib/appearance/theme-engine";
import { RotateCcw } from "lucide-react";
import { useTheme } from "next-themes";
import * as React from "react";
import { toast } from "sonner";
import { AdvancedColorSection } from "./advanced-color-section";
import { AppearancePreview } from "./appearance-preview";
import { ColorSection } from "./color-section";
import { LanguageSection } from "./language-section";
import { ModeSection } from "./mode-section";
import { PaletteSection } from "./palette-section";
import { ShapeSection } from "./shape-section";
import { SidebarLayoutSection } from "./sidebar-layout-section";
import { TypographySection } from "./typography-section";

/**
 * Trang Giao diện: mọi tùy chỉnh hiển thị của người dùng nằm ở đây. Bên trái là các mục chỉnh,
 * bên phải là khung xem trước trực tiếp (dính khi cuộn trên màn rộng, nằm trên cùng trên màn hẹp).
 */
export function AppearanceSettings() {
  const { resolvedTheme, setTheme } = useTheme();
  const appearance = useAppearance();
  const { t } = useLocale();
  const font = useFont();
  const { resetConfig } = useSidebarConfig();

  // Chế độ đang xem/chỉnh. Mặc định theo chế độ thật của ứng dụng; người dùng có thể xem thử chế độ
  // kia ngay trong khung xem trước (và chỉnh màu cho chế độ đó) mà không đổi giao diện thật.
  const appMode: ThemeMode = resolvedTheme === "dark" ? "dark" : "light";
  const [forcedMode, setForcedMode] = React.useState<ThemeMode | null>(null);
  React.useEffect(() => setForcedMode(null), [appMode]);
  const mode = forcedMode ?? appMode;

  const handleReset = () => {
    appearance.reset();
    resetConfig();
    font.reset();
    setTheme("system");
    toast.success(t("Đã khôi phục giao diện mặc định"));
  };

  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(24rem,28rem)] xl:items-start">
      {/* Dính khi cuộn; cao quá màn hình thì tự cuộn bên trong để không bị cắt mất phần dưới */}
      <div className="xl:sticky xl:top-20 xl:order-2 xl:max-h-[calc(100svh-6.5rem)] xl:overflow-y-auto xl:rounded-xl">
        <AppearancePreview
          mode={mode}
          onModeChange={setForcedMode}
          vars={appearance.vars[mode]}
        />
      </div>

      <div className="min-w-0 space-y-4 xl:order-1">
        <LanguageSection />
        <ModeSection />
        <PaletteSection mode={mode} />
        <ColorSection mode={mode} />
        <AdvancedColorSection mode={mode} onModeChange={setForcedMode} />
        <ShapeSection />
        <TypographySection />
        <SidebarLayoutSection />

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <p className="text-muted-foreground min-w-0 flex-1 text-xs leading-snug text-pretty">
            {t("Thay đổi được áp dụng ngay và lưu trên trình duyệt này.")}
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="shrink-0"
            onClick={handleReset}
          >
            <RotateCcw className="size-3.5" />
            {t("Khôi phục mặc định")}
          </Button>
        </div>
      </div>
    </div>
  );
}
