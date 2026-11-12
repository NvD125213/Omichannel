import { ContentSection } from "@/components/content-section";
import { ChatShiftsSettings } from "@/features/settings/chat-shifts/chat-shifts-settings";

export default function ChatShiftsPage() {
  return (
    <ContentSection
      title="Ca trực"
      desc="Xếp lịch ai trực ca nào. Kênh dùng chế độ Ca trực chỉ giao chat cho người đang trực."
      innerClassName="w-full max-w- lg:max-w-none"
    >
      <ChatShiftsSettings />
    </ContentSection>
  );
}
