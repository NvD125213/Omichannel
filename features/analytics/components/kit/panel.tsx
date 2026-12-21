import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Khung của một khối nội dung báo cáo: tiêu đề, mô tả, thao tác bên phải. */
export function Panel({
  title,
  description,
  actions,
  children,
  className,
  bodyClassName,
}: {
  title?: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <section className={cn("bg-card flex min-w-0 flex-col rounded-xl border shadow-xs", className)}>
      {(title || actions) && (
        <header className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2 px-4 pt-4">
          <div className="min-w-[8rem] flex-1">
            {title && <h3 className="text-sm font-semibold text-balance break-words">{title}</h3>}
            {description && (
              <p className="text-muted-foreground mt-0.5 text-xs leading-relaxed text-pretty">
                {description}
              </p>
            )}
          </div>
          {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
        </header>
      )}
      <div className={cn("min-w-0 flex-1 p-4", bodyClassName)}>{children}</div>
    </section>
  );
}

/** Tiêu đề một nhóm khối trên trang. */
export function Section({
  title,
  description,
  children,
  className,
}: {
  title: string;
  description?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("space-y-3", className)}>
      <div>
        <h2 className="text-base font-semibold tracking-tight text-balance break-words">{title}</h2>
        {description && (
          <p className="text-muted-foreground text-sm text-pretty">{description}</p>
        )}
      </div>
      {children}
    </section>
  );
}

export function EmptyNote({ children }: { children: ReactNode }) {
  return (
    <p className="text-muted-foreground py-10 text-center text-sm">{children}</p>
  );
}
