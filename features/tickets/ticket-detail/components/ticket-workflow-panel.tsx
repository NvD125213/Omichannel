"use client";



import { tr } from "@/lib/i18n/translate";
import { useLocale } from "@/contexts/locale-context";
import { ArrowRight, Check, CornerUpLeft, Play, Users } from "lucide-react";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import {
  useAdvanceTicketWorkflow,
  useReturnTicketWorkflow,
  useStartTicketWorkflow,
  useTicketWorkflow,
} from "@/hooks/ticket/ticket-list/use-ticket-workflow";
import { cn } from "@/lib/utils";
import type { TicketWorkflowStep } from "@/services/ticket/tickets/workflow";
import { convertDateTime } from "@/utils/convert-time";

const INSTANCE_LABELS: Record<string, string> = {
  pending: "Chờ bắt đầu",
  running: "Đang chạy",
  paused: "Tạm dừng",
  completed: "Đã hoàn tất",
  failed: "Thất bại",
  cancelled: "Đã hủy",
};

function stepOwner(step: TicketWorkflowStep) {
  return (
    step.assignee_user_name ?? step.assignee_group_name ?? tr("Chưa phân công")
  );
}

function StepNode({
  step,
  index,
}: {
  step: TicketWorkflowStep;
  index: number;
}) {
  return (
    <li className="flex min-w-36 flex-1 items-start gap-2">
      <span
        className={cn(
          "flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-medium",
          step.state === "done" && "bg-emerald-500 text-white",
          step.state === "current" && "bg-primary text-primary-foreground",
          step.state === "todo" && "bg-muted text-muted-foreground",
        )}
      >
        {step.state === "done" ? <Check className="size-3.5" /> : index + 1}
      </span>
      <div className="min-w-0">
        <p
          className={cn(
            "truncate text-sm",
            step.state === "current" ? "font-semibold" : "font-medium",
            step.state === "todo" && "text-muted-foreground",
          )}
          title={step.name}
        >
          {step.name}
        </p>
        <p className="text-muted-foreground flex items-center gap-1 truncate text-xs">
          {step.assignee_group_name && !step.assignee_user_name && (
            <Users className="size-3 shrink-0" />
          )}
          {stepOwner(step)}
        </p>
      </div>
    </li>
  );
}

export function TicketWorkflowPanel({ ticketId }: { ticketId: string }) {
  const { tx: i18n } = useLocale();
  const { data: workflow, isLoading } = useTicketWorkflow(ticketId);
  const advance = useAdvanceTicketWorkflow(ticketId);
  const sendBack = useReturnTicketWorkflow(ticketId);
  const start = useStartTicketWorkflow(ticketId);
  const [dialog, setDialog] = useState<"advance" | "return" | null>(null);
  const [note, setNote] = useState("");

  if (isLoading) return <Skeleton className="h-16 w-full" />;
  if (!workflow?.flow) {
    return (
      <p className="text-muted-foreground text-sm">
        {i18n("Ticket này chưa gắn luồng xử lý.")}
      </p>
    );
  }

  const stepId = workflow.instance?.current_step_id ?? "";
  const currentStep = workflow.steps.find((step) => step.state === "current");
  const isReturn = dialog === "return";
  const isPending = advance.isPending || sendBack.isPending;
  const advanceLabel = workflow.is_last_step ? "Hoàn tất" : "Chuyển bước tiếp";
  const stepDueAt = currentStep ? workflow.instance?.step_due_at : null;
  const stepDue = stepDueAt ? convertDateTime(stepDueAt) : null;
  const stepOverdue = !!stepDueAt && new Date(stepDueAt) < new Date();

  const closeDialog = () => {
    setDialog(null);
    setNote("");
  };

  const submit = () => {
    const trimmed = note.trim();
    const options = {
      onSuccess: (response: unknown) => {
        const { status_code } = response as { status_code: number };
        if (status_code < 400) closeDialog();
      },
    };
    if (isReturn) {
      sendBack.mutate({ stepId, note: trimmed }, options);
    } else {
      advance.mutate({ stepId, note: trimmed || undefined }, options);
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-semibold">{workflow.flow.name}</h3>
          {workflow.instance && (
            <Badge variant="secondary">
              {i18n(INSTANCE_LABELS[workflow.instance.status]) ??
                workflow.instance.status}
            </Badge>
          )}
        </div>
        <div className="flex items-center gap-2">
          {workflow.can_start && (
            <Button
              type="button"
              size="sm"
              disabled={start.isPending}
              onClick={() => start.mutate(undefined)}
            >
              <Play className="size-4" />
              {i18n("Bắt đầu luồng")}
            </Button>
          )}
          {workflow.can_return && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setDialog("return")}
            >
              <CornerUpLeft className="size-4" />
              {i18n("Trả lại")}
            </Button>
          )}
          {workflow.can_advance && (
            <Button
              type="button"
              size="sm"
              onClick={() => setDialog("advance")}
            >
              {advanceLabel}
              {workflow.is_last_step ? (
                <Check className="size-4" />
              ) : (
                <ArrowRight className="size-4" />
              )}
            </Button>
          )}
        </div>
      </div>

      <ol className="flex gap-4 overflow-x-auto pb-1">
        {workflow.steps.map((step, index) => (
          <StepNode key={step.id} step={step} index={index} />
        ))}
      </ol>

      {stepDue && (
        <p
          className={cn(
            "text-xs",
            stepOverdue
              ? "font-medium text-red-600 dark:text-red-400"
              : "text-muted-foreground",
          )}
        >
          {stepOverdue ? i18n("Bước này đã quá hạn: ") : i18n("Hạn xử lý bước này: ")}
          {stepDue.date} {stepDue.time}
        </p>
      )}

      {currentStep && !workflow.can_advance && (
        <p className="text-muted-foreground text-xs">
          {i18n("Đang chờ")} {stepOwner(currentStep)} {i18n("xử lý bước “")}{currentStep.name}”.
        </p>
      )}

      <Dialog
        open={dialog !== null}
        onOpenChange={(open) => !open && closeDialog()}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {isReturn ? i18n("Trả về bước trước") : advanceLabel}
            </DialogTitle>
            <DialogDescription>
              {isReturn
                ? i18n("Người phụ trách bước trước sẽ nhận thông báo kèm lý do.")
                : i18n("Người phụ trách tiếp theo sẽ nhận thông báo kèm ghi chú.")}
            </DialogDescription>
          </DialogHeader>
          <Textarea
            value={note}
            maxLength={1000}
            rows={4}
            placeholder={
              isReturn ? i18n("Lý do trả lại (bắt buộc)") : i18n("Ghi chú bàn giao")
            }
            onChange={(event) => setNote(event.target.value)}
          />
          <DialogFooter>
            <Button type="button" variant="outline" onClick={closeDialog}>
              {i18n("Hủy")}
            </Button>
            <Button
              type="button"
              disabled={isPending || (isReturn && !note.trim())}
              onClick={submit}
            >
              {isPending ? i18n("Đang xử lý...") : i18n("Xác nhận")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
