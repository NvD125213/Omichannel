"use client";

import { useLocale } from "@/contexts/locale-context";
import { ContentSection } from "@/components/content-section";
import AgentList from "@/features/settings/agent/components/agent-list";

export default function AgentPage() {
  const { tx: i18n } = useLocale();
  return (
    <ContentSection
      title={i18n("Danh sách nhân sự hỗ trợ")}
      desc="Nhân sự hỗ trợ là thành viên trong nhóm hỗ trợ khách hàng của bạn, người có thể xem và trả lời tin nhắn của người dùng."
      innerClassName="w-full max-w- lg:max-w-none"
    >
      <AgentList />
    </ContentSection>
  );
}
