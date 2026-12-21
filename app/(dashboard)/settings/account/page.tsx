"use client";

import { useLocale } from "@/contexts/locale-context";
import { ContentSection } from "@/components/content-section";
import { SettingGroup } from "@/features/settings/appearance/setting-primitives";
import { ChangePasswordForm } from "@/features/settings/security/change-password-form";
import { TwoFactorSettings } from "@/features/settings/security/two-factor-settings";

export default function AccountSecurityPage() {
  const { tx: i18n } = useLocale();
  return (
    <ContentSection
      title={i18n("Bảo mật tài khoản")}
      desc="Mật khẩu và lớp xác thực thứ hai khi đăng nhập."
      innerClassName="lg:max-w-2xl"
    >
      <div className="space-y-4">
        <SettingGroup
          title={i18n("Mật khẩu")}
          description={i18n("Dùng mật khẩu riêng cho hệ thống này, không trùng với email hay tài khoản khác.")}
        >
          <ChangePasswordForm />
        </SettingGroup>
        <SettingGroup
          title={i18n("Xác thực hai lớp")}
          description={i18n("Ngoài mật khẩu, mỗi lần đăng nhập cần thêm mã từ ứng dụng xác thực trên điện thoại.")}
        >
          <TwoFactorSettings />
        </SettingGroup>
      </div>
    </ContentSection>
  );
}
