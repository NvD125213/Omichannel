import apiClient from "@/lib/api-client";

export type ObjectType = "customer";
export type ObjectFieldType =
  | "text"
  | "phone"
  | "email"
  | "date"
  | "select"
  | "radio"
  | "multi_select";
export type ObjectFieldWidth = "full" | "half";

export interface ObjectSchemaSection {
  id: string;
  title: string;
}

export interface ObjectFieldOption {
  value: string;
  label: string;
  active: boolean;
}

/** `multi_select` lưu mảng, các kiểu còn lại lưu chuỗi. */
export type CustomFieldValue = string | string[];

export interface ObjectSchemaField {
  key: string;
  label: string;
  type: ObjectFieldType;
  section_id: string;
  width: ObjectFieldWidth;
  required: boolean;
  searchable: boolean;
  show_in_list: boolean;
  active: boolean;
  system: boolean;
  options?: ObjectFieldOption[];
}

export interface ObjectSchema {
  object_type: ObjectType;
  tenant_id: string;
  version: number;
  sections: ObjectSchemaSection[];
  fields: ObjectSchemaField[];
}

export interface UpdateObjectSchemaRequest {
  version: number;
  sections: ObjectSchemaSection[];
  fields: ObjectSchemaField[];
  tenant_id?: string;
}

interface ObjectSchemaResponse {
  status: string;
  status_code: number;
  message: string;
  data: ObjectSchema | null;
}

const systemField = (
  key: string,
  label: string,
  type: ObjectFieldType,
  required: boolean,
): ObjectSchemaField => ({
  key,
  label,
  type,
  section_id: "general",
  width: "full",
  required,
  searchable: true,
  show_in_list: true,
  active: true,
  system: true,
});

/** Dùng khi chưa tải được cấu hình, ví dụ platform admin chưa gắn tenant. */
export const DEFAULT_CUSTOMER_SCHEMA: Pick<
  ObjectSchema,
  "sections" | "fields"
> = {
  sections: [{ id: "general", title: "Thông tin chung" }],
  fields: [
    systemField("name", "Tên khách hàng", "text", true),
    systemField("email", "Email", "email", false),
    systemField("phone", "Số điện thoại", "phone", false),
  ],
};

export const objectSchemaService = {
  getObjectSchema: async (objectType: ObjectType, tenantId?: string) => {
    const response = await apiClient.get<ObjectSchemaResponse>(
      `/object-schemas/${objectType}`,
      { params: tenantId ? { tenant_id: tenantId } : undefined },
    );
    return response.data;
  },

  updateObjectSchema: async (
    objectType: ObjectType,
    data: UpdateObjectSchemaRequest,
  ) => {
    const response = await apiClient.put<ObjectSchemaResponse>(
      `/object-schemas/${objectType}`,
      data,
    );
    return response.data;
  },
};
