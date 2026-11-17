"use client";

import { useLocale } from "@/contexts/locale-context";
import { cn } from "@/lib/utils";

export const documentTableEmptyValueClass =
  "text-xs italic text-muted-foreground/65";

export function DocumentTableEmptyValue({
  className,
}: {
  className?: string;
}) {
  const { tx: i18n } = useLocale();
  return (
    <span className={cn(documentTableEmptyValueClass, className)}>
      {i18n("không có dữ liệu")}
    </span>
  );
}
