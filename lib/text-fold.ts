/** Chữ thường, bỏ dấu tiếng Việt: dùng để tìm kiếm không phân biệt dấu. */
export function fold(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/g, "d");
}
