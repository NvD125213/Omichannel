"use client";

import { useLocale } from "@/contexts/locale-context";
import { ContentSection } from "@/components/content-section";
import { AutomationSettings } from "@/features/settings/automation/automation-list";

export default function AutomationPage() {
  const { tx: i18n } = useLocale();
  return (
    <ContentSection
      title={i18n("Tự động hóa")}
      desc="Quy tắc tự chạy khi có hội thoại mới và macro một chạm cho nhân viên."
      innerClassName="w-full max-w- lg:max-w-none"
    >
      <AutomationSettings />
    </ContentSection>
  );
}
