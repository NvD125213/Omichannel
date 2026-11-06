import { cn } from "@/lib/utils";
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

export interface StatiticCardProps {
  title: string;
  value: ReactNode;
  Icon: LucideIcon;
  description?: string;
  className?: string;
  /** Class nền ô icon (mặc định tím nhạt) */
  iconWrapperClassName?: string;
  /** Class màu icon (mặc định tím) */
  iconClassName?: string;
}

export default function StatiticCard({
  title,
  value,
  Icon,
  description,
  className,
  iconWrapperClassName,
  iconClassName,
}: StatiticCardProps) {
  return (
    <div
      className={cn(
        "flex flex-col rounded-2xl border border-border/50 bg-linear-to-br from-violet-500/5 p-6 shadow-sm transition-shadow hover:shadow-md",
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-muted-foreground">{title}</p>
        <div
          className={cn(
            "flex size-11 shrink-0 items-center justify-center rounded-xl bg-violet-100/90 dark:bg-violet-500/20",
            iconWrapperClassName,
          )}
          aria-hidden
        >
          <Icon
            className={cn(
              "size-5 text-violet-600 dark:text-violet-300",
              iconClassName,
            )}
            strokeWidth={2}
          />
        </div>
      </div>

      <p className="mt-4 text-3xl font-bold tracking-tight text-foreground">
        {value}
      </p>

      {description && (
        <p className="mt-2 text-sm text-muted-foreground">{description}</p>
      )}
    </div>
  );
}
