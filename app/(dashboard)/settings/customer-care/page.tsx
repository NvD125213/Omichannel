import { ContentSection } from "@/components/content-section";
import { CustomerCareSettings } from "@/features/settings/customer-care/customer-care-settings";

export default function CustomerCareSettingsPage() {
  return (
    <ContentSection
      title="Chăm sóc khách hàng"
      desc="Quy tắc liên hệ định kỳ, nhóm phụ trách và kiểu khách hàng của doanh nghiệp."
      innerClassName="w-full lg:max-w-4xl"
    >
      <CustomerCareSettings />
    </ContentSection>
  );
}
