import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { needsCustomerChoice } from "@/hooks/customer/use-customer-crm";
import { toastApiMutation } from "@/lib/toast-api-mutation";
import {
  callLogService,
  type CreateCallLogRequest,
  type CreateTicketFromCallRequest,
  type GetCallLogEventsParams,
  type GetCallLogsParams,
  type UpdateCallLogRequest,
} from "@/services/call-logs/service";

const QUERY_KEY = "call-logs";
const EVENTS_QUERY_KEY = "call-log-events";
const CONTEXT_QUERY_KEY = "call-context";

export const useGetCallLogs = (params?: GetCallLogsParams, enabled = true) => {
  return useQuery({
    queryKey: [QUERY_KEY, params],
    queryFn: () => callLogService.getCallLogs(params),
    enabled,
    placeholderData: (previousData) => previousData,
  });
};

export const useCallContext = (sipCallId: string | null, enabled: boolean) =>
  useQuery({
    queryKey: [CONTEXT_QUERY_KEY, "call", sipCallId],
    queryFn: () => callLogService.getCallContext(sipCallId ?? ""),
    enabled: enabled && !!sipCallId,
  });

export const usePhoneContext = (phone: string | null, enabled: boolean) =>
  useQuery({
    queryKey: [CONTEXT_QUERY_KEY, "phone", phone],
    queryFn: () => callLogService.getPhoneContext(phone ?? ""),
    enabled: enabled && !!phone,
  });

export const useCreateCustomerFromCall = (sipCallId: string) => {
  const queryClient = useQueryClient();
  const fallback = "Không tạo được khách hàng";
  return useMutation({
    mutationFn: (data: { customer_id?: string }) =>
      callLogService.createCustomerFromCall(sipCallId, data),
    onSuccess: (res) => {
      if (!needsCustomerChoice(res)) {
        toastApiMutation(res, "Đã gắn khách hàng", fallback);
      }
      queryClient.invalidateQueries({ queryKey: [QUERY_KEY] });
      queryClient.invalidateQueries({ queryKey: [CONTEXT_QUERY_KEY] });
      queryClient.invalidateQueries({ queryKey: ["customers"] });
    },
    onError: () => toast.error(fallback),
  });
};

export const useCreateTicketFromCall = (sipCallId: string) => {
  const queryClient = useQueryClient();
  const fallback = "Không tạo được ticket";
  return useMutation({
    mutationFn: (data: CreateTicketFromCallRequest) =>
      callLogService.createTicketFromCall(sipCallId, data),
    onSuccess: (res) => {
      if (res.status_code >= 400) {
        toast.error(res.message || fallback);
        return;
      }
      queryClient.invalidateQueries({ queryKey: [QUERY_KEY] });
      queryClient.invalidateQueries({ queryKey: [CONTEXT_QUERY_KEY] });
      queryClient.invalidateQueries({ queryKey: ["tickets"] });
    },
    onError: () => toast.error(fallback),
  });
};

export const useGetCallLogById = (sipCallId: string, enabled = true) => {
  return useQuery({
    queryKey: [QUERY_KEY, sipCallId],
    queryFn: () => callLogService.getCallLogById(sipCallId),
    enabled: enabled && !!sipCallId,
  });
};

export const useGetCallLogEvents = (
  sipCallId: string,
  params?: GetCallLogEventsParams,
  enabled = true,
) => {
  return useQuery({
    queryKey: [EVENTS_QUERY_KEY, sipCallId, params],
    queryFn: () => callLogService.getCallLogEvents(sipCallId, params),
    enabled: enabled && !!sipCallId,
    placeholderData: (previousData) => previousData,
  });
};

export const useGetCallLogEventById = (
  sipCallId: string,
  eventId: string,
  enabled = true,
) => {
  return useQuery({
    queryKey: [EVENTS_QUERY_KEY, sipCallId, eventId],
    queryFn: () => callLogService.getCallLogEventById(sipCallId, eventId),
    enabled: enabled && !!sipCallId && !!eventId,
  });
};

export const useCreateCallLog = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateCallLogRequest) =>
      callLogService.createCallLog(data),
    onSuccess: (res) => {
      if (res.status_code === 200 || res.status_code === 201) {
        queryClient.invalidateQueries({ queryKey: [QUERY_KEY] });
      }
    },
  });
};

export const useUpdateCallLog = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      sipCallId,
      data,
    }: {
      sipCallId: string;
      data: UpdateCallLogRequest;
    }) => callLogService.updateCallLog(sipCallId, data),
    onSuccess: (res, variables) => {
      if (res.status_code === 200) {
        queryClient.invalidateQueries({ queryKey: [QUERY_KEY] });
        queryClient.invalidateQueries({
          queryKey: [QUERY_KEY, variables.sipCallId],
        });
        queryClient.invalidateQueries({
          queryKey: [EVENTS_QUERY_KEY, variables.sipCallId],
        });
      }
    },
  });
};
