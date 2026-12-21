"use client";


import { useLocale } from "@/contexts/locale-context";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import type { Ticket } from "@/services/ticket/tickets/get-tickets";

const COLLAPSED_LENGTH = 320;

interface ExtensionRow {
  key: string;
  value: string;
}

/** Dữ liệu mở rộng có thể là object hoặc mảng {key, value}; chỉ giữ dòng có giá trị. */
function extensionRows(data: unknown): ExtensionRow[] {
  const entries: [string, unknown][] = Array.isArray(data)
    ? data.map((item) => [String(item?.key ?? ""), item?.value])
    : data && typeof data === "object"
      ? Object.entries(data as Record<string, unknown>)
      : [];
  return entries
    .map(([key, value]) => ({
      key: key.trim(),
      value:
        typeof value === "string" || typeof value === "number"
          ? String(value).trim()
          : "",
    }))
    .filter((row) => row.key && row.value);
}

/** Mô tả đầy đủ của ticket và các trường mở rộng theo mẫu. */
export function TicketDescriptionCard({ ticket }: { ticket: Ticket }) {
  const { tx: i18n } = useLocale();
  const [expanded, setExpanded] = useState(false);
  const description = (ticket.description ?? "").trim();
  const rows = extensionRows(ticket.extension_data);
  const isLong = description.length > COLLAPSED_LENGTH;

  if (!description && rows.length === 0) return null;

  return (
    <section className="space-y-4 rounded-lg border p-4">
      {description && (
        <div className="space-y-1.5">
          <h3 className="text-sm font-semibold">{i18n("Mô tả")}</h3>
          <p className="text-sm break-words whitespace-pre-line">
            {isLong && !expanded
              ? `${description.slice(0, COLLAPSED_LENGTH).trimEnd()}…`
              : description}
          </p>
          {isLong && (
            <Button
              type="button"
              variant="link"
              size="sm"
              className="h-auto p-0 text-xs"
              onClick={() => setExpanded((current) => !current)}
            >
              {expanded ? i18n("Thu gọn") : i18n("Xem đầy đủ")}
            </Button>
          )}
        </div>
      )}
      {rows.length > 0 && (
        <div className="space-y-2 border-t pt-3 first:border-t-0 first:pt-0">
          <h3 className="text-sm font-semibold">{i18n("Thông tin bổ sung")}</h3>
          <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-2">
            {rows.map((row) => (
              <div key={row.key} className="min-w-0">
                <dt className="text-muted-foreground text-xs">{row.key}</dt>
                <dd className="text-sm break-words">{row.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}
    </section>
  );
}
