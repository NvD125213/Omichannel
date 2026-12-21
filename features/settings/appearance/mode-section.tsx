"use client";

import { useCircularTransition } from "@/hooks/use-circular-transitions";
import { cn } from "@/lib/utils";
import { Monitor, Moon, Sun } from "lucide-react";
import { useLocale } from "@/contexts/locale-context";
import { useTheme } from "next-themes";
import * as React from "react";
import { OptionCard, SettingGroup } from "./setting-primitives";
import "./circular-transition.css";

const MODE_OPTIONS = [
  { value: "light", label: "Sáng", icon: Sun },
  { value: "dark", label: "Tối", icon: Moon },
  { value: "system", label: "Theo thiết bị", icon: Monitor },
] as const;

/** Hình thu nhỏ cố định màu (không theo bảng màu) để mỗi chế độ luôn nhận ra được. */
function ModeThumb({ mode }: { mode: "light" | "dark" | "system" }) {
  const box = (dark: boolean) => (
    <div
      className={cn(
        "flex-1 space-y-1.5 p-2",
        dark ? "bg-slate-950" : "bg-slate-100",
      )}
    >
      {[0, 1].map((i) => (
        <div
          key={i}
          className={cn(
            "flex items-center gap-1.5 rounded p-1.5 shadow-sm",
            dark ? "bg-slate-800" : "bg-white",
          )}
        >
          <div
            className={cn(
              "size-2.5 rounded-full",
              dark ? "bg-slate-500" : "bg-slate-300",
            )}
          />
          <div
            className={cn(
              "h-1.5 w-8 rounded-full",
              dark ? "bg-slate-500" : "bg-slate-300",
            )}
          />
        </div>
      ))}
    </div>
  );

  return (
    <div className="flex overflow-hidden rounded-md border border-slate-300/70">
      {mode === "system" ? (
        <>
          {box(false)}
          {box(true)}
        </>
      ) : (
        box(mode === "dark")
      )}
    </div>
  );
}

export function ModeSection() {
  const { theme, setTheme } = useTheme();
  const { t } = useLocale();
  const { startTransition } = useCircularTransition();
  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => setMounted(true), []);

  // next-themes chỉ biết chế độ đã lưu sau khi mount; tránh lệch với HTML dựng sẵn
  const current = mounted ? (theme ?? "system") : null;

  return (
    <SettingGroup
      title={t("Chế độ hiển thị")}
      description={t("Chọn nền sáng, nền tối hoặc để tự đổi theo cài đặt của thiết bị.")}
    >
      <div
        role="group"
        aria-label={t("Chế độ hiển thị")}
        className="grid grid-cols-3 gap-2.5"
      >
        {MODE_OPTIONS.map(({ value, label, icon: Icon }) => (
          <OptionCard
            key={value}
            selected={current === value}
            onSelect={(event) => {
              if (value === theme) return;
              // Hiệu ứng loang tròn từ chỗ bấm
              startTransition({ x: event.clientX, y: event.clientY }, () =>
                setTheme(value),
              );
            }}
            className="space-y-2 p-2"
          >
            <ModeThumb mode={value} />
            <span className="flex min-w-0 items-center justify-center gap-1.5 pb-0.5 text-center text-xs leading-tight font-medium text-balance sm:text-sm">
              <Icon className="size-3.5 shrink-0" />
              {t(label)}
            </span>
          </OptionCard>
        ))}
      </div>
    </SettingGroup>
  );
}
