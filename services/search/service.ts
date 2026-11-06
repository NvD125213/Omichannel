import apiClient from "@/lib/api-client";

export interface SearchItem {
  id: string;
  title: string;
  subtitle: string | null;
  href: string;
}

export interface SearchGroup {
  type: string;
  label: string;
  items: SearchItem[];
}

interface SearchResponse {
  data: { groups: SearchGroup[]; took_ms: number };
}

export async function globalSearch(q: string, signal?: AbortSignal) {
  const response = await apiClient.get<SearchResponse>("/search", {
    params: { q, limit: 5 },
    signal,
  });
  return response.data.data;
}
