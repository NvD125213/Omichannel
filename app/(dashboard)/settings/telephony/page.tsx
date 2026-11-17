"use client";

import { useLocale } from "@/contexts/locale-context";
import { ContentSection } from "@/components/content-section";
import { TelephonySettings } from "@/features/settings/telephony/telephony-settings";

export default function CannedResponsePage() {
  const { tx: i18n } = useLocale();
  return (
    <ContentSection
      title={i18n("Tổng đài")}
      desc="Kết nối tổng đài và gán extension cho nhân viên."
      innerClassName="w-full max-w- lg:max-w-none"
    >
      <TelephonySettings />
    </ContentSection>
  );
}
