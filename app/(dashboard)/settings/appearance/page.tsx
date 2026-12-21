"use client";

import { Separator } from "@/components/ui/separator";
import { useLocale } from "@/contexts/locale-context";
import { AppearanceSettings } from "@/features/settings/appearance/appearance-settings";

/**
 * Không dùng ContentSection: vùng bọc của nó có overflow nhưng không thật sự cuộn, mà `position: sticky`
 * bám vào tổ tiên gần nhất có overflow nên khung xem trước sẽ không bao giờ dính. Tiêu đề ở đây giữ
 * nguyên kiểu; `data-sticky-page` báo cho globals.css biết để <main> của layout settings thôi làm vùng cuộn.
 */
export default function AppearancePage() {
  const { t } = useLocale();
  return (
    <div data-sticky-page className="pb-12">
      <h3 className="text-lg font-medium text-balance">{t("Giao diện")}</h3>
      <p className="text-muted-foreground text-sm text-pretty">
        {t(
          "Chế độ sáng tối, màu sắc, bo góc, phông chữ, ngôn ngữ và thanh menu. Thay đổi hiện ngay trong khung xem trước và được lưu trên trình duyệt này.",
        )}
      </p>
      <Separator className="my-4" />
      <AppearanceSettings />
    </div>
  );
}
