"use client";

import { Spinner } from "@/components/ui/spinner";
import { useLocale } from "@/contexts/locale-context";
import { cn } from "@/lib/utils";

type RouteLoadingScreenProps = {
  className?: string;
  message?: string;
};

export function RouteLoadingScreen({
  className,
  message = "Đang tải...",
}: RouteLoadingScreenProps) {
  const { tx: i18n } = useLocale();
  const text = typeof i18n(message) === "string" ? String(i18n(message)) : message;
  return (
    <div
      className={cn(
        "flex h-svh w-full flex-col items-center justify-center gap-3 bg-background",
        className,
      )}
    >
      <Spinner className="size-8 text-primary" />
      {i18n(message) ? (
        <p className="text-sm text-muted-foreground">{text}</p>
      ) : null}
    </div>
  );
}
