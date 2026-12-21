"use client";

import { useLocale } from "@/contexts/locale-context";
import { ContentSection } from "@/components/content-section";
import { ChatShiftsSettings } from "@/features/settings/chat-shifts/chat-shifts-settings";

export default function ChatShiftsPage() {
  const { tx: i18n } = useLocale();
  return (
    <ContentSection
      title={i18n("Ca trực")}
      desc="Xếp lịch ai trực ca nào. Kênh dùng chế độ Ca trực chỉ giao chat cho người đang trực."
      innerClassName="w-full max-w- lg:max-w-none"
    >
      <ChatShiftsSettings />
    </ContentSection>
  );
}
