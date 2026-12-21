import apiClient from "@/lib/api-client";

export interface CustomerProvidedInfo {
  id: string;
  name: string;
  email: string;
  phone: string;
  description: string;
  tenant_id: string;
  converted_customer_id?: string | null;
  converted_at?: string | null;
  /** Cách thu lead: ai_agent, web_form, staff, import, api, telesale (features/crm/catalog.ts) */
  source?: string;
  /** Kênh khách liên hệ: website, zalo, facebook, ... */
  channel?: string | null;
  source_detail?: LeadSourceDetail | null;
  status?: string;
  assigned_to?: string | null;
  created_at?: string;
  updated_at?: string;
}

/** Chi tiết truy vết nguồn do backend ghi (lead AI) hoặc app nhập lead gửi kèm */
export interface LeadSourceDetail {
  messaging_account_id?: number;
  conversation_id?: number;
  inbox_id?: number;
  inbox_name?: string | null;
  contact_id?: number;
  kg_agent_id?: string;
  referer?: string;
  captured_at?: string;
  touches?: {
    conversation_id?: number;
    channel?: string;
    inbox_name?: string | null;
    at?: string;
  }[];
  [key: string]: unknown;
}

export interface CustomerProvidedInfoRequest {
  name: string;
  email: string;
  phone: string;
  description: string;
  tenant_id: string;
}

export type UpdateCustomerProvidedInfoRequest = CustomerProvidedInfoRequest;

/** Chỉ gửi trường cần đổi (trạng thái, người phụ trách...) */
export type PatchLeadRequest = Partial<{
  name: string;
  email: string;
  phone: string;
  description: string;
  status: string;
  channel: string;
  assigned_to: string | null;
}>;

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

export type CustomerProvidedInfoSortBy =
  | "name"
  | "email"
  | "phone"
  | "created_at"
  | "updated_at";

export interface GetCustomerProvidedInfoParams {
  id?: string;
  page?: number;
  page_size?: number;
  search?: string;
  sort_by?: CustomerProvidedInfoSortBy;
  sort_order?: "asc" | "desc";
  source?: string;
  channel?: string;
  status?: string;
  /** "me" | "none" | id nhân viên */
  assignee?: string;
}

export type GetCustomerProvidedInfoListResponse = ApiResponse<{
  items: CustomerProvidedInfo[];
  pagination: Pagination;
}>;

export type GetCustomerProvidedInfoDetailResponse =
  ApiResponse<CustomerProvidedInfo>;

export type CreateCustomerProvidedInfoResponse =
  ApiResponse<CustomerProvidedInfo>;

export type UpdateCustomerProvidedInfoResponse =
  ApiResponse<CustomerProvidedInfo>;

export type DeleteCustomerProvidedInfoResponse = ApiResponse<void>;

export const customerProvidedInfoService = {
  getCustomerProvidedInfos: async (
    params: GetCustomerProvidedInfoParams,
  ): Promise<GetCustomerProvidedInfoListResponse> => {
    const response = await apiClient.get<GetCustomerProvidedInfoListResponse>(
      "/customer-provided-info",
      { params },
    );
    return response.data;
  },

  createCustomerProvidedInfo: async (data: CustomerProvidedInfoRequest) => {
    const response = await apiClient.post<CreateCustomerProvidedInfoResponse>(
      "/customer-provided-info",
      data,
    );
    return response.data;
  },

  updateCustomerProvidedInfo: async (
    id: string,
    data: UpdateCustomerProvidedInfoRequest,
  ) => {
    const response = await apiClient.put<UpdateCustomerProvidedInfoResponse>(
      `/customer-provided-info/${id}`,
      data,
    );
    return response.data;
  },

  patchLead: async (id: string, data: PatchLeadRequest) => {
    const response = await apiClient.put<UpdateCustomerProvidedInfoResponse>(
      `/customer-provided-info/${id}`,
      data,
    );
    if (response.data.status_code >= 400)
      throw new Error(response.data.message);
    return response.data;
  },

  deleteCustomerProvidedInfo: async (id: string) => {
    const response = await apiClient.delete<DeleteCustomerProvidedInfoResponse>(
      `/customer-provided-info/${id}`,
    );
    return response.data;
  },
};
