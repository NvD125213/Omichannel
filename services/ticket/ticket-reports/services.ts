import apiClient from "@/lib/api-client";

export interface OperationsReportParams {
  since: number;
  until: number;
}

export interface OperationsReportAgent {
  user_id: string;
  name: string | null;
  tickets_assigned: number;
  tickets_closed: number;
  tickets_breached: number;
  avg_resolution_minutes: number | null;
  calls_answered: number;
  calls_missed: number;
  call_duration_seconds: number;
}

export interface OperationsReportDay {
  date: string;
  tickets_created: number;
  tickets_closed: number;
  calls_inbound: number;
  calls_missed: number;
}

export interface OperationsReport {
  since: string;
  until: string;
  scope: "tenant" | "self";
  tickets: {
    created: number;
    closed: number;
    sla_tracked: number;
    sla_breached: number;
    sla_compliance_rate: number | null;
    avg_resolution_minutes: number | null;
  };
  calls: {
    inbound: number;
    answered: number;
    missed: number;
    outbound: number;
    total_duration_seconds: number;
    avg_duration_seconds: number | null;
  };
  daily: OperationsReportDay[];
  agents: OperationsReportAgent[];
}

interface ApiBody<T> {
  status: string;
  status_code: number;
  message: string;
  data: T;
}

export const getOperationsReport = async (params: OperationsReportParams) => {
  const res = await apiClient.get<ApiBody<OperationsReport>>(
    "/reports/operations",
    { params },
  );
  return res.data;
};

/** Backend trả lỗi dạng JSON với HTTP 200, nên phải kiểm tra loại nội dung của file. */
export const exportOperationsReport = async (
  params: OperationsReportParams,
) => {
  const res = await apiClient.get<Blob>("/reports/operations/export", {
    params,
    responseType: "blob",
  });
  if (res.data.type.includes("application/json")) {
    const body = JSON.parse(await res.data.text()) as ApiBody<unknown>;
    throw new Error(body.message);
  }
  return res.data;
};
