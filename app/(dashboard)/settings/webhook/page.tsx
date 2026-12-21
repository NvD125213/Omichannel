import { ContentSection } from "@/components/content-section";
import { WebhookSettings } from "@/features/settings/webhook/webhook-list";

export default function WebhookPage() {
  return (
    <ContentSection
      title="Webhook"
      desc="Kết nối sự kiện hội thoại với hệ thống bên ngoài."
      innerClassName="w-full max-w- lg:max-w-none"
    >
      <WebhookSettings />
    </ContentSection>
  );
}
