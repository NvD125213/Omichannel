/**
 * Danh mục phông chữ giao diện. Chỉ chứa dữ liệu thuần để cả server lẫn client dùng chung;
 * phần nạp phông thật (next/font) nằm ở `app/fonts.ts`.
 *
 * Mỗi phông (trừ "system") phải có: biến CSS `--font-<value>` do `app/fonts.ts` đặt trên <body>,
 * và luật `:root.font-<value> body` trong `app/globals.css`. Thêm phông mới thì sửa đủ ba nơi.
 */
export interface FontOptionMeta {
  /** Khóa lưu trong trình duyệt và hậu tố của class `font-<value>` trên <html> */
  value: string;
  label: string;
  /** Mô tả ngắn hiện dưới tên phông */
  hint: string;
  /** Giá trị `font-family` để vẽ mẫu "Aa" ngay trên thẻ chọn */
  sample: string;
}

export const FONT_OPTIONS = [
  {
    value: "noto-sans",
    label: "Noto Sans",
    hint: "Mặc định, rõ nét, đủ dấu tiếng Việt",
    sample: "var(--font-noto-sans), sans-serif",
  },
  {
    value: "inter",
    label: "Inter",
    hint: "Hiện đại, chuyên cho giao diện",
    sample: "var(--font-inter), sans-serif",
  },
  {
    value: "be-vietnam-pro",
    label: "Be Vietnam Pro",
    hint: "Thiết kế riêng cho tiếng Việt",
    sample: "var(--font-be-vietnam-pro), sans-serif",
  },
  {
    value: "roboto",
    label: "Roboto",
    hint: "Quen thuộc, gọn gàng",
    sample: "var(--font-roboto), sans-serif",
  },
  {
    value: "open-sans",
    label: "Open Sans",
    hint: "Thân thiện, dễ đọc đoạn dài",
    sample: "var(--font-open-sans), sans-serif",
  },
  {
    value: "source-sans-3",
    label: "Source Sans 3",
    hint: "Hẹp, hiển thị được nhiều chữ",
    sample: "var(--font-source-sans-3), sans-serif",
  },
  {
    value: "ibm-plex-sans",
    label: "IBM Plex Sans",
    hint: "Kỹ thuật, nghiêm túc",
    sample: "var(--font-ibm-plex-sans), sans-serif",
  },
  {
    value: "manrope",
    label: "Manrope",
    hint: "Hình học, hiện đại",
    sample: "var(--font-manrope), sans-serif",
  },
  {
    value: "plus-jakarta-sans",
    label: "Plus Jakarta Sans",
    hint: "Mềm mại, nhiều cá tính",
    sample: "var(--font-plus-jakarta-sans), sans-serif",
  },
  {
    value: "nunito",
    label: "Nunito",
    hint: "Bo tròn, gần gũi",
    sample: "var(--font-nunito), sans-serif",
  },
  {
    value: "montserrat",
    label: "Montserrat",
    hint: "Rộng, nổi bật tiêu đề",
    sample: "var(--font-montserrat), sans-serif",
  },
  {
    value: "lexend",
    label: "Lexend",
    hint: "Giãn rộng, giảm mỏi mắt",
    sample: "var(--font-lexend), sans-serif",
  },
  {
    value: "system",
    label: "Phông của thiết bị",
    hint: "Dùng phông hệ điều hành, tải nhanh nhất",
    sample: "system-ui, sans-serif",
  },
] as const satisfies readonly FontOptionMeta[];

export type FontOption = (typeof FONT_OPTIONS)[number]["value"];

export const DEFAULT_FONT: FontOption = "noto-sans";

export const FONT_VALUES: readonly string[] = FONT_OPTIONS.map((f) => f.value);

/**
 * Khóa cũ (trước khi có danh mục này) trỏ sang khóa mới. Trước đây "inter" thực chất là Noto Sans
 * nên người đã lưu "inter" cần giữ nguyên phông họ đang thấy.
 */
export const LEGACY_FONT_ALIASES: Record<string, FontOption> = {
  inter: "noto-sans",
  manrope: "manrope",
  system: "system",
};

export interface FontSizeOptionMeta {
  value: string;
  label: string;
  /** Tỷ lệ so với cỡ chữ gốc của trình duyệt (phần trăm) */
  percent: number;
}

export const FONT_SIZE_OPTIONS = [
  { value: "sm", label: "Nhỏ", percent: 90 },
  { value: "md", label: "Chuẩn", percent: 100 },
  { value: "lg", label: "Lớn", percent: 110 },
  { value: "xl", label: "Rất lớn", percent: 125 },
] as const satisfies readonly FontSizeOptionMeta[];

export type FontSizeOption = (typeof FONT_SIZE_OPTIONS)[number]["value"];

export const DEFAULT_FONT_SIZE: FontSizeOption = "md";

export const FONT_SIZE_VALUES: readonly string[] = FONT_SIZE_OPTIONS.map(
  (f) => f.value,
);

export function fontSizePercent(value: string): number {
  return (
    FONT_SIZE_OPTIONS.find((f) => f.value === value)?.percent ??
    FONT_SIZE_OPTIONS[1].percent
  );
}

export const FONT_STORAGE_KEY = "app-font-family";
export const FONT_SIZE_STORAGE_KEY = "app-font-size";
/** Khóa cũ của FontProvider; chỉ còn để đọc khi chuyển sang khóa mới. */
export const LEGACY_FONT_STORAGE_KEY = "app-font";
