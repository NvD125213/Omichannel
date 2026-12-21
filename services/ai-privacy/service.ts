import apiClient from "@/lib/api-client";

export type PiiKind = "phone" | "email" | "address" | "bank" | "id_card";

export interface ApiResult<T> {
  status_code: number;
  message: string;
  data: T;
}

export interface AiPrivacySettings {
  phone: boolean;
  email: boolean;
  address: boolean;
  bank: boolean;
  id_card: boolean;
  /** Biến mẫu của từng loại, vd. {{SDT_1}} */
  tokens: Record<PiiKind, string>;
  labels: Record<PiiKind, string>;
}

export interface AiPrivacyPreview {
  masked: string;
  items: { token: string; kind: PiiKind; label: string; value: string }[];
  counts: Record<PiiKind, number>;
}

export async function getAiPrivacySettings() {
  const response = await apiClient.get<ApiResult<AiPrivacySettings>>(
    "/ai-privacy/settings",
  );
  return response.data;
}

export async function updateAiPrivacySettings(
  patch: Partial<Record<PiiKind, boolean>>,
) {
  const response = await apiClient.put<ApiResult<AiPrivacySettings>>(
    "/ai-privacy/settings",
    patch,
  );
  return response.data;
}

export async function previewAiPrivacy(
  text: string,
  kinds: PiiKind[],
  signal?: AbortSignal,
) {
  const response = await apiClient.post<ApiResult<AiPrivacyPreview>>(
    "/ai-privacy/preview",
    { text, kinds },
    { signal },
  );
  return response.data;
}

const KIND_WORDS: Record<PiiKind, string> = {
  phone: "số điện thoại",
  email: "email",
  address: "địa chỉ",
  bank: "số tài khoản",
  id_card: "số căn cước",
};

/** "2 số điện thoại, 1 email" từ số đếm; rỗng khi không che gì. */
export function describeMasked(
  counts?: Partial<Record<PiiKind, number>> | null,
): string {
  if (!counts) return "";
  return (Object.keys(KIND_WORDS) as PiiKind[])
    .filter((kind) => (counts[kind] ?? 0) > 0)
    .map((kind) => `${counts[kind]} ${KIND_WORDS[kind]}`)
    .join(", ");
}
