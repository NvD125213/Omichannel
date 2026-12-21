"use client";

import { useLocale } from "@/contexts/locale-context";
import { ContentSection } from "@/components/content-section";
import { NotificationPreferencesForm } from "@/features/settings/notifications/notification-preferences";

export default function NotificationsPage() {
  const { tx: i18n } = useLocale();
  return (
    <ContentSection
      title={i18n("Thông báo")}
      desc="Chọn loại thông báo bạn muốn nhận. Thay đổi được lưu ngay và áp dụng trên mọi thiết bị."
    >
      <NotificationPreferencesForm />
    </ContentSection>
  );
}
