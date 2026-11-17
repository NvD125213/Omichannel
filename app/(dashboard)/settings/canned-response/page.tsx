"use client";

import { useLocale } from "@/contexts/locale-context";
import { ContentSection } from "@/components/content-section";
import { CannedResponseList } from "@/features/settings/canned-response/components/canned-response-list";

export default function CannedResponsePage() {
  const { tx: i18n } = useLocale();
  return (
    <ContentSection
      title={i18n("Tin nhắn nhanh")}
      desc="Mẫu dùng chung cho nhân viên, chèn trong ô chat bằng dấu /."
      innerClassName="w-full max-w- lg:max-w-none"
    >
      <CannedResponseList />
    </ContentSection>
  );
}
