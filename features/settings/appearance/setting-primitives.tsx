"use client";

import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useLocale } from "@/contexts/locale-context";
import { resolveVarRefs, type ThemeMode } from "@/lib/appearance/theme-engine";
import { cn } from "@/lib/utils";
import { Check, Moon, Sun } from "lucide-react";
import type * as React from "react";

/** Khối cài đặt dạng thẻ: có viền và nền rõ để các nhóm tách bạch trên nền chuyển sắc của trang. */
export function SettingGroup({
  title,
  description,
  action,
  headerClassName,
  children,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
  /** Ghi đè khoảng cách dưới phần đầu (vd. bỏ đi khi nội dung đang thu gọn) */
  headerClassName?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="bg-card text-card-foreground rounded-xl border p-4 shadow-xs sm:p-5">
      <div
        className={cn(
          "mb-4 flex items-start justify-between gap-3",
          headerClassName,
        )}
      >
        <div className="min-w-0">
          <h4 className="text-sm font-semibold break-words text-balance">{title}</h4>
          <p className="text-muted-foreground mt-0.5 text-xs leading-relaxed text-pretty">
            {description}
          </p>
        </div>
        {action ? <div className="shrink-0">{action}</div> : null}
      </div>
      <div className="space-y-5">{children}</div>
    </section>
  );
}

/** Tiêu đề nhỏ cho từng cụm lựa chọn bên trong một nhóm. */
export function SubLabel({
  children,
  hint,
}: {
  children: React.ReactNode;
  hint?: string;
}) {
  const { tx: i18n } = useLocale();
  return (
    <div className="mb-2">
      <div className="text-sm font-medium break-words">{children}</div>
      {i18n(hint) ? (
        <div className="text-muted-foreground text-xs leading-relaxed">
          {i18n(hint)}
        </div>
      ) : null}
    </div>
  );
}

/**
 * Thẻ chọn một phương án. Dùng aria-pressed (nút bật/tắt) thay vì role=radio vì chưa có điều hướng
 * bằng phím mũi tên; mỗi thẻ vẫn là một nút Tab được và Enter/Space chọn được.
 */
export function OptionCard({
  selected,
  onSelect,
  className,
  children,
  ...rest
}: {
  selected: boolean;
  onSelect: (event: React.MouseEvent<HTMLButtonElement>) => void;
  className?: string;
  children: React.ReactNode;
} & Omit<React.ComponentProps<"button">, "onSelect" | "onClick">) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onSelect}
      className={cn(
        "bg-background text-foreground relative min-w-0 cursor-pointer rounded-lg border p-2.5 text-left outline-none transition-[border-color,box-shadow]",
        "hover:border-foreground/30 focus-visible:ring-ring/50 focus-visible:ring-[3px]",
        selected ? "border-primary ring-primary/30 ring-2" : "border-border",
        className,
      )}
      {...rest}
    >
      {children}
      {selected ? (
        <span className="bg-primary text-primary-foreground absolute top-1.5 right-1.5 flex size-4 items-center justify-center rounded-full shadow-sm">
          <Check className="size-3" strokeWidth={3} />
        </span>
      ) : null}
    </button>
  );
}

/**
 * Hình thu nhỏ một bộ màu (thanh menu, nền, nút chính, màu nhấn) vẽ trực tiếp từ danh sách biến CSS,
 * nên thấy được bảng màu hoặc kiểu phối trước khi chọn, kể cả khi đang ở chế độ khác.
 */
export function ThemeThumb({
  vars,
  focus = "page",
  className,
}: {
  vars: Record<string, string>;
  /** "sidebar": thanh menu to để so sánh kiểu tô màu; "page": nền trang to */
  focus?: "sidebar" | "page";
  className?: string;
}) {
  // Một số giá trị tham chiếu biến khác (vd. thanh menu trung tính = var(--card)); phải tính theo bộ màu
  // đang vẽ chứ không phải theo màu của trang, nếu không hình sẽ sai khi xem chế độ khác với trang.
  const v = (name: string) => resolveVarRefs(vars[name] ?? "transparent", vars);
  const sidebar =
    vars["sidebar-bg-image"] && vars["sidebar-bg-image"] !== "none"
      ? v("sidebar-bg-image")
      : v("sidebar");
  const page =
    vars["background-image"] && vars["background-image"] !== "none"
      ? v("background-image")
      : v("background");

  return (
    <div
      aria-hidden
      className={cn("flex h-14 overflow-hidden rounded-md border", className)}
      style={{ background: page, borderColor: v("border") }}
    >
      <div
        className={cn("shrink-0", focus === "sidebar" ? "w-9" : "w-5")}
        style={{ background: sidebar }}
      />
      <div className="flex min-w-0 flex-1 flex-col justify-between p-1.5">
        <div
          className="h-1.5 w-2/3 rounded-full"
          style={{ background: v("foreground"), opacity: 0.55 }}
        />
        <div className="flex items-center gap-1">
          <div
            className="h-3.5 w-7 rounded-[4px]"
            style={{ background: v("primary") }}
          />
          <div
            className="h-3.5 w-5 rounded-[4px]"
            style={{ background: v("accent") }}
          />
          <div
            className="h-3.5 w-3 rounded-[4px]"
            style={{ background: v("secondary") }}
          />
        </div>
      </div>
    </div>
  );
}

/** Nút chọn xem/chỉnh chế độ sáng hay tối (chỉ đổi khung xem trước và bộ màu đang chỉnh, không đổi giao diện thật). */
export function ModeToggle({
  mode,
  onModeChange,
  className,
}: {
  mode: ThemeMode;
  onModeChange: (mode: ThemeMode) => void;
  className?: string;
}) {
  const { t } = useLocale();
  return (
    <ToggleGroup
      type="single"
      variant="outline"
      size="sm"
      value={mode}
      onValueChange={(value) => {
        // Bấm lại mục đang chọn trả về chuỗi rỗng: bỏ qua để luôn có một chế độ được chọn
        if (value === "light" || value === "dark") onModeChange(value);
      }}
      aria-label={t("Chế độ xem trước")}
      className={className}
    >
      <ToggleGroupItem value="light" aria-label={t("Xem chế độ sáng")}>
        <Sun className="size-3.5" />
        <span className="text-xs">{t("Sáng")}</span>
      </ToggleGroupItem>
      <ToggleGroupItem value="dark" aria-label={t("Xem chế độ tối")}>
        <Moon className="size-3.5" />
        <span className="text-xs">{t("Tối")}</span>
      </ToggleGroupItem>
    </ToggleGroup>
  );
}
