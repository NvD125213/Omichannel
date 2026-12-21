"use client";


import { useLocale } from "@/contexts/locale-context";
import { useEffect, type ComponentType } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { Bot, Clock, Star } from "lucide-react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { ContentSection } from "@/components/content-section";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { PermissionGuard } from "@/components/permission-guard";
import { PERMISSIONS } from "@/constants/permission";
import { useAuth } from "@/contexts/auth-context";
import { useGetTenants } from "@/hooks/tenant/use-get-tenant";
import {
  useGetOwnTenantSettings,
  useUpdateOwnTenantSettings,
} from "@/hooks/tenant/use-own-tenant-settings";
import { useMe } from "@/hooks/user/use-me";
import { cn } from "@/lib/utils";

const settingsTenantSchema = z.object({
  name: z.string(),
  description: z.string(),
  chatbot_enabled: z.boolean(),
  conversation_rating_enabled: z.boolean(),
  default_responder: z.enum(["bot", "agent"]),
  bot_handoff: z.boolean(),
  bot_human_request: z.boolean(),
  bot_memory: z.boolean(),
  bot_customer_memory: z.boolean(),
  bot_auto_lead: z.boolean(),
  bot_auto_task: z.boolean(),
  work_start: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Giờ không hợp lệ"),
  work_end: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Giờ không hợp lệ"),
  work_days: z.array(z.number().int().min(0).max(6)).min(1, "Chọn ít nhất một ngày"),
}).refine((values) => values.work_start < values.work_end, {
  path: ["work_end"],
  message: "Giờ kết thúc phải sau giờ bắt đầu",
});

const WEEKDAYS = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];
const DEFAULT_WORK_HOURS = { start: "08:00", end: "17:00", days: [0, 1, 2, 3, 4] };

const BOT_BEHAVIORS = [
  {
    name: "bot_handoff",
    label: "Tự chuyển cho nhân viên",
    description:
      "Bot bỏ phân công và mở hội thoại cho nhân viên khi AI đề nghị hoặc AI gặp lỗi.",
  },
  {
    name: "bot_human_request",
    label: "Nhận diện khách xin gặp người",
    description:
      'Khách nói "cho tôi gặp nhân viên" thì chuyển ngay, không chờ xin số điện thoại.',
  },
  {
    name: "bot_memory",
    label: "Nhớ hội thoại trước",
    description: "Bot dùng lịch sử và hồ sơ trí nhớ của khách để không hỏi lại.",
  },
  {
    name: "bot_customer_memory",
    label: "Nhớ khách qua nhiều kênh",
    description: "Dùng chung trí nhớ của một khách hàng trên mọi kênh chat.",
  },
  {
    name: "bot_auto_lead",
    label: "Tự thêm khách hàng tiềm năng",
    description:
      "Khách để lại SĐT hoặc email trong chat thì bot tạo lead, ghi rõ kênh, inbox và hội thoại.",
  },
  {
    name: "bot_auto_task",
    label: "Tự tạo công việc",
    description:
      "Khách xin gọi lại, báo giá, hẹn lịch, hoặc có lead mới kèm nhu cầu thì bot tạo việc cho nhân viên.",
  },
] as const;

type SettingsTenantValues = z.infer<typeof settingsTenantSchema>;

export default function SettingsTenantPage() {
  const { tx: i18n } = useLocale();
  const router = useRouter();
  const { data: user, isPending: isUserPending } = useMe();
  const { hasPermission } = useAuth();
  const isPlatformAdmin = user?.is_platform_admin === true;
  const tenantId = user?.tenant_id ?? "";
  const canView = hasPermission(PERMISSIONS.VIEW_OWN_TENANT_SETTINGS);
  const canEdit = hasPermission(PERMISSIONS.EDIT_OWN_TENANT_SETTINGS);
  const canLoad = !!tenantId && !isPlatformAdmin && (canView || canEdit);

  const { data: tenant, isLoading: isTenantLoading } = useGetTenants(
    {
      id: tenantId,
    },
    { enabled: canLoad },
  );

  const { data: settings, isLoading: isSettingsLoading } =
    useGetOwnTenantSettings(canLoad);

  const updateSettings = useUpdateOwnTenantSettings();

  const form = useForm<SettingsTenantValues>({
    resolver: zodResolver(settingsTenantSchema),
    defaultValues: {
      name: "",
      description: "",
      chatbot_enabled: true,
      conversation_rating_enabled: false,
      default_responder: "bot",
      bot_handoff: true,
      bot_human_request: true,
      bot_memory: true,
      bot_customer_memory: true,
      bot_auto_lead: true,
      bot_auto_task: true,
      work_start: DEFAULT_WORK_HOURS.start,
      work_end: DEFAULT_WORK_HOURS.end,
      work_days: DEFAULT_WORK_HOURS.days,
    },
  });

  useEffect(() => {
    if (isUserPending) return;
    if (isPlatformAdmin) {
      router.replace("/settings");
    }
  }, [isPlatformAdmin, isUserPending, router]);

  useEffect(() => {
    if (!tenant || !settings) return;
    form.reset({
      name: tenant.name || "",
      description: tenant.description || "",
      chatbot_enabled: Boolean(settings.chatbot_enabled),
      conversation_rating_enabled: Boolean(
        settings.conversation_rating_enabled,
      ),
      default_responder:
        settings.default_responder === "agent" ? "agent" : "bot",
      bot_handoff: settings.bot_handoff !== false,
      bot_human_request: settings.bot_human_request !== false,
      bot_memory: settings.bot_memory !== false,
      bot_customer_memory: settings.bot_customer_memory !== false,
      bot_auto_lead: settings.bot_auto_lead !== false,
      bot_auto_task: settings.bot_auto_task !== false,
      work_start: settings.work_hours?.start ?? DEFAULT_WORK_HOURS.start,
      work_end: settings.work_hours?.end ?? DEFAULT_WORK_HOURS.end,
      work_days: settings.work_hours?.days ?? DEFAULT_WORK_HOURS.days,
    });
  }, [tenant, settings, form]);

  function onSubmit(values: SettingsTenantValues) {
    if (!canEdit) return;
    updateSettings.mutate({
      conversation_rating_enabled: values.conversation_rating_enabled,
      chatbot_enabled: values.chatbot_enabled,
      default_responder: values.default_responder,
      bot_handoff: values.bot_handoff,
      bot_human_request: values.bot_human_request,
      bot_memory: values.bot_memory,
      bot_customer_memory: values.bot_customer_memory,
      bot_auto_lead: values.bot_auto_lead,
      bot_auto_task: values.bot_auto_task,
      work_hours: { start: values.work_start, end: values.work_end, days: values.work_days },
    });
  }

  const isLoading = isTenantLoading || isSettingsLoading;

  if (isUserPending || isPlatformAdmin) {
    return (
      <ContentSection
        title={i18n("Trạng thái doanh nghiệp")}
        desc="Thông tin doanh nghiệp hiện tại của bạn."
      >
        <div className="space-y-4">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
      </ContentSection>
    );
  }

  return (
    <ContentSection
      title={i18n("Trạng thái doanh nghiệp")}
      desc="Xem thông tin doanh nghiệp. Chỉnh chatbot, người phản hồi mặc định và đánh giá hội thoại khi có quyền cập nhật."
      innerClassName="lg:max-w-4xl"
    >
      {isLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
      ) : !tenant ? (
        <p className="text-sm text-muted-foreground">
          {i18n("Không tìm thấy thông tin doanh nghiệp của tài khoản này.")}
        </p>
      ) : !settings ? (
        <p className="text-sm text-muted-foreground">
          {i18n("Không lấy được cài đặt vận hành của doanh nghiệp.")}
        </p>
      ) : (
        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(onSubmit)}
            className="space-y-8 pb-4"
          >
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{i18n("Tên doanh nghiệp")}</FormLabel>
                  <FormControl>
                    <Input {...field} disabled />
                  </FormControl>
                  <FormDescription>
                    {i18n("Tên doanh nghiệp do quản trị nền tảng cấu hình.")}
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{i18n("Mô tả")}</FormLabel>
                  <FormControl>
                    <Input {...field} disabled />
                  </FormControl>
                  <FormDescription>
                    {i18n("Mô tả không thể chỉnh sửa tại đây.")}
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormItem>
              <FormLabel>{i18n("Trạng thái hoạt động")}</FormLabel>
              <div className="mt-1">
                <Badge
                  variant={tenant.is_active ? "outline" : "destructive"}
                  className={
                    tenant.is_active ? "border-green-500 text-green-600" : ""
                  }
                >
                  {tenant.is_active ? i18n("Đang hoạt động") : i18n("Ngừng hoạt động")}
                </Badge>
              </div>
              <FormDescription>
                {i18n("Trạng thái được lấy từ hệ thống, không thể chỉnh sửa tại đây.")}
              </FormDescription>
            </FormItem>

            <FormField
              control={form.control}
              name="default_responder"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{i18n("Người phản hồi mặc định")}</FormLabel>
                  <Select
                    value={field.value}
                    onValueChange={field.onChange}
                    disabled={!canEdit}
                  >
                    <FormControl>
                      <SelectTrigger className="w-full cursor-pointer">
                        <SelectValue placeholder={i18n("Chọn người phản hồi")} />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="bot">Bot</SelectItem>
                      <SelectItem value="agent">Agent</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormDescription>
                    {i18n("Cuộc hội thoại mới sẽ ưu tiên bot hoặc agent.")}
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="chatbot_enabled"
              render={({ field }) => (
                <ToggleSetting
                  icon={Bot}
                  label={i18n("Kích hoạt chatbot")}
                  description={i18n("Bật hoặc tắt chatbot cho doanh nghiệp này.")}
                  checked={field.value}
                  onCheckedChange={field.onChange}
                  disabled={!canEdit}
                />
              )}
            />

            {BOT_BEHAVIORS.map((item) => (
              <FormField
                key={item.name}
                control={form.control}
                name={item.name}
                render={({ field }) => (
                  <ToggleSetting
                    icon={Bot}
                    label={i18n(item.label)}
                    description={i18n(item.description)}
                    checked={field.value}
                    onCheckedChange={field.onChange}
                    disabled={!canEdit || !form.watch("chatbot_enabled")}
                  />
                )}
              />
            ))}

            <div className="space-y-3 rounded-xl border border-border/80 bg-muted/15 p-4">
              <div className="flex items-start gap-3">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-border/70 bg-background text-muted-foreground">
                  <Clock className="size-4" />
                </div>
                <div className="min-w-0 space-y-1.5">
                  <p className="text-sm font-semibold leading-none">{i18n("Giờ làm việc")}</p>
                  <p className="text-muted-foreground text-sm">
                    {i18n("Dùng để tính hạn công việc bot tạo khi khách không hẹn giờ: khách nhắn ngoài giờ thì hạn rơi vào đầu giờ làm kế tiếp.")}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-start gap-3 pl-0 sm:pl-[3.25rem]">
                <FormField
                  control={form.control}
                  name="work_start"
                  render={({ field }) => (
                    <FormItem className="w-32">
                      <FormLabel className="text-xs">{i18n("Bắt đầu")}</FormLabel>
                      <FormControl>
                        <Input type="time" disabled={!canEdit} {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="work_end"
                  render={({ field }) => (
                    <FormItem className="w-32">
                      <FormLabel className="text-xs">{i18n("Kết thúc")}</FormLabel>
                      <FormControl>
                        <Input type="time" disabled={!canEdit} {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="work_days"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs">{i18n("Ngày làm việc")}</FormLabel>
                      <div role="group" aria-label={i18n("Ngày làm việc")} className="flex flex-wrap gap-1">
                        {WEEKDAYS.map((label, day) => {
                          const on = field.value.includes(day);
                          return (
                            <Button
                              key={label}
                              type="button"
                              size="sm"
                              variant={on ? "default" : "outline"}
                              className="h-9 w-10 px-0"
                              aria-pressed={on}
                              disabled={!canEdit}
                              onClick={() =>
                                field.onChange(
                                  on
                                    ? field.value.filter((value) => value !== day)
                                    : [...field.value, day].sort((a, b) => a - b),
                                )
                              }
                            >
                              {i18n(label)}
                            </Button>
                          );
                        })}
                      </div>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </div>

            <FormField
              control={form.control}
              name="conversation_rating_enabled"
              render={({ field }) => (
                <ToggleSetting
                  icon={Star}
                  label={i18n("Đánh giá hội thoại (CSAT)")}
                  description={i18n("Cho phép khách hàng đánh giá sau khi kết thúc hội thoại.")}
                  checked={field.value}
                  onCheckedChange={field.onChange}
                  disabled={!canEdit}
                />
              )}
            />

            <PermissionGuard permission={PERMISSIONS.EDIT_OWN_TENANT_SETTINGS}>
              <Button
                type="submit"
                className="cursor-pointer"
                disabled={updateSettings.isPending}
              >
                {updateSettings.isPending ? i18n("Đang lưu...") : i18n("Lưu cài đặt")}
              </Button>
            </PermissionGuard>
          </form>
        </Form>
      )}
    </ContentSection>
  );
}

function ToggleSetting({
  icon: Icon,
  label,
  description,
  checked,
  onCheckedChange,
  disabled = false,
}: {
  icon: ComponentType<{ className?: string }>;
  label: string;
  description: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  disabled?: boolean;
}) {
  const { tx: i18n } = useLocale();
  return (
    <FormItem className="flex items-start justify-between gap-4 rounded-xl border border-border/80 bg-muted/15 p-4">
      <div className="flex min-w-0 items-start gap-3">
        <div
          className={cn(
            "flex size-10 shrink-0 items-center justify-center rounded-lg border",
            checked
              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
              : "border-border/70 bg-background text-muted-foreground",
          )}
        >
          <Icon className="size-4" />
        </div>
        <div className="min-w-0 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <FormLabel className="text-sm font-semibold leading-none">
              {i18n(label)}
            </FormLabel>
            <Badge
              variant="outline"
              className={cn(
                "h-5 border px-1.5 text-[10px] font-medium",
                checked
                  ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                  : "border-border bg-background text-muted-foreground",
              )}
            >
              {checked ? i18n("Đang bật") : i18n("Đã tắt")}
            </Badge>
          </div>
          <FormDescription className="text-xs leading-relaxed">
            {description}
          </FormDescription>
        </div>
      </div>
      <FormControl>
        <Switch
          checked={checked}
          onCheckedChange={onCheckedChange}
          disabled={disabled}
          className="mt-1 shrink-0"
        />
      </FormControl>
    </FormItem>
  );
}
