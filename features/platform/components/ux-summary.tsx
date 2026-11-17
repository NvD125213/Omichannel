"use client";


import { useLocale } from "@/contexts/locale-context";
import { useQuery } from "@tanstack/react-query";
import apiClient from "@/lib/api-client";

const EVENT_LABELS: Record<string, string> = {
  ai_suggest_reply: "Gợi ý trả lời bằng AI",
  ai_summary: "Tóm tắt hội thoại",
  ai_ticket_draft: "Điền ticket bằng AI",
  ticket_from_chat: "Tạo ticket từ chat",
  ticket_view_used: "Dùng chế độ xem ticket",
  kanban_quick_action: "Thao tác nhanh trên Kanban",
  gap_to_faq: "Thêm FAQ từ câu bot chưa trả lời",
};

interface UxSummaryItem {
  name: string;
  count: number;
  users: number;
}

export function UxSummary() {
  const { tx: i18n } = useLocale();
  const { data } = useQuery({
    queryKey: ["ux-summary"],
    queryFn: async () => {
      const response = await apiClient.get<{ data: { items: UxSummaryItem[] } }>(
        "/ux/summary",
      );
      return response.data.data.items;
    },
  });
  const items = data ?? [];

  return (
    <section className="mx-4 mt-4 rounded-lg border p-4 lg:mx-6">
      <h2 className="mb-3 text-sm font-semibold">{i18n("Mức dùng tính năng, 30 ngày qua")}</h2>
      {items.length === 0 ? (
        <p className="text-muted-foreground text-sm">{i18n("Chưa có dữ liệu.")}</p>
      ) : (
        <ul className="divide-y">
          {items.map((item) => (
            <li key={item.name} className="flex justify-between gap-4 py-2 text-sm">
              <span>{i18n(EVENT_LABELS[item.name]) ?? item.name}</span>
              <span className="text-muted-foreground tabular-nums">
                {item.count} {i18n("lượt,")} {item.users} {i18n("người")}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
