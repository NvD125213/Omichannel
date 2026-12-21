import apiClient from "@/lib/api-client";
import type {
  CustomerLinkResult,
  CustomerMatchContext,
  CustomerSnapshot,
  TimelineItem,
} from "@/services/customer/crm-service";

export type CallDirection = "inbound" | "outbound" | string;

export interface CallLog {
  id?: string;
  sip_call_id: string;
  provider_call_id?: string | null;
  phone_number: string;
  from_number?: string | null;
  to_number?: string | null;
  hotline?: string | null;
  customer_id: string | null;
  ticket_id: string | null;
  user_id: string | null;
  direction: CallDirection | null;
  status: string | null;
  started_at: string | null;
  answered_at?: string | null;
  ended_at: string | null;
  duration: number | null;
  billsec?: number | null;
  recording_url: string | null;
  meta_data: Record<string, unknown> | null;
  source?: string | null;
  tenant_id: string | null;
  tenant_name?: string | null;
  username_action_call?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface CreateCallLogRequest {
  sip_call_id: string;
  provider_call_id?: string | null;
  phone_number?: string;
  from_number?: string | null;
  to_number?: string | null;
  hotline?: string | null;
  customer_id?: string | null;
  ticket_id?: string | null;
  user_id?: string | null;
  direction?: CallDirection | null;
  status?: string | null;
  started_at?: string | null;
  answered_at?: string | null;
  ended_at?: string | null;
  duration?: number | null;
  billsec?: number | null;
  recording_url?: string | null;
  meta_data?: Record<string, unknown> | null;
  source?: string | null;
  tenant_id?: string | null;
}

export interface UpdateCallLogRequest {
  phone_number?: string | null;
  from_number?: string | null;
  to_number?: string | null;
  hotline?: string | null;
  tenant_id?: string | null;
  customer_id?: string | null;
  ticket_id?: string | null;
  user_id?: string | null;
  direction?: CallDirection | null;
  status?: string | null;
  source?: string | null;
  started_at?: string | null;
  answered_at?: string | null;
  ended_at?: string | null;
  duration?: number | null;
  billsec?: number | null;
  recording_url?: string | null;
  provider_call_id?: string | null;
  meta_data?: Record<string, unknown> | null;
}

export interface ApiResponse<T> {
  status: string;
  status_code: number;
  message: string;
  data: T;
}

export interface Pagination {
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface CallContext extends CustomerMatchContext {
  phone_number: string;
  call: CallLog | null;
  recent_interactions: TimelineItem[];
  /** Có khi số đã là khách hàng và người xem có quyền xem khách hàng */
  snapshot: CustomerSnapshot | null;
}

export interface CreateTicketFromCallRequest {
  title?: string;
  description?: string;
  priority?: string;
  flow_id?: string;
  assigned_to?: string;
}

export interface GetCallLogsParams {
  page?: number;
  page_size?: number;
  search?: string;
  direction?: CallDirection;
  status?: string;
  tenant_id?: string;
  ticket_id?: string;
  customer_id?: string;
}

/** Call event (raw webhook timeline) — GET /call-logs/:sip_call_id/events */
export interface CallLogEventPayload {
  code?: number;
  state?: string;
  status?: string;
  domain?: string;
  billsec?: number;
  call_id?: string;
  hotline?: string;
  duration?: number;
  direction?: string;
  lead_uuid?: string;
  to_number?: string;
  from_number?: string;
  application?: string;
  domain_name?: string;
  domain_uuid?: string;
  sip_call_id?: string;
  campaign_uuid?: string;
  recording_url?: string;
  time_started?: string;
  time_answered?: string;
  time_ended?: string;
  press_key?: string;
  receive_dest?: string;
  ref_id?: string;
  sip_hangup_disposition?: string;
  [key: string]: unknown;
}

export interface CallLogEvent {
  id: string;
  call_log_id: string;
  tenant_id: string;
  sip_call_id: string;
  provider_call_id: string | null;
  state: string;
  application: string | null;
  event_at: string;
  received_at: string;
  payload: CallLogEventPayload | null;
  idempotency_key: string;
}

export interface GetCallLogEventsParams {
  page?: number;
  page_size?: number;
  /** ringing | answered | hangup | cdr | ... */
  state?: string;
}

export type GetCallLogsResponse = ApiResponse<
  Pagination & {
    items: CallLog[];
  }
>;

export type GetCallLogByIdResponse = ApiResponse<CallLog>;

export type CreateCallLogResponse = ApiResponse<CallLog>;

export type UpdateCallLogResponse = ApiResponse<CallLog>;

export type GetCallLogEventsResponse = ApiResponse<
  Pagination & {
    sip_call_id: string;
    call_log_id: string;
    items: CallLogEvent[];
  }
>;

export type GetCallLogEventByIdResponse = ApiResponse<CallLogEvent>;

export const callLogService = {
  /** GET /api/v1/call-logs — danh sách cuộc gọi (phân trang + lọc) */
  getCallLogs: async (
    params?: GetCallLogsParams,
  ): Promise<GetCallLogsResponse> => {
    const response = await apiClient.get<GetCallLogsResponse>("/call-logs", {
      params,
    });
    return response.data;
  },

  /** GET /api/v1/call-logs/:sip_call_id — chi tiết theo sip_call_id */
  getCallLogById: async (
    sipCallId: string,
  ): Promise<GetCallLogByIdResponse> => {
    const response = await apiClient.get<GetCallLogByIdResponse>(
      `/call-logs/${encodeURIComponent(sipCallId)}`,
    );
    return response.data;
  },

  /** POST /api/v1/call-logs — tạo bản ghi cuộc gọi */
  createCallLog: async (
    data: CreateCallLogRequest,
  ): Promise<CreateCallLogResponse> => {
    const response = await apiClient.post<CreateCallLogResponse>(
      "/call-logs",
      data,
    );
    return response.data;
  },

  /** PUT /api/v1/call-logs/:sip_call_id — cập nhật trạng thái / metadata */
  updateCallLog: async (
    sipCallId: string,
    data: UpdateCallLogRequest,
  ): Promise<UpdateCallLogResponse> => {
    const response = await apiClient.put<UpdateCallLogResponse>(
      `/call-logs/${encodeURIComponent(sipCallId)}`,
      data,
    );
    return response.data;
  },

  /** Dữ liệu popup cuộc gọi: khách hàng, ticket đang mở, ứng viên khi trùng */
  getCallContext: async (sipCallId: string) => {
    const response = await apiClient.get<ApiResponse<CallContext>>(
      `/call-logs/${encodeURIComponent(sipCallId)}/context`,
    );
    return response.data;
  },

  /** Như getCallContext khi softphone chỉ biết số điện thoại */
  getPhoneContext: async (phone: string) => {
    const response = await apiClient.get<ApiResponse<CallContext>>(
      "/call-logs/phone-context",
      { params: { phone } },
    );
    return response.data;
  },

  createCustomerFromCall: async (
    sipCallId: string,
    data: { customer_id?: string },
  ) => {
    const response = await apiClient.post<ApiResponse<CustomerLinkResult>>(
      `/call-logs/${encodeURIComponent(sipCallId)}/customer`,
      data,
    );
    return response.data;
  },

  createTicketFromCall: async (
    sipCallId: string,
    data: CreateTicketFromCallRequest,
  ) => {
    const response = await apiClient.post<
      ApiResponse<{ id: string; code: string }>
    >(`/call-logs/${encodeURIComponent(sipCallId)}/ticket`, data);
    return response.data;
  },

  /** GET /api/v1/call-logs/:sip_call_id/events — timeline events của cuộc gọi */
  getCallLogEvents: async (
    sipCallId: string,
    params?: GetCallLogEventsParams,
  ): Promise<GetCallLogEventsResponse> => {
    const response = await apiClient.get<GetCallLogEventsResponse>(
      `/call-logs/${encodeURIComponent(sipCallId)}/events`,
      { params },
    );
    return response.data;
  },

  /** GET /api/v1/call-logs/:sip_call_id/events/:event_id — chi tiết 1 event */
  getCallLogEventById: async (
    sipCallId: string,
    eventId: string,
  ): Promise<GetCallLogEventByIdResponse> => {
    const response = await apiClient.get<GetCallLogEventByIdResponse>(
      `/call-logs/${encodeURIComponent(sipCallId)}/events/${encodeURIComponent(eventId)}`,
    );
    return response.data;
  },
};
