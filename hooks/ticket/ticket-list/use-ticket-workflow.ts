import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { toastApiMutation } from "@/lib/toast-api-mutation";
import {
  ticketWorkflowService,
  type CreateTicketForCustomerRequest,
  type CreateTicketFromConversationRequest,
} from "@/services/ticket/tickets/workflow";

export const ticketKeys = {
  workflow: (ticketId: string) => ["ticket-workflow", ticketId],
  customer: (ticketId: string) => ["ticket-customer", ticketId],
  calls: (ticketId: string) => ["ticket-calls", ticketId],
  links: (ticketId: string) => ["ticket-links", ticketId],
};

function useTicketMutation<TVariables>(
  ticketId: string,
  mutationFn: (variables: TVariables) => Promise<unknown>,
  messages: { success: string; error: string },
) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn,
    onSuccess: (response) => {
      toastApiMutation(response, messages.success, messages.error);
      queryClient.invalidateQueries({ queryKey: ["ticket", ticketId] });
      queryClient.invalidateQueries({ queryKey: ["tickets"] });
      queryClient.invalidateQueries({ queryKey: ["ticket-events"] });
      for (const key of Object.values(ticketKeys)) {
        queryClient.invalidateQueries({ queryKey: key(ticketId) });
      }
    },
    onError: (error: { response?: { data?: { message?: string } } }) => {
      toast.error(error?.response?.data?.message || messages.error);
    },
  });
}

export const useTicketWorkflow = (ticketId: string) =>
  useQuery({
    queryKey: ticketKeys.workflow(ticketId),
    queryFn: () => ticketWorkflowService.get(ticketId),
    enabled: !!ticketId,
    select: (res) => res.data,
  });

export const useStartTicketWorkflow = (ticketId: string) =>
  useTicketMutation(
    ticketId,
    (flowId?: string) => ticketWorkflowService.start(ticketId, flowId),
    {
      success: "Đã bắt đầu luồng xử lý",
      error: "Không bắt đầu được luồng xử lý",
    },
  );

export const useAdvanceTicketWorkflow = (ticketId: string) =>
  useTicketMutation(
    ticketId,
    ({ stepId, note }: { stepId: string; note?: string }) =>
      ticketWorkflowService.advance(ticketId, stepId, note),
    { success: "Đã chuyển bước", error: "Không chuyển được bước" },
  );

export const useReturnTicketWorkflow = (ticketId: string) =>
  useTicketMutation(
    ticketId,
    ({ stepId, note }: { stepId: string; note: string }) =>
      ticketWorkflowService.sendBack(ticketId, stepId, note),
    { success: "Đã trả về bước trước", error: "Không trả lại được ticket" },
  );

export const useTicketCustomer = (ticketId: string, enabled: boolean) =>
  useQuery({
    queryKey: ticketKeys.customer(ticketId),
    queryFn: () => ticketWorkflowService.getCustomer(ticketId),
    enabled: !!ticketId && enabled,
    select: (res) => res.data,
  });

export const useSetTicketCustomer = (ticketId: string) =>
  useTicketMutation(
    ticketId,
    (customerId: string | null) =>
      ticketWorkflowService.setCustomer(ticketId, customerId),
    {
      success: "Đã cập nhật khách hàng",
      error: "Không cập nhật được khách hàng",
    },
  );

export const useTicketCalls = (ticketId: string, enabled: boolean) =>
  useQuery({
    queryKey: ticketKeys.calls(ticketId),
    queryFn: () => ticketWorkflowService.getCalls(ticketId),
    enabled: !!ticketId && enabled,
    select: (res) => res.data,
  });

export const useTicketConversationLinks = (
  ticketId: string,
  enabled: boolean,
) =>
  useQuery({
    queryKey: ticketKeys.links(ticketId),
    queryFn: () => ticketWorkflowService.getConversationLinks(ticketId),
    enabled: !!ticketId && enabled,
    select: (res) => res.data?.items ?? [],
  });

export const useConversationTickets = (
  conversationId: number | null,
  enabled: boolean,
) =>
  useQuery({
    queryKey: ["conversation-tickets", conversationId],
    queryFn: () =>
      ticketWorkflowService.getConversationTickets(conversationId ?? 0),
    enabled: enabled && conversationId !== null,
    select: (res) => res.data?.items ?? [],
  });

export const useCreateTicketFromConversation = (conversationId: number) => {
  const queryClient = useQueryClient();
  const errorMessage = "Không tạo được ticket";

  return useMutation({
    mutationFn: (payload: CreateTicketFromConversationRequest) =>
      ticketWorkflowService.createFromConversation(payload),
    onSuccess: (response) => {
      if (response.status_code >= 400) {
        toast.error(response.message || errorMessage);
        return;
      }
      queryClient.invalidateQueries({ queryKey: ["tickets"] });
      queryClient.invalidateQueries({
        queryKey: ["conversation-tickets", conversationId],
      });
    },
    onError: (error: { response?: { data?: { message?: string } } }) => {
      toast.error(error?.response?.data?.message || errorMessage);
    },
  });
};

export const useCreateTicketForCustomer = () => {
  const queryClient = useQueryClient();
  const errorMessage = "Không tạo được ticket";

  return useMutation({
    mutationFn: (payload: CreateTicketForCustomerRequest) =>
      ticketWorkflowService.createForCustomer(payload),
    onSuccess: (response) => {
      if (response.status_code >= 400) {
        toast.error(response.message || errorMessage);
        return;
      }
      for (const key of [
        "tickets",
        "customer-profile",
        "customer-timeline",
        "customer-snapshot",
      ]) {
        queryClient.invalidateQueries({ queryKey: [key] });
      }
    },
    onError: (error: { response?: { data?: { message?: string } } }) => {
      toast.error(error?.response?.data?.message || errorMessage);
    },
  });
};

export const useLinkTicketConversation = (ticketId: string) =>
  useTicketMutation(
    ticketId,
    (conversationId: number) =>
      ticketWorkflowService.linkConversation(ticketId, conversationId),
    { success: "Đã gắn hội thoại", error: "Không gắn được hội thoại" },
  );

export const useUnlinkTicketConversation = (ticketId: string) =>
  useTicketMutation(
    ticketId,
    (linkId: string) => ticketWorkflowService.unlinkConversation(linkId),
    { success: "Đã gỡ hội thoại", error: "Không gỡ được hội thoại" },
  );

export const useUpdateTicketStatus = (ticketId: string) =>
  useTicketMutation(
    ticketId,
    (status: string) => ticketWorkflowService.updateStatus(ticketId, status),
    {
      success: "Đã cập nhật trạng thái",
      error: "Không cập nhật được trạng thái",
    },
  );
