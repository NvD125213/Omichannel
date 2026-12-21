"use client";


import { useLocale } from "@/contexts/locale-context";
import { ChevronDown, Lightbulb } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { cn } from "@/lib/utils";

export interface GuideStep {
  title: string;
  body?: ReactNode;
}

interface SettingsGuideProps {
  /** Khóa nhớ trạng thái đóng/mở theo từng trang */
  id: string;
  title?: string;
  intro?: ReactNode;
  steps: GuideStep[];
  /** Ví dụ trực quan, hiện bên phải trên màn hình rộng */
  example?: ReactNode;
  exampleCaption?: string;
  className?: string;
}

const storageKey = (id: string) => `settings-guide:${id}`;

/** Khung hướng dẫn gọn ở đầu trang thiết lập: mở sẵn lần đầu, nhớ khi người dùng đã thu lại. */
export function SettingsGuide({
  id,
  title = "Hướng dẫn nhanh",
  intro,
  steps,
  example,
  exampleCaption = "Ví dụ",
  className,
}: SettingsGuideProps) {
  const { tx: i18n } = useLocale();
  const [open, setOpen] = useState(true);

  useEffect(() => {
    try {
      if (window.localStorage.getItem(storageKey(id)) === "closed") setOpen(false);
    } catch {
      /* trình duyệt chặn lưu trữ thì giữ mặc định */
    }
  }, [id]);

  const change = (next: boolean) => {
    setOpen(next);
    try {
      window.localStorage.setItem(storageKey(id), next ? "open" : "closed");
    } catch {
      /* bỏ qua */
    }
  };

  return (
    <Collapsible
      open={open}
      onOpenChange={change}
      className={cn("rounded-xl border border-primary/20 bg-primary/5", className)}
    >
      <CollapsibleTrigger asChild>
        <button
          type="button"
          className="flex w-full cursor-pointer items-center gap-2 px-4 py-3 text-left"
        >
          <span className="flex size-7 items-center justify-center rounded-lg bg-primary/15 text-primary">
            <Lightbulb className="size-4" />
          </span>
          <span className="flex-1 text-sm font-semibold">{i18n(title)}</span>
          <ChevronDown
            className={cn(
              "text-muted-foreground size-4 transition-transform",
              open && "rotate-180",
            )}
          />
        </button>
      </CollapsibleTrigger>
      <CollapsibleContent>
        <div className="grid gap-4 px-4 pb-4 md:grid-cols-[1fr_minmax(0,22rem)]">
          <div className="space-y-3">
            {intro && (
              <p className="text-muted-foreground text-sm">
                {typeof intro === "string" ? i18n(intro) : intro}
              </p>
            )}
            <ol className="space-y-2.5">
              {steps.map((step, index) => (
                <li key={step.title} className="flex gap-3">
                  <span className="bg-primary text-primary-foreground mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold">
                    {index + 1}
                  </span>
                  <div className="min-w-0 space-y-0.5">
                    <p className="text-sm font-medium">{i18n(step.title)}</p>
                    {step.body && (
                      <div className="text-muted-foreground text-xs leading-relaxed">
                        {step.body}
                      </div>
                    )}
                  </div>
                </li>
              ))}
            </ol>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="text-muted-foreground h-7 px-2 text-xs"
              onClick={() => change(false)}
            >
              {i18n("Thu gọn hướng dẫn")}
            </Button>
          </div>
          {example && (
            <figure className="space-y-1.5">
              <figcaption className="text-muted-foreground text-[11px] font-medium tracking-wide uppercase">
                {i18n(exampleCaption)}
              </figcaption>
              <div className="bg-background pointer-events-none rounded-lg border p-3 shadow-sm select-none">
                {example}
              </div>
            </figure>
          )}
        </div>
      </CollapsibleContent>
    </Collapsible>
  );
}
