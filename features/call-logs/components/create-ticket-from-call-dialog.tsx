"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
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
import { useCreateTicketFromCall } from "@/hooks/call-logs/use-call-logs";
import { useGetTicketFlows } from "@/hooks/ticket/ticket-flows/use-ticket-flow";

const PRIORITIES = [
  { value: "low", label: "Thấp" },
  { value: "medium", label: "Trung bình" },
  { value: "high", label: "Cao" },
  { value: "urgent", label: "Khẩn cấp" },
  { value: "critical", label: "Nghiêm trọng" },
];

const NO_FLOW = "__none__";

export function CreateTicketFromCallDialog({
  sipCallId,
  phoneNumber,
  customerName,
  onClose,
}: {
  sipCallId: string;
  phoneNumber: string;
  customerName?: string | null;
  onClose: () => void;
}) {
  const router = useRouter();
  const { user } = useAuth();
  const [title, setTitle] = useState(
    `Cuộc gọi từ ${customerName || phoneNumber}`,
  );
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState("medium");
  const [flowId, setFlowId] = useState(NO_FLOW);
  const createTicket = useCreateTicketFromCall(sipCallId);
  const { data: flowsResponse } = useGetTicketFlows({
    page: 1,
    page_size: 100,
  });
  const flows = flowsResponse?.data.data.flows ?? [];
  const hasFlow = flowId !== NO_FLOW;

  const submit = () =>
    createTicket.mutate(
      {
        title: title.trim(),
        description: description.trim() || undefined,
        priority,
        ...(hasFlow ? { flow_id: flowId } : { assigned_to: user?.id }),
      },
      {
        onSuccess: (response) => {
          if (response.status_code >= 400) return;
          const { id, code } = response.data;
          toast.success(`Đã tạo ticket ${code}`, {
            action: {
              label: "Mở ticket",
              onClick: () => router.push(`/tickets/${id}`),
            },
          });
          onClose();
        },
      },
    );

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Tạo ticket từ cuộc gọi</DialogTitle>
          <DialogDescription>
            Ticket được gắn với cuộc gọi và khách hàng của cuộc gọi.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="call-ticket-title">Tiêu đề</Label>
            <Input
              id="call-ticket-title"
              value={title}
              maxLength={255}
              onChange={(event) => setTitle(event.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="call-ticket-description">Mô tả</Label>
            <Textarea
              id="call-ticket-description"
              value={description}
              rows={4}
              onChange={(event) => setDescription(event.target.value)}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Mức ưu tiên</Label>
              <Select value={priority} onValueChange={setPriority}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PRIORITIES.map((item) => (
                    <SelectItem key={item.value} value={item.value}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Luồng xử lý</Label>
              <Select value={flowId} onValueChange={setFlowId}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NO_FLOW}>Không dùng luồng</SelectItem>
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
            Hủy
          </Button>
          <Button
            type="button"
            disabled={!title.trim() || createTicket.isPending}
            onClick={submit}
          >
            {createTicket.isPending ? "Đang tạo..." : "Tạo ticket"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
