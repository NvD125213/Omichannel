"use client";


import { useLocale } from "@/contexts/locale-context";
import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  useCreateSla,
  useUpdateSla,
} from "@/hooks/ticket/ticket-slas/use-ticket-sla";
import { useListUser } from "@/hooks/user/use-list-user";
import type { Sla } from "@/services/ticket/ticket-slas/services";

export const SLA_PRIORITIES = [
  { value: "low", label: "Thấp" },
  { value: "medium", label: "Trung bình" },
  { value: "high", label: "Cao" },
  { value: "urgent", label: "Khẩn cấp" },
  { value: "critical", label: "Nghiêm trọng" },
];

const WEEK_DAYS = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];
const NO_ESCALATION = "__none__";

const slaFormSchema = z
  .object({
    name: z.string().trim().min(1, "Vui lòng nhập tên SLA").max(255),
    description: z.string().optional(),
    priority: z.string().min(1, "Vui lòng chọn mức ưu tiên"),
    response_time: z.number().int().min(1, "Tối thiểu 1 phút"),
    resolution_time: z.number().int().min(1, "Tối thiểu 1 phút"),
    warning_minutes: z.number().int().min(0, "Không được âm"),
    use_business_hours: z.boolean(),
    work_start: z.string().min(1, "Vui lòng nhập giờ"),
    work_end: z.string().min(1, "Vui lòng nhập giờ"),
    work_days: z.array(z.number()).min(1, "Chọn ít nhất một ngày"),
    escalation_user_id: z.string().optional(),
    is_active: z.boolean(),
  })
  .refine((data) => data.resolution_time >= data.response_time, {
    message: "Thời gian xử lý không được nhỏ hơn thời gian phản hồi",
    path: ["resolution_time"],
  })
  .refine(
    (data) => !data.use_business_hours || data.work_start < data.work_end,
    { message: "Giờ kết thúc phải sau giờ bắt đầu", path: ["work_end"] },
  );

type SlaFormValues = z.infer<typeof slaFormSchema>;

const DEFAULT_VALUES: SlaFormValues = {
  name: "",
  description: "",
  priority: "medium",
  response_time: 60,
  resolution_time: 480,
  warning_minutes: 30,
  use_business_hours: false,
  work_start: "08:00",
  work_end: "17:00",
  work_days: [0, 1, 2, 3, 4],
  escalation_user_id: "",
  is_active: true,
};

function MinutesField({
  control,
  name,
  label,
  description,
}: {
  control: ReturnType<typeof useForm<SlaFormValues>>["control"];
  name: "response_time" | "resolution_time" | "warning_minutes";
  label: string;
  description?: string;
}) {
  const { tx: i18n } = useLocale();
  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem>
          <FormLabel>{i18n(label)}</FormLabel>
          <FormControl>
            <Input
              type="number"
              min={0}
              value={Number.isNaN(field.value) ? "" : field.value}
              onChange={(event) => field.onChange(event.target.valueAsNumber)}
            />
          </FormControl>
          {description && <FormDescription>{description}</FormDescription>}
          <FormMessage />
        </FormItem>
      )}
    />
  );
}

export function SlaFormDialog({
  open,
  onOpenChange,
  sla,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  sla: Sla | null;
}) {
  const { tx: i18n } = useLocale();
  const createSla = useCreateSla();
  const updateSla = useUpdateSla();
  const { data: users } = useListUser(
    { page: 1, page_size: 100 },
    { enabled: open },
  );
  const form = useForm<SlaFormValues>({
    resolver: zodResolver(slaFormSchema),
    defaultValues: DEFAULT_VALUES,
  });
  const useBusinessHours = useWatch({
    control: form.control,
    name: "use_business_hours",
  });
  const isPending = createSla.isPending || updateSla.isPending;

  useEffect(() => {
    if (!open) return;
    form.reset(
      sla
        ? {
            name: sla.name,
            description: sla.description ?? "",
            priority: sla.priority,
            response_time: sla.response_time,
            resolution_time: sla.resolution_time,
            warning_minutes: sla.warning_minutes,
            use_business_hours: sla.use_business_hours,
            work_start: sla.work_start,
            work_end: sla.work_end,
            work_days: sla.work_days,
            escalation_user_id: sla.escalation_user_id ?? "",
            is_active: sla.is_active,
          }
        : DEFAULT_VALUES,
    );
  }, [form, open, sla]);

  const onSubmit = async (values: SlaFormValues) => {
    const payload = {
      ...values,
      escalation_user_id: values.escalation_user_id || null,
    };
    const response = sla
      ? await updateSla.mutateAsync({ id: sla.id, payload })
      : await createSla.mutateAsync(payload);
    if (response.status_code < 400) onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{sla ? i18n("Sửa SLA") : i18n("Thêm SLA")}</DialogTitle>
          <DialogDescription>
            {i18n("Ticket mới theo mức ưu tiên này sẽ dùng thời hạn dưới đây. Ticket đã tạo giữ nguyên hạn cũ.")}
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{i18n("Tên SLA")}</FormLabel>
                  <FormControl>
                    <Input placeholder={i18n("Ví dụ: Khách VIP")} {...field} />
                  </FormControl>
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
                    <Textarea rows={2} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="priority"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{i18n("Mức ưu tiên")}</FormLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <FormControl>
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {SLA_PRIORITIES.map((priority) => (
                        <SelectItem key={priority.value} value={priority.value}>
                          {i18n(priority.label)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid gap-4 sm:grid-cols-3">
              <MinutesField
                control={form.control}
                name="response_time"
                label={i18n("Phản hồi (phút)")}
              />
              <MinutesField
                control={form.control}
                name="resolution_time"
                label={i18n("Xử lý (phút)")}
              />
              <MinutesField
                control={form.control}
                name="warning_minutes"
                label={i18n("Báo trước (phút)")}
              />
            </div>

            <FormField
              control={form.control}
              name="use_business_hours"
              render={({ field }) => (
                <FormItem className="flex items-center justify-between gap-3 rounded-lg border p-3">
                  <div className="space-y-0.5">
                    <FormLabel>{i18n("Chỉ tính trong giờ làm việc")}</FormLabel>
                    <FormDescription>
                      {i18n("Tắt thì tính liên tục 24 giờ mỗi ngày.")}
                    </FormDescription>
                  </div>
                  <FormControl>
                    <Switch
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  </FormControl>
                </FormItem>
              )}
            />

            {useBusinessHours && (
              <div className="space-y-4 rounded-lg border p-3">
                <div className="grid gap-4 sm:grid-cols-2">
                  {(["work_start", "work_end"] as const).map((name) => (
                    <FormField
                      key={name}
                      control={form.control}
                      name={name}
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>
                            {name === "work_start" ? i18n("Bắt đầu") : i18n("Kết thúc")}
                          </FormLabel>
                          <FormControl>
                            <Input type="time" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  ))}
                </div>
                <FormField
                  control={form.control}
                  name="work_days"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{i18n("Ngày làm việc")}</FormLabel>
                      <div className="flex flex-wrap gap-3">
                        {WEEK_DAYS.map((label, day) => (
                          <label
                            key={label}
                            className="flex items-center gap-1.5 text-sm"
                          >
                            <Checkbox
                              checked={field.value.includes(day)}
                              onCheckedChange={(checked) =>
                                field.onChange(
                                  checked
                                    ? [...field.value, day].sort()
                                    : field.value.filter((d) => d !== day),
                                )
                              }
                            />
                            {i18n(label)}
                          </label>
                        ))}
                      </div>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            )}

            <FormField
              control={form.control}
              name="escalation_user_id"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{i18n("Người nhận leo thang")}</FormLabel>
                  <Select
                    value={field.value || NO_ESCALATION}
                    onValueChange={(value) =>
                      field.onChange(value === NO_ESCALATION ? "" : value)
                    }
                  >
                    <FormControl>
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value={NO_ESCALATION}>
                        {i18n("Quản trị viên của tenant")}
                      </SelectItem>
                      {(users?.data.items ?? []).map((user) => (
                        <SelectItem key={user.id} value={user.id}>
                          {user.fullname || user.username}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="is_active"
              render={({ field }) => (
                <FormItem className="flex items-center justify-between gap-3">
                  <FormLabel>{i18n("Đang áp dụng")}</FormLabel>
                  <FormControl>
                    <Switch
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  </FormControl>
                </FormItem>
              )}
            />

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
              >
                {i18n("Hủy")}
              </Button>
              <Button type="submit" disabled={isPending}>
                {isPending ? i18n("Đang lưu...") : i18n("Lưu")}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
