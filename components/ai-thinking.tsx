"use client";

import { Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

const STEP_INTERVAL_MS = 2200;

/** AI mất hơn 10 giây nên phải cho thấy đang làm gì, không để người dùng tưởng đã treo. */
export function AiThinking({
  steps,
  className,
}: {
  steps: string[];
  className?: string;
}) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(
      () => setIndex((current) => Math.min(current + 1, steps.length - 1)),
      STEP_INTERVAL_MS,
    );
    return () => clearInterval(timer);
  }, [steps.length]);

  return (
    <p
      role="status"
      aria-live="polite"
      className={cn("flex items-center gap-2 text-sm", className)}
    >
      <Sparkles className="text-primary size-4 shrink-0 animate-pulse" />
      <span className="ai-shimmer-text font-medium">{steps[index]}</span>
    </p>
  );
}
