"use client";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { useLocale } from "@/contexts/locale-context";
import { sanitizeImportedTheme } from "@/lib/appearance/theme-engine";
import type { ImportedTheme } from "@/lib/types";
import React from "react";

interface ImportThemeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onImport: (theme: ImportedTheme) => void;
}

/** Kiểu shadcn cũ ghi màu dạng "0 0% 100%" (chỉ ba số HSL); bọc lại thành hsl() để dùng được. */
function normalizeValue(value: string): string {
  return /^\d+(\.\d+)?\s+\d+(\.\d+)?%\s+\d+(\.\d+)?%$/.test(value)
    ? `hsl(${value})`
    : value;
}

export function ImportThemeDialog({
  open,
  onOpenChange,
  onImport,
}: ImportThemeDialogProps) {
  const { t } = useLocale();
  const [importText, setImportText] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);

  const processImport = () => {
    try {
      if (!importText.trim()) return;

      // Parse CSS content into light and dark theme variables
      const lightTheme: Record<string, string> = {};
      const darkTheme: Record<string, string> = {};

      // Split CSS into sections
      const cssText = importText.replace(/\/\*[\s\S]*?\*\//g, ""); // Remove comments

      const readBlock = (selector: RegExp, target: Record<string, string>) => {
        const match = cssText.match(selector);
        if (!match) return;
        for (const variable of match[1].matchAll(/--([^:;]+):\s*([^;]+);/g)) {
          target[variable[1].trim()] = normalizeValue(variable[2].trim());
        }
      };
      readBlock(/:root\s*\{([^}]+)\}/, lightTheme);
      readBlock(/\.dark\s*\{([^}]+)\}/, darkTheme);

      if (
        Object.keys(lightTheme).length === 0 &&
        Object.keys(darkTheme).length === 0
      ) {
        setError("Không tìm thấy biến màu nào trong khối :root hoặc .dark.");
        return;
      }

      // Chỉ giữ biến hợp lệ (tên và giá trị an toàn); phần còn lại bị bỏ
      const importedThemeData = sanitizeImportedTheme({
        light: lightTheme,
        dark: darkTheme,
      });
      if (!importedThemeData) {
        setError("Không có biến màu hợp lệ nào để áp dụng.");
        return;
      }
      onImport(importedThemeData);

      setError(null);
      onOpenChange(false);
      setImportText("");
    } catch {
      setError("Không đọc được CSS này. Kiểm tra lại nội dung đã dán.");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange} modal={true}>
      <DialogContent className="max-w-4xl w-[90vw]">
        <DialogHeader>
          <DialogTitle>{t("Nhập màu tùy chỉnh")}</DialogTitle>
          <DialogDescription className="text-pretty">
            {t("Dán CSS bảng màu vào đây, gồm khối")} <code>:root</code>{" "}
            {t("(chế độ sáng) và")} <code>.dark</code>{" "}
            {t("(chế độ tối), với các biến như")}{" "}
            <code>--primary</code>, <code>--background</code>.{" "}
            {t("Bảng màu sẽ tự đổi theo chế độ sáng hoặc tối.")}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Textarea
              id="theme-css"
              className="flex w-full rounded-md border border-input bg-transparent px-3 py-2 shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 md:text-sm max-h-[400px] min-h-[300px] font-mono text-sm text-foreground overflow-y-auto resize-none"
              placeholder={`:root {
  --background: 0 0% 100%;
  --foreground: oklch(0.52 0.13 144.17);
  --primary: #3e2723;
  /* And more */
}
.dark {
  --background: 222.2 84% 4.9%;
  --foreground: hsl(37.50 36.36% 95.69%);
  --primary: rgb(46, 125, 50);
  /* And more */
}`}
              value={importText}
              onChange={(e) => {
                setImportText(e.target.value);
                setError(null);
              }}
            />
            {error ? (
              <p className="text-destructive text-sm text-pretty">{t(error)}</p>
            ) : null}
          </div>
          <div className="flex gap-2 justify-end">
            <Button
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="cursor-pointer"
            >
              {t("Hủy")}
            </Button>
            <Button
              onClick={processImport}
              disabled={!importText.trim()}
              className="cursor-pointer"
            >
              {t("Áp dụng màu")}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
