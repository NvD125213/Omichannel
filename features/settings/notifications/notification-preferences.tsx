"use client";


import { useLocale } from "@/contexts/locale-context";
import { Switch } from "@/components/ui/switch";
import {
  notificationService,
  type NotificationPreferences,
} from "@/services/notification/services";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

const PREFERENCES_KEY = ["notification-preferences"];

type Channel = keyof NotificationPreferences;

const IN_APP_OPTIONS = [
  {
    key: "mention",
    label: "Được nhắc tên",
    description: "Đồng nghiệp gõ @tên bạn trong ticket, ghi chú khách hàng hoặc ghi chú hội thoại.",
  },
  {
    key: "message",
    label: "Tin nhắn mới",
    description: "Khách hàng gửi tin nhắn trong hội thoại bạn phụ trách.",
  },
  {
    key: "conversation_assigned",
    label: "Phân công hội thoại",
    description: "Bạn được giao phụ trách một hội thoại.",
  },
  {
    key: "conversation_waiting",
    label: "Hội thoại chờ nhân viên",
    description:
      "Khách nhắn vào hội thoại chưa ai nhận ở kênh của bạn, hoặc AI chuyển hội thoại cho nhân viên.",
  },
  {
    key: "ticket_update",
    label: "Ticket",
    description:
      "Ticket được giao, đổi trạng thái, có bình luận, chuyển bước trong luồng, sắp hoặc đã trễ hạn SLA.",
  },
  {
    key: "work_task",
    label: "Công việc",
    description:
      "AI tạo việc mới (gọi lại, gửi báo giá, hẹn lịch), bạn được giao việc, việc sắp đến hạn hoặc quá hạn.",
  },
  {
    key: "call",
    label: "Cuộc gọi nhỡ",
    description: "Có cuộc gọi đến máy nhánh của bạn mà không ai nghe.",
  },
  {
    key: "rating",
    label: "Đánh giá của khách",
    description:
      "Khách chấm điểm hội thoại bạn phụ trách. Quản trị viên nhận thêm khi điểm thấp (1–2 sao).",
  },
  {
    key: "broadcast",
    label: "Broadcast",
    description: "Đợt nhắn hàng loạt bạn tạo đã gửi xong hoặc phải dừng vì lỗi.",
  },
  {
    key: "system",
    label: "Hệ thống",
    description:
      "Thông báo chung từ quản trị viên và cảnh báo hạn mức gói (ví dụ hết lượt AI trong tháng). Cảnh báo về an toàn tài khoản luôn được gửi.",
  },
];

const EMAIL_OPTIONS = [
  {
    key: "ticket_update",
    label: "Ticket qua email",
    description: "Gửi thêm email tới địa chỉ trong hồ sơ của bạn.",
  },
];

interface OptionRowProps {
  label: string;
  description: string;
  checked: boolean;
  disabled: boolean;
  onChange: (value: boolean) => void;
}

function OptionRow({
  label,
  description,
  checked,
  disabled,
  onChange,
}: OptionRowProps) {
  const { tx: i18n } = useLocale();
  return (
    <div className="flex items-center justify-between gap-4 rounded-lg border p-4">
      <div className="space-y-0.5">
        <p className="font-medium">{i18n(label)}</p>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
      <Switch
        aria-label={i18n(label)}
        checked={checked}
        disabled={disabled}
        onCheckedChange={onChange}
      />
    </div>
  );
}

export function NotificationPreferencesForm() {
  const { tx: i18n } = useLocale();
  const queryClient = useQueryClient();
  const { data, isLoading, isError } = useQuery({
    queryKey: PREFERENCES_KEY,
    queryFn: notificationService.getPreferences,
  });

  const mutation = useMutation({
    mutationFn: notificationService.updatePreferences,
    onSuccess: (saved) => {
      queryClient.setQueryData(PREFERENCES_KEY, saved);
      toast.success(i18n("Đã lưu tùy chọn thông báo"));
    },
    onError: (error) => {
      toast.error(
        error instanceof Error ? error.message : "Không lưu được tùy chọn",
      );
    },
  });

  if (isLoading) {
    return <Loader2 className="size-5 animate-spin text-muted-foreground" />;
  }

  if (isError || !data) {
    return (
      <p className="text-sm text-destructive">
        {i18n("Không lấy được tùy chọn thông báo.")}
      </p>
    );
  }

  const toggle = (channel: Channel, key: string, value: boolean) =>
    mutation.mutate({ [channel]: { [key]: value } });

  return (
    <div className="max-w-xl space-y-8">
      <section className="space-y-3">
        <h3 className="text-lg font-medium">{i18n("Trong ứng dụng")}</h3>
        {IN_APP_OPTIONS.map((option) => (
          <OptionRow
            key={option.key}
            label={i18n(option.label)}
            description={i18n(option.description)}
            checked={data.in_app[option.key] ?? true}
            disabled={mutation.isPending}
            onChange={(value) => toggle("in_app", option.key, value)}
          />
        ))}
      </section>
      <section className="space-y-3">
        <h3 className="text-lg font-medium">Email</h3>
        {EMAIL_OPTIONS.map((option) => (
          <OptionRow
            key={option.key}
            label={i18n(option.label)}
            description={i18n(option.description)}
            checked={data.email[option.key] ?? false}
            disabled={mutation.isPending}
            onChange={(value) => toggle("email", option.key, value)}
          />
        ))}
      </section>
    </div>
  );
}
