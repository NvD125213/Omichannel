import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { toastApiMutation } from "@/lib/toast-api-mutation";
import { ticketCommentService } from "@/services/ticket/tickets/comments";

function useCommentMutation<TVariables>(
  ticketId: string,
  mutationFn: (variables: TVariables) => Promise<unknown>,
  messages: { success: string; error: string },
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: (response) => {
      toastApiMutation(response, messages.success, messages.error);
      queryClient.invalidateQueries({ queryKey: ["ticket-events"] });
      queryClient.invalidateQueries({ queryKey: ["ticket", ticketId] });
    },
    onError: (error: { response?: { data?: { message?: string } } }) => {
      toast.error(error?.response?.data?.message || messages.error);
    },
  });
}

export const useAddTicketComment = (ticketId: string) =>
  useCommentMutation(
    ticketId,
    (content: string) => ticketCommentService.add(ticketId, content),
    { success: "Đã thêm bình luận", error: "Không thêm được bình luận" },
  );

export const useUpdateTicketComment = (ticketId: string) =>
  useCommentMutation(
    ticketId,
    ({ eventId, content }: { eventId: string; content: string }) =>
      ticketCommentService.update(ticketId, eventId, content),
    { success: "Đã sửa bình luận", error: "Không sửa được bình luận" },
  );

export const useDeleteTicketComment = (ticketId: string) =>
  useCommentMutation(
    ticketId,
    (eventId: string) => ticketCommentService.remove(ticketId, eventId),
    { success: "Đã xóa bình luận", error: "Không xóa được bình luận" },
  );
