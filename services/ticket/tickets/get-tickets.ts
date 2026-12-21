import apiClient from "@/lib/api-client";
import { TicketTag } from "../ticket-tags/services";

export type TicketSlaStatus = "on_track" | "at_risk" | "breached" | "met";

export interface Ticket {
  id: string;
  tenant_id: string;
  code: string;
  title: string;
  description: string;
  status: string;
  priority: string;
  template_id: string;
  flow_id: string;
  sla_id: string;
  created_by: string;
  assigned_to: string;
  customer_id: string | null;
  customer_name?: string | null;
  customer_phone?: string | null;
  customer_email?: string | null;
  created_at: string;
  closed_at: string;
  sla_name: string | null;
  sla_status: TicketSlaStatus | null;
  sla_response_status: TicketSlaStatus | null;
  sla_resolution_status: TicketSlaStatus | null;
  first_response_due_at: string | null;
  resolution_due_at: string | null;
  first_responded_at: string | null;
  resolved_at: string | null;
  /** Sự kiện gần nhất của ticket; chỉ có ở trang chi tiết */
  last_activity_at?: string | null;
  template_name: string;
  flow_name: string;
  created_by_name: string;
  assigned_to_name: string;
  tags: TicketTag[];
  extension_data: any;
}

export interface GetTicketsResponse {
  status: string;
  status_code: number;
  message: string;
  data: {
    items: Ticket[];
    total: number;
    page: number;
    page_size: number;
    total_pages: number;
    /** Có khi gọi với `with_status_counts`, không tính lọc trạng thái */
    status_counts?: Record<string, number>;
  };
}

export interface GetTicketByIdResponse {
  status: string;
  status_code: number;
  message: string;
  data: Ticket;
}

export interface GetTicketByCodeResponse {
  status: string;
  status_code: number;
  message: string;
  data: Ticket;
}

// Lấy danh sách ticket
export const getTickets = async (params?: any) => {
  const response = await apiClient.get<GetTicketsResponse>("/tickets", {
    params,
    paramsSerializer: {
      indexes: null, // Serialize array as tag_ids=uuid1&tag_ids=uuid2 instead of tag_ids[]=uuid1&tag_ids[]=uuid2
    },
  });
  return response.data;
};

// Lấy ticket theo id
export const getTicketById = async (id: string) => {
  const response = await apiClient.get<GetTicketByIdResponse>(`/tickets/${id}`);
  return response.data;
};

// Lấy ticket theo code
export const getTicketByCode = async (code: string) => {
  const response = await apiClient.get<GetTicketByCodeResponse>(
    `/tickets/code/${code}`,
  );
  return response.data;
};
