"use client";

import { useLocale } from "@/contexts/locale-context";
import { ContentSection } from "@/components/content-section";
import { ZbsSettings } from "@/features/zalo-zbs/components/zbs-settings";

export default function ZaloZbsSettingsPage() {
  const { tx: i18n } = useLocale();
  return (
    <ContentSection
      title={i18n("ZBS và ZCC")}
      desc="Ví trả trước, mẫu tin ZBS nhân viên được dùng, và cấu hình gọi ra qua Zalo OA (ZCC)."
      innerClassName="w-full lg:max-w-4xl"
    >
      <ZbsSettings />
    </ContentSection>
  );
}
