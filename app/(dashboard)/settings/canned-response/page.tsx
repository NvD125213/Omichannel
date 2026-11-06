import { ContentSection } from "@/components/content-section";
import { CannedResponseList } from "@/features/settings/canned-response/components/canned-response-list";

export default function CannedResponsePage() {
  return (
    <ContentSection
      title="Câu trả lời mẫu"
      desc="Mẫu dùng chung cho nhân viên, chèn trong ô chat bằng dấu /."
      innerClassName="w-full max-w- lg:max-w-none"
    >
      <CannedResponseList />
    </ContentSection>
  );
}
