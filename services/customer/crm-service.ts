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

export type SlaStatus = "on_track" | "at_risk" | "breached" | "met";

export interface OpenTicket {
  id: string;
  code: string;
  title: string;
  status: string;
  priority: string | null;
  created_at: string;
  assigned_to_name?: string | null;
  sla_status?: SlaStatus | null;
  resolution_due_at?: string | null;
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

/** Trí nhớ bot đã ghi về khách của một hội thoại. `by`: bot tự ghi hay nhân viên đã sửa (bot không ghi đè). */
export interface ConversationMemory {
  facts: { key: string; value: string; by: "bot" | "staff" }[];
  summary: string | null;
  conversation_count: number;
  updated_at: string | null;
  exists: boolean;
}

export interface UpdateConversationMemoryRequest {
  conversation_id: number;
  tenant_id?: string;
  /** Khóa: name, company, phone, email, need, quantity, budget, timeline, preferences. null để xóa mục. */
  facts?: Record<string, string | null>;
  summary?: string | null;
}

export type TimelineKind = "conversation" | "call" | "ticket" | "note" | "care";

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
    created_at?: string | null;
    assigned_to_name?: string | null;
    sla_status?: SlaStatus | null;
    resolution_due_at?: string | null;
    /** Hồ sơ công ty: ticket này thuộc đầu mối nào */
    customer_id?: string | null;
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
    ticket_code?: string | null;
    started_at?: string | null;
    answered_at?: string | null;
    hotline?: string | null;
    username: string | null;
    agent_name?: string | null;
    customer_id?: string | null;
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

/** Ghi chú trong nhật ký khách hàng; nguồn là cuộc gọi hoặc ticket nếu viết lúc đang xử lý. */
export interface CustomerNote {
  id: string;
  content: string;
  username: string | null;
  author_name?: string | null;
  created_by?: string | null;
  created_at?: string;
  updated_at?: string | null;
  is_pinned?: boolean;
  can_edit?: boolean;
  customer_id?: string | null;
  call?: {
    sip_call_id: string;
    direction: string;
    phone_number: string;
    started_at: string | null;
  } | null;
  ticket?: { id: string; code: string; title: string } | null;
}

export interface TimelineNote extends TimelineBase {
  kind: "note";
  data: CustomerNote;
}

/** Sự kiện chăm sóc: đổi nhóm phụ trách, đổi tình trạng, vào hoặc rời công ty, hẹn ngày chăm sóc */
export interface TimelineCare extends TimelineBase {
  kind: "care";
  data: {
    id: string;
    event: string;
    /** Câu mô tả dựng sẵn ở máy chủ */
    text: string;
    /** Rỗng khi hệ thống tự ghi */
    by_name: string | null;
    customer_id?: string | null;
  };
}

export type TimelineItem =
  | TimelineTicket
  | TimelineCall
  | TimelineConversation
  | TimelineNote
  | TimelineCare;

export interface CustomerSummary {
  notes: number;
  tickets?: number;
  open_tickets?: number;
  resolved_tickets?: number;
  calls?: number;
  inbound_calls?: number;
  outbound_calls?: number;
  missed_calls?: number;
  talk_seconds?: number;
  conversations?: number;
  csat?: { average: number; count: number } | null;
  last_interaction_at: string | null;
}

export interface CustomerTag {
  id: string;
  name: string;
  color: string | null;
}

/** Đầu mối của một công ty (hồ sơ công ty gộp dòng thời gian của họ) */
export interface CompanyMember {
  id: string;
  name: string;
  contact_role: string | null;
  is_primary_contact: boolean;
}

export interface CustomerProfile {
  customer: CustomerBrief & {
    kind?: "contact" | "company";
    company_id?: string | null;
    tenant_id: string | null;
    is_active: number;
    created_at: string;
    updated_at?: string | null;
    created_by_name?: string | null;
    custom_fields: Record<string, CustomFieldValue>;
    merged_into: string | null;
    merged_contacts: { phone?: string; email?: string }[];
    tags: CustomerTag[];
  };
  sections: ObjectSchemaSection[];
  fields: ObjectSchemaField[];
  summary: CustomerSummary;
  pinned_notes: CustomerNote[];
  handled_by: { user_id: string; name: string; interactions: number }[];
  duplicates: CustomerBrief[];
  channels: { channel: string; conversations: number }[];
  timeline: CustomerTimeline;
  /** Chỉ có ở hồ sơ công ty */
  members: CompanyMember[];
  filtered_contact_id: string | null;
}

export interface CustomerTimeline {
  items: TimelineItem[];
  conversations_partial: boolean;
  pagination: Pagination;
}

/** Thông tin nhanh cho popup cuộc gọi và thẻ khách hàng trong ticket. */
export interface CustomerSnapshot {
  created_at: string;
  tags: CustomerTag[];
  highlights: { field: ObjectSchemaField; value: CustomFieldValue }[];
  summary: CustomerSummary;
  recent_notes: CustomerNote[];
}

export interface CustomerNotesPage {
  items: CustomerNote[];
  pagination: Pagination;
}

export interface NewCustomerNote {
  content: string;
  is_pinned?: boolean;
  /** Cuộc gọi đang xử lý khi viết ghi chú */
  sip_call_id?: string;
  /** Ticket đang xử lý khi viết ghi chú */
  ticket_id?: string;
}

export interface GetCustomerProfileParams {
  page?: number;
  page_size?: number;
  kind?: TimelineKind;
  /** Hồ sơ công ty: chỉ dòng thời gian của một đầu mối */
  contact_id?: string;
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

/** Mọi lead nằm ở danh sách lead OmniHub (customer-provided-info), kể cả lead AI agent thu */
export interface ConvertLeadRequest {
  source: "provided_info";
  lead_id: string;
  customer_id?: string;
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

  getTimeline: async (id: string, params: GetCustomerProfileParams) => {
    const response = await apiClient.get<ApiResponse<CustomerTimeline>>(
      `/customers/${id}/timeline`,
      { params },
    );
    return response.data;
  },

  getSnapshot: async (id: string) => {
    const response = await apiClient.get<ApiResponse<CustomerSnapshot>>(
      `/customers/${id}/snapshot`,
    );
    return response.data;
  },

  getNotes: async (
    id: string,
    params: { page?: number; page_size?: number; search?: string },
  ) => {
    const response = await apiClient.get<ApiResponse<CustomerNotesPage>>(
      `/customers/${id}/notes`,
      { params },
    );
    return response.data;
  },

  addNote: async (id: string, note: NewCustomerNote) => {
    const response = await apiClient.post<ApiResponse<CustomerNote>>(
      `/customers/${id}/notes`,
      note,
    );
    return response.data;
  },

  updateNote: async (
    id: string,
    noteId: string,
    data: { content?: string; is_pinned?: boolean },
  ) => {
    const response = await apiClient.put<ApiResponse<CustomerNote>>(
      `/customers/${id}/notes/${noteId}`,
      data,
    );
    return response.data;
  },

  deleteNote: async (id: string, noteId: string) => {
    const response = await apiClient.delete<ApiResponse<{ id: string }>>(
      `/customers/${id}/notes/${noteId}`,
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

  getConversationMemory: async (conversationId: number, tenantId?: string) => {
    const response = await apiClient.get<ApiResponse<ConversationMemory>>(
      "/customers/conversation-memory",
      { params: { conversation_id: conversationId, tenant_id: tenantId } },
    );
    return response.data;
  },

  updateConversationMemory: async (data: UpdateConversationMemoryRequest) => {
    const response = await apiClient.put<ApiResponse<ConversationMemory>>(
      "/customers/conversation-memory",
      data,
    );
    return response.data;
  },

  clearConversationMemory: async (
    conversationId: number,
    tenantId?: string,
  ) => {
    const response = await apiClient.delete<ApiResponse<{ removed: number }>>(
      "/customers/conversation-memory",
      { params: { conversation_id: conversationId, tenant_id: tenantId } },
    );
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
