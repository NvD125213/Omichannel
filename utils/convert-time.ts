import { currentLocale } from "@/lib/i18n/translate";

type DisplayFormat = "text" | "short";

/** Chuẩn hóa ISO từ API (có thể có >3 chữ số phần thập phân giây). */
export function parseApiDateTime(isoString: string): Date {
  const normalized = isoString.replace(/(\.\d{3})\d+(?=[Z+-])/, "$1");
  return new Date(normalized);
}

export function convertDateTime(
  isoString: string,
  format: DisplayFormat = "text",
): {
  date: string;
  time: string;
  datetime: string;
} {
  const date = parseApiDateTime(isoString);

  const day = date.getDate().toString().padStart(2, "0");
  const month = (date.getMonth() + 1).toString().padStart(2, "0");
  const year = date.getFullYear();

  const hours = date.getHours().toString().padStart(2, "0");
  const minutes = date.getMinutes().toString().padStart(2, "0");
  const seconds = date.getSeconds().toString().padStart(2, "0");

  // Dạng chữ. Tiếng Anh dùng lịch của trình duyệt; tiếng Việt giữ câu gốc.
  const dateText =
    currentLocale() === "en"
      ? new Intl.DateTimeFormat("en-US", {
          day: "numeric",
          month: "long",
          year: "numeric",
        }).format(date)
      : `Ngày ${day} tháng ${month} năm ${year}`;
  const timeText =
    currentLocale() === "en"
      ? new Intl.DateTimeFormat("en-US", {
          hour: "numeric",
          minute: "2-digit",
          second: "2-digit",
        }).format(date)
      : `${hours} giờ ${minutes} phút ${seconds} giây`;

  // Dạng số ngắn
  const dateShort = `${day}/${month}/${year}`;
  const timeShort = `${hours}:${minutes}:${seconds}`;

  if (format === "short") {
    return {
      date: dateShort,
      time: timeShort,
      datetime: `${dateShort} ${timeShort}`,
    };
  }

  return {
    date: dateText,
    time: timeText,
    datetime: `${dateText} ${timeText}`,
  };
}
