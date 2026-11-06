import { ContentSection } from "@/components/content-section";
import { TwoFactorSettings } from "@/features/settings/security/two-factor-settings";

export default function AccountSecurityPage() {
  return (
    <ContentSection
      title="Bảo mật tài khoản"
      desc="Bảo vệ tài khoản bằng lớp xác thực thứ hai khi đăng nhập."
    >
      <TwoFactorSettings />
    </ContentSection>
  );
}
