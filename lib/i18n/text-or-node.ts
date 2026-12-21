import type { ReactNode } from "react";

/** Dịch chuỗi do bảng vẽ ra (tiêu đề cột). Phần tử React giữ nguyên. */
export function textOrNode(
  node: ReactNode,
  t: (value: string) => string,
): ReactNode {
  return typeof node === "string" ? t(node) : node;
}
