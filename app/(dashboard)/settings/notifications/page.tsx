import { ContentSection } from "@/components/content-section";
import { NotificationPreferencesForm } from "@/features/settings/notifications/notification-preferences";

export default function NotificationsPage() {
  return (
    <ContentSection
      title="Thông báo"
      desc="Chọn loại thông báo bạn muốn nhận. Thay đổi được lưu ngay và áp dụng trên mọi thiết bị."
    >
      <NotificationPreferencesForm />
    </ContentSection>
  );
}
