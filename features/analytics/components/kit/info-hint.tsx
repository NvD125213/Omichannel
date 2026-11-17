"use client";


import { useLocale } from "@/contexts/locale-context";
import { Info } from "lucide-react";
import { useRef, useState, type ReactNode } from "react";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

/**
 * Dấu "i" giải thích cách tính một chỉ số. Chuột: rê vào là hiện. Cảm ứng: chạm để mở / chạm lần nữa (hoặc chạm ra ngoài)
 * để đóng, vì Tooltip của Radix không tự mở khi chạm. Vùng chạm rộng hơn hình icon để ngón tay bấm trúng.
 */
export function InfoHint({
  label,
  children,
  className,
}: {
  label: string;
  children: ReactNode;
  className?: string;
}) {
  const { tx: i18n } = useLocale();
  const [open, setOpen] = useState(false);
  const pointerType = useRef<string>("mouse");

  return (
    <Tooltip open={open} onOpenChange={setOpen}>
      <TooltipTrigger asChild>
        <button
          type="button"
          aria-label={i18n(label)}
          onPointerDown={(event) => {
            pointerType.current = event.pointerType;
          }}
          onClick={() => {
            if (pointerType.current !== "mouse") setOpen((current) => !current);
          }}
          className={cn(
            "hover:text-foreground focus-visible:ring-ring relative shrink-0 rounded-sm outline-none focus-visible:ring-2",
            // Mở rộng vùng chạm ra ~36px mà không đổi bố cục
            "before:absolute before:-inset-2.5 before:content-['']",
            className,
          )}
        >
          <Info className="size-3.5" aria-hidden />
        </button>
      </TooltipTrigger>
      <TooltipContent side="top" className="max-w-64 text-xs leading-relaxed">
        {children}
      </TooltipContent>
    </Tooltip>
  );
}
