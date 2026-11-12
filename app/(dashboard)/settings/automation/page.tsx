import { ContentSection } from "@/components/content-section";
import { AutomationSettings } from "@/features/settings/automation/automation-list";

export default function AutomationPage() {
  return (
    <ContentSection
      title="Tự động hóa"
      desc="Quy tắc tự chạy khi có hội thoại mới và macro một chạm cho nhân viên."
      innerClassName="w-full max-w- lg:max-w-none"
    >
      <AutomationSettings />
    </ContentSection>
  );
}
