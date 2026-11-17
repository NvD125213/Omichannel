"use client";


import { useLocale } from "@/contexts/locale-context";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/contexts/auth-context";
import { useGetTicketFlows } from "@/hooks/ticket/ticket-flows/use-ticket-flow";

const PRIORITIES = [
  { value: "low", label: "Thấp" },
  { value: "medium", label: "Trung bình" },
  { value: "high", label: "Cao" },
  { value: "urgent", label: "Khẩn cấp" },
  { value: "critical", label: "Nghiêm trọng" },
];

const NO_FLOW = "__none__";

export interface QuickTicketValues {
  title: string;
  description?: string;
  priority: string;
  flow_id?: string;
  assigned_to?: string;
}

/**
 * Biểu mẫu tạo ticket nhanh khi đã biết khách hàng (từ cuộc gọi, hồ sơ khách...).
 * Chỉ thu thập dữ liệu; nơi gọi quyết định gắn ticket vào đâu và đóng hộp thoại khi thành công.
 */
export function QuickTicketDialog({
  heading,
  hint,
  defaultTitle,
  defaultDescription = "",
  pending,
  onSubmit,
  onClose,
}: {
  heading: string;
  hint: string;
  defaultTitle: string;
  defaultDescription?: string;
  pending: boolean;
  onSubmit: (values: QuickTicketValues) => void;
  onClose: () => void;
}) {
  const { tx: i18n } = useLocale();
  const { user } = useAuth();
  const [title, setTitle] = useState(defaultTitle);
  const [description, setDescription] = useState(defaultDescription);
  const [priority, setPriority] = useState("medium");
  const [flowId, setFlowId] = useState(NO_FLOW);
  const { data: flowsResponse } = useGetTicketFlows({
    page: 1,
    page_size: 100,
  });
  const flows = flowsResponse?.data.data.flows ?? [];
  const hasFlow = flowId !== NO_FLOW;

  const submit = () =>
    onSubmit({
      title: title.trim(),
      description: description.trim() || undefined,
      priority,
      // Có luồng thì luồng quyết định người xử lý; không thì người tạo nhận luôn
      ...(hasFlow ? { flow_id: flowId } : { assigned_to: user?.id }),
    });

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{i18n(heading)}</DialogTitle>
          <DialogDescription>{i18n(hint)}</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="quick-ticket-title">{i18n("Tiêu đề")}</Label>
            <Input
              id="quick-ticket-title"
              value={title}
              maxLength={255}
              onChange={(event) => setTitle(event.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="quick-ticket-description">{i18n("Mô tả")}</Label>
            <Textarea
              id="quick-ticket-description"
              value={description}
              rows={4}
              onChange={(event) => setDescription(event.target.value)}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>{i18n("Mức ưu tiên")}</Label>
              <Select value={priority} onValueChange={setPriority}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PRIORITIES.map((item) => (
                    <SelectItem key={item.value} value={item.value}>
                      {i18n(item.label)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>{i18n("Luồng xử lý")}</Label>
              <Select value={flowId} onValueChange={setFlowId}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NO_FLOW}>{i18n("Không dùng luồng")}</SelectItem>
                  {flows.map((flow) => (
                    <SelectItem key={flow.id} value={flow.id}>
                      {flow.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            {i18n("Hủy")}
          </Button>
          <Button
            type="button"
            disabled={!title.trim() || pending}
            onClick={submit}
          >
            {pending ? i18n("Đang tạo...") : i18n("Tạo ticket")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
