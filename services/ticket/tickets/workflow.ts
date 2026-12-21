import apiClient from "@/lib/api-client";
import type { CallLog } from "@/services/call-logs/service";

interface ApiBody<T> {
  status: string;
  status_code: number;
  message: string;
  data: T;
}

export type TicketStepState = "done" | "current" | "todo";

export interface TicketWorkflowStep {
  id: string;
  name: string;
  order: number;
  assignee_user_id: string | null;
  assignee_user_name: string | null;
  assignee_group_id: string | null;
  assignee_group_name: string | null;
  due_minutes: number | null;
  state: TicketStepState;
}

export interface TicketWorkflow {
  flow: { id: string; name: string } | null;
  instance: {
    id: string;
    status: string;
    current_step_id: string | null;
    step_due_at: string | null;
    started_at: string | null;
    finished_at: string | null;
  } | null;
  steps: TicketWorkflowStep[];
  can_advance: boolean;
  can_return: boolean;
  is_last_step: boolean;
  can_start: boolean;
}

export interface TicketCustomer {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
  tenant_id: string;
  custom_fields: Record<string, string | string[]>;
  is_active: number;
  created_at: string;
}

export interface TicketConversationLink {
  id: string;
  ticket_id: string;
  messaging_account_id: number;
  conversation_id: number;
  inbox_id: number | null;
  contact_id: number | null;
  link_role: "primary" | "related";
  created_at: string;
  meta_data: {
    contact_name?: string;
    contact_phone?: string;
    contact_email?: string;
    channel?: string;
    conversation_status?: string;
  } | null;
}

export interface ConversationTicket {
  id: string;
  ticket_id: string;
  ticket_code: string;
  ticket_title: string;
  ticket_status: string;
}

export interface CreateTicketFromConversationRequest {
  title: string;
  description?: string;
  priority: string;
  conversation_id: number;
  flow_id?: string;
  assigned_to?: string;
}

export interface CreateTicketForCustomerRequest {
  title: string;
  description?: string;
  priority: string;
  customer_id: string;
  flow_id?: string;
  assigned_to?: string;
}

interface PagedLinks {
  items: TicketConversationLink[];
  total: number;
}

interface PagedCalls {
  items: CallLog[];
  total: number;
}

export const ticketWorkflowService = {
  get: async (ticketId: string) => {
    const response = await apiClient.get<ApiBody<TicketWorkflow>>(
      `/tickets/${ticketId}/workflow`,
    );
    return response.data;
  },

  start: async (ticketId: string, flowId?: string) => {
    const response = await apiClient.post<ApiBody<TicketWorkflow>>(
      `/tickets/${ticketId}/workflow/start`,
      flowId ? { flow_id: flowId } : {},
    );
    return response.data;
  },

  advance: async (ticketId: string, fromStepId: string, note?: string) => {
    const response = await apiClient.post<ApiBody<TicketWorkflow>>(
      `/tickets/${ticketId}/workflow/advance`,
      { from_step_id: fromStepId, ...(note ? { note } : {}) },
    );
    return response.data;
  },

  sendBack: async (ticketId: string, fromStepId: string, note: string) => {
    const response = await apiClient.post<ApiBody<TicketWorkflow>>(
      `/tickets/${ticketId}/workflow/return`,
      { from_step_id: fromStepId, note },
    );
    return response.data;
  },

  getCustomer: async (ticketId: string) => {
    const response = await apiClient.get<ApiBody<TicketCustomer | null>>(
      `/tickets/${ticketId}/customer`,
    );
    return response.data;
  },

  setCustomer: async (ticketId: string, customerId: string | null) => {
    const response = await apiClient.put<ApiBody<TicketCustomer | null>>(
      `/tickets/${ticketId}/customer`,
      { customer_id: customerId },
    );
    return response.data;
  },

  getCalls: async (ticketId: string) => {
    const response = await apiClient.get<ApiBody<PagedCalls>>(
      `/tickets/${ticketId}/calls`,
      { params: { page_size: 50 } },
    );
    return response.data;
  },

  getConversationLinks: async (ticketId: string) => {
    const response = await apiClient.get<ApiBody<PagedLinks>>(
      `/ticket-conversation-links`,
      { params: { ticket_id: ticketId, page_size: 100 } },
    );
    return response.data;
  },

  getConversationTickets: async (conversationId: number) => {
    const response = await apiClient.get<
      ApiBody<{ items: ConversationTicket[] }>
    >(`/ticket-conversation-links`, {
      params: { conversation_id: conversationId, page_size: 50 },
    });
    return response.data;
  },

  createFromConversation: async (
    payload: CreateTicketFromConversationRequest,
  ) => {
    const response = await apiClient.post<
      ApiBody<{ id: string; code: string }>
    >(`/tickets`, payload);
    return response.data;
  },

  createForCustomer: async (payload: CreateTicketForCustomerRequest) => {
    const response = await apiClient.post<
      ApiBody<{ id: string; code: string }>
    >(`/tickets`, payload);
    return response.data;
  },

  linkConversation: async (ticketId: string, conversationId: number) => {
    const response = await apiClient.post<ApiBody<TicketConversationLink>>(
      `/ticket-conversation-links`,
      { ticket_id: ticketId, conversation_id: conversationId },
    );
    return response.data;
  },

  unlinkConversation: async (linkId: string) => {
    const response = await apiClient.delete<ApiBody<{ id: string }>>(
      `/ticket-conversation-links/${linkId}`,
    );
    return response.data;
  },

  updateStatus: async (ticketId: string, status: string) => {
    const response = await apiClient.post<ApiBody<unknown>>(
      `/tickets/${ticketId}/status`,
      { status },
    );
    return response.data;
  },
};
