"use client";

import { useLocale } from "@/contexts/locale-context";
import { ContentSection } from "@/components/content-section";
import { CustomAttributeSettings } from "@/features/settings/custom-attribute/custom-attribute-list";

export default function CustomAttributePage() {
  const { tx: i18n } = useLocale();
  return (
    <ContentSection
      title={i18n("Thuộc tính tùy chỉnh")}
      desc="Trường thông tin thêm cho hội thoại và khách hàng trong kênh chat."
      innerClassName="w-full max-w- lg:max-w-none"
    >
      <CustomAttributeSettings />
    </ContentSection>
  );
}
