"use client";


import { useLocale } from "@/contexts/locale-context";
import { Clock3, MessageCircle, Zap } from "lucide-react";
import { SettingsGuide } from "@/components/settings-guide";

function ChannelCardExample() {
  const { tx: i18n } = useLocale();
  return (
    <div className="space-y-2.5">
      <div className="flex items-center gap-2.5">
        <span className="flex size-9 items-center justify-center rounded-lg bg-violet-500/15 text-violet-600">
          <MessageCircle className="size-4" />
        </span>
        <div>
          <p className="text-sm font-semibold">{i18n("Website bán hàng")}</p>
          <p className="text-muted-foreground text-[11px]">{i18n("Web Widget · Hoạt động")}</p>
        </div>
      </div>
      <div className="space-y-1 border-t pt-2 text-xs">
        <p className="flex items-center gap-1.5"><Zap className="size-3 text-emerald-600" /> {i18n("Phân công tự động: Bật")}</p>
        <p className="flex items-center gap-1.5"><Clock3 className="size-3 text-emerald-600" /> {i18n("Giờ làm việc: 08:30 - 17:30")}</p>
        <p className="flex items-center gap-1.5"><MessageCircle className="size-3 text-muted-foreground" /> {i18n("Lời chào: Tắt")}</p>
      </div>
    </div>
  );
}

export function ChannelGuide() {
  const { tx: i18n } = useLocale();
  return (
    <SettingsGuide
      id="channel"
      title={i18n("Hướng dẫn: kết nối một kênh chat")}
      intro="Mỗi kênh là một nơi khách nhắn tin cho bạn (website, Zalo OA, email...). Hội thoại của mọi kênh về chung một hộp thư."
      steps={[
        { title: "Bấm Tạo kênh và chọn loại kênh", body: "Website cho khung chat nhúng, Zalo OA cho Official Account, hoặc Email, Telegram, LINE..." },
        { title: "Điền thông tin kênh", body: "Mỗi loại cần thông tin khác nhau; màn hình sẽ chỉ rõ từng ô. Zalo OA có hướng dẫn riêng từng bước." },
        { title: "Gán nhân viên phụ trách", body: "Nhân viên chỉ thấy hội thoại của kênh mình được gán. Quản trị viên thấy tất cả." },
        { title: "Tinh chỉnh bằng nút Cài đặt nâng cao", body: "Đặt giờ làm việc, tin nhắn ngoài giờ, lời chào và tự động phân công cho từng kênh." },
      ]}
      example={<ChannelCardExample />}
      exampleCaption="Một kênh sau khi thiết lập"
    />
  );
}
