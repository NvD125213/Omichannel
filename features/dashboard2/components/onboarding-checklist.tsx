"use client";

import { useQuery } from "@tanstack/react-query";
import { Check, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { useLocale } from "@/contexts/locale-context";
import { cn } from "@/lib/utils";
import apiClient from "@/lib/api-client";

const DISMISS_KEY = "omichannel:onboarding:dismissed";

interface OnboardingStep {
  key: string;
  label: string;
  href: string;
  done: boolean;
}

/** Danh sách việc cho tenant mới. Tự ẩn khi xong hết hoặc khi người dùng đóng. */
export function OnboardingChecklist() {
  const [dismissed, setDismissed] = useState(true);
  useEffect(() => {
    try {
      setDismissed(localStorage.getItem(DISMISS_KEY) === "1");
    } catch {
      setDismissed(false);
    }
  }, []);

  const { data } = useQuery({
    queryKey: ["ux-onboarding"],
    queryFn: async () => {
      const response = await apiClient.get<{ data: { steps: OnboardingStep[] } }>(
        "/ux/onboarding",
      );
      return response.data.data.steps;
    },
  });

  const { t } = useLocale();
  const steps = data ?? [];
  const doneCount = steps.filter((step) => step.done).length;
  if (dismissed || steps.length === 0 || doneCount === steps.length) return null;

  const dismiss = () => {
    setDismissed(true);
    try {
      localStorage.setItem(DISMISS_KEY, "1");
    } catch {
      // Trình duyệt chặn lưu trữ thì lần sau danh sách hiện lại
    }
  };

  return (
    <section className="mb-4 rounded-lg border p-4">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="min-w-0 text-sm font-semibold text-balance">
          {t("Bắt đầu với OMNI HUB ({done}/{total})", {
            done: String(doneCount),
            total: String(steps.length),
          })}
        </h2>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-7 shrink-0"
          aria-label={t("Ẩn hướng dẫn")}
          onClick={dismiss}
        >
          <X className="size-4" />
        </Button>
      </div>
      <ul className="flex flex-wrap gap-2">
        {steps.map((step) => (
          <li key={step.key}>
            <Link
              href={step.href}
              className={cn(
                "inline-flex items-center gap-2 rounded-md border px-3 py-1.5 text-sm hover:bg-muted",
                step.done && "text-muted-foreground line-through",
              )}
            >
              <span
                className={cn(
                  "flex size-4 items-center justify-center rounded-full border",
                  step.done && "border-primary bg-primary text-primary-foreground",
                )}
              >
                {step.done && <Check className="size-3" />}
              </span>
              <span className="break-words">{t(step.label)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
