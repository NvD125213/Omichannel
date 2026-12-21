"use client";

import { useLocale } from "@/contexts/locale-context";
import { ContentSection } from "@/components/content-section";
import { AiPrivacySettings } from "@/features/settings/ai-privacy/ai-privacy-settings";

export default function AiPrivacyPage() {
  const { tx: i18n } = useLocale();
  return (
    <ContentSection
      title={i18n("Bảo vệ dữ liệu khi dùng AI")}
      desc="Che số điện thoại, email, địa chỉ của khách trước khi gửi cho AI, điền lại khi AI trả lời."
      innerClassName="lg:max-w-4xl"
    >
      <AiPrivacySettings />
    </ContentSection>
  );
}
