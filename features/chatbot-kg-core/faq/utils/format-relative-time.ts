import { tr, asText } from "@/lib/i18n/translate";
import { convertDateTime, parseApiDateTime } from "@/utils/convert-time";

export function formatRelativeTime(isoString: string): string {
  const then = parseApiDateTime(isoString).getTime();
  const diffMs = Date.now() - then;

  if (Number.isNaN(then)) return "—";

  const diffMins = Math.floor(diffMs / 60_000);
  const diffHours = Math.floor(diffMs / 3_600_000);
  const diffDays = Math.floor(diffMs / 86_400_000);
  const diffWeeks = Math.floor(diffDays / 7);

  if (diffMins < 1) return tr("Vừa xong");
  if (diffMins < 60)
    return tr("{diffMins} phút trước", { diffMins: asText(diffMins) });
  if (diffHours < 24)
    return tr("{diffHours} giờ trước", { diffHours: asText(diffHours) });
  if (diffDays === 1) return tr("Hôm qua");
  if (diffDays < 7)
    return tr("{diffDays} ngày trước", { diffDays: asText(diffDays) });
  if (diffWeeks < 5)
    return tr("{diffWeeks} tuần trước", { diffWeeks: asText(diffWeeks) });

  return convertDateTime(isoString, "short").date;
}
