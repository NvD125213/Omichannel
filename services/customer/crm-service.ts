import apiClient from "@/lib/api-client";
import type {
  CustomFieldValue,
  ObjectSchemaField,
  ObjectSchemaSection,
} from "@/services/object-schema/service";
import type { ApiResponse, Pagination } from "./service";

export interface CustomerBrief {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
}

export interface OpenTicket {
  id: string;
  code: string;
  title: string;
  status: string;
  priority: string | null;
  created_at: string;
}

export type CustomerMatchStatus = "linked" | "matched" | "ambiguous" | "none";

export interface CustomerMatchContext {
  match_status: CustomerMatchStatus;
  customer: CustomerBrief | null;
  candidates: CustomerBrief[];
  open_tickets: OpenTicket[];
}

export interface ConversationCustomerContext extends CustomerMatchContext {
  contact: {
    id: number | null;
    name: string | null;
    phone: string | null;
    email: string | null;
    channel: string | null;
    labels: string[];
    attributes: Partial<
      Record<"company_name" | "city" | "country" | "description", string>
    >;
    conversation_created_at: number | string | null;
  };
}

export type TimelineKind = "conversation" | "call" | "ticket" | "note";

interface TimelineBase {
  id: string;
  occurred_at: string | null;
}

export interface TimelineTicket extends TimelineBase {
  kind: "ticket";
  data: {
    id: string;
    code: string;
    title: string;
    status: string;
    priority: string | null;
    closed_at: string | null;
  };
}

export interface TimelineCall extends TimelineBase {
  kind: "call";
  data: {
    id: string;
    sip_call_id: string;
    direction: string;
    status: string | null;
    phone_number: string;
    duration: number | null;
    billsec: number | null;
    recording_url: string | null;
    ticket_id: string | null;
    username: string | null;
  };
}

export interface TimelineConversation extends TimelineBase {
  kind: "conversation";
  data: {
    conversation_id: number;
    inbox_id: number | null;
    channel: string | null;
    contact_name: string | null;
    status: string | null;
    ticket_id: string | null;
    ticket_code: string | null;
  };
}

export interface TimelineNote extends TimelineBase {
  kind: "note";
  data: { id: string; content: string; username: string | null };
}

export type TimelineItem =
  | TimelineTicket
  | TimelineCall
  | TimelineConversation
  | TimelineNote;

export interface CustomerProfile {
  customer: CustomerBrief & {
    tenant_id: string | null;
    is_active: number;
    created_at: string;
    custom_fields: Record<string, CustomFieldValue>;
    merged_into: string | null;
    merged_contacts: { phone?: string; email?: string }[];
    tags: { id: string; name: string; color: string | null }[];
  };
  sections: ObjectSchemaSection[];
  fields: ObjectSchemaField[];
  summary: {
    notes: number;
    tickets?: number;
    open_tickets?: number;
    calls?: number;
  };
  timeline: {
    items: TimelineItem[];
    conversations_partial: boolean;
    pagination: Pagination;
  };
}

export interface GetCustomerProfileParams {
  page?: number;
  page_size?: number;
  kind?: TimelineKind;
}

export interface DuplicateGroup {
  match_on: ("phone" | "email")[];
  customers: (CustomerBrief & { created_at: string })[];
}

export interface MergePreview {
  target: CustomerBrief;
  sources: (CustomerBrief & {
    tickets: number;
    calls: number;
    notes: number;
    tags: number;
    custom_field_conflicts: Record<string, { kept: unknown; dropped: unknown }>;
    contact_differences: { phone?: string; email?: string };
  })[];
}

export interface CustomerImportResult {
  total_rows: number;
  created: number;
  failed: number;
  errors: { row: number; messages: string[] }[];
  errors_truncated: boolean;
  ignored_columns: string[];
}

/** 409 kèm `candidates` nghĩa là có nhiều khách trùng và người dùng phải chọn. */
export interface CustomerLinkResult {
  customer_id?: string;
  created?: boolean;
  linked_calls?: number;
  match_status?: CustomerMatchStatus;
  candidates?: CustomerBrief[];
}

export interface ConvertLeadRequest {
  source: "provided_info" | "agent";
  lead_id: string;
  customer_id?: string;
  name?: string;
  phone?: string;
  email?: string;
  note?: string;
}

export interface ExportCustomersParams {
  search?: string;
  is_active?: number;
}

async function downloadExcel(
  path: string,
  filename: string,
  params?: object,
): Promise<void> {
  const response = await apiClient.get<Blob>(path, {
    params,
    responseType: "blob",
    timeout: 120000,
  });
  const blob = response.data;
  // Lỗi nghiệp vụ vẫn trả HTTP 200 dạng JSON
  if (blob.type.includes("json")) {
    const body = JSON.parse(await blob.text()) as { message?: string };
    throw new Error(body.message || "Không tải được file");
  }
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

export const customerCrmService = {
  getProfile: async (id: string, params: GetCustomerProfileParams) => {
    const response = await apiClient.get<ApiResponse<CustomerProfile>>(
      `/customers/${id}/profile`,
      { params },
    );
    return response.data;
  },

  addNote: async (id: string, content: string) => {
    const response = await apiClient.post<ApiResponse<{ id: string }>>(
      `/customers/${id}/notes`,
      { content },
    );
    return response.data;
  },

  getConversationCustomer: async (
    conversationId: number,
    tenantId?: string,
  ) => {
    const response = await apiClient.get<
      ApiResponse<ConversationCustomerContext>
    >("/customers/conversation-customer", {
      params: { conversation_id: conversationId, tenant_id: tenantId },
    });
    return response.data;
  },

  createFromConversation: async (data: {
    conversation_id: number;
    customer_id?: string;
    tenant_id?: string;
  }) => {
    const response = await apiClient.post<ApiResponse<CustomerLinkResult>>(
      "/customers/from-conversation",
      data,
    );
    return response.data;
  },

  convertLead: async (data: ConvertLeadRequest) => {
    const response = await apiClient.post<ApiResponse<CustomerLinkResult>>(
      "/customers/from-lead",
      data,
    );
    return response.data;
  },

  getDuplicates: async (params: { page?: number; page_size?: number }) => {
    const response = await apiClient.get<
      ApiResponse<{ items: DuplicateGroup[]; pagination: Pagination }>
    >("/customers/duplicates", { params });
    return response.data;
  },

  previewMerge: async (targetId: string, sourceIds: string[]) => {
    const search = new URLSearchParams();
    sourceIds.forEach((id) => search.append("source_ids", id));
    const response = await apiClient.get<ApiResponse<MergePreview>>(
      `/customers/${targetId}/merge-preview?${search.toString()}`,
    );
    return response.data;
  },

  merge: async (targetId: string, sourceIds: string[]) => {
    const response = await apiClient.post<ApiResponse<unknown>>(
      `/customers/${targetId}/merge`,
      { source_customer_ids: sourceIds, confirm: true },
    );
    return response.data;
  },

  importCustomers: async (file: File) => {
    const formData = new FormData();
    formData.append("file", file);
    const response = await apiClient.post<ApiResponse<CustomerImportResult>>(
      "/customers/import",
      formData,
      {
        headers: { "Content-Type": "multipart/form-data" },
        timeout: 120000,
      },
    );
    return response.data;
  },

  downloadTemplate: () =>
    downloadExcel("/customers/import-template", "mau-nhap-khach-hang.xlsx"),

  exportCustomers: (params: ExportCustomersParams) =>
    downloadExcel("/customers/export", "khach-hang.xlsx", params),
};
