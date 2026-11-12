import { ContentSection } from "@/components/content-section";
import { ChatDistributionSettings } from "@/features/settings/chat-distribution/chat-distribution-settings";

export default function ChatDistributionPage() {
  return (
    <ContentSection
      title="Chia chat"
      desc="Chọn cách chat mới đến tay nhân viên: tự nhận hoặc do quản trị viên gán."
      innerClassName="w-full max-w- lg:max-w-none"
    >
      <ChatDistributionSettings />
    </ContentSection>
  );
}
