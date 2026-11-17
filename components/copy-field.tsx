"use client";


import { useLocale } from "@/contexts/locale-context";
import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";

/** Ô chỉ đọc kèm nút sao chép, dùng cho địa chỉ phải dán sang hệ thống khác. */
export function CopyField({ label, value }: { label: string; value: string }) {
  const { tx: i18n } = useLocale();
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error(i18n("Không sao chép được, hãy chọn và sao chép thủ công"));
    }
  };

  return (
    <div className="space-y-1">
      <Label className="text-xs">{i18n(label)}</Label>
      <div className="flex items-center gap-2">
        <code className="bg-muted min-w-0 flex-1 truncate rounded-md border px-2.5 py-1.5 text-xs">
          {value}
        </code>
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="h-8 shrink-0"
          onClick={() => void copy()}
        >
          {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
          {copied ? i18n("Đã chép") : i18n("Sao chép")}
        </Button>
      </div>
    </div>
  );
}
