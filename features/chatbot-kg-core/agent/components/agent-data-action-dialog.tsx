"use client";


import { useLocale } from "@/contexts/locale-context";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { useDeleteAgentById } from "@/hooks/chatbot-kg-core/use-chatbot-kg-core";
import type { KgAgent } from "@/services/chatbot-kg-core/interfaces";

interface AgentDeleteDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  agent: KgAgent | null;
  onDeleted?: () => void;
}

export function AgentDeleteDialog({
  open,
  onOpenChange,
  agent,
  onDeleted,
}: AgentDeleteDialogProps) {
  const { tx: i18n } = useLocale();
  const { mutateAsync: deleteAgent, isPending } = useDeleteAgentById();

  const handleConfirm = async () => {
    if (!agent?.id) return;

    await deleteAgent(agent.id);
    toast.success(i18n("Đã xóa agent"));
    onDeleted?.();
    onOpenChange(false);
  };

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      title={i18n("Xóa agent này?")}
      description={
        <span className="text-muted-foreground">
          <span className="font-medium text-foreground/90">
            {agent?.name ?? agent?.key}
          </span>{" "}
          {i18n("sẽ bị xóa vĩnh viễn. Thao tác này không hoàn tác được.")}
        </span>
      }
      confirmText={i18n("Xóa")}
      cancelText={i18n("Giữ lại")}
      loading={isPending}
      onConfirm={handleConfirm}
      confirmVariant="destructive"
    />
  );
}
