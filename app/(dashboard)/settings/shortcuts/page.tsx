"use client";

import { ContentSection } from "@/components/content-section";
import { useLocale } from "@/contexts/locale-context";
import { ShortcutSettings } from "@/features/settings/shortcuts/shortcut-settings";

export default function ShortcutSettingsPage() {
  const { t } = useLocale();
  return (
    <ContentSection
      title={t("Phím tắt")}
      desc={t("Thao tác nhanh bằng bàn phím, chạy đúng trên cả Windows và macOS.")}
      innerClassName="lg:max-w-3xl"
    >
      <ShortcutSettings />
    </ContentSection>
  );
}
