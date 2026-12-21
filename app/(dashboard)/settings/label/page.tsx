"use client";

import { useLocale } from "@/contexts/locale-context";
import { ContentSection } from "@/components/content-section";
import LabelList from "@/features/settings/label/components/label-list";

export default function LabelPage() {
  const { tx: i18n } = useLocale();
  return (
    <ContentSection
      title={i18n("Danh sách label")}
      desc="Quản lý label để phân loại tin nhắn."
      innerClassName="w-full max-w- lg:max-w-none"
    >
      <LabelList />
    </ContentSection>
  );
}
