"use client";

import { Download, Upload } from "lucide-react";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  useDownloadCustomerTemplate,
  useImportCustomers,
} from "@/hooks/customer/use-customer-crm";
import type { CustomerImportResult } from "@/services/customer/crm-service";

const MAX_FILE_BYTES = 5 * 1024 * 1024;

function ImportResult({ result }: { result: CustomerImportResult }) {
  return (
    <div className="space-y-2 text-sm">
      <p>
        Đã nhập <span className="font-medium">{result.created}</span>/
        {result.total_rows} dòng, lỗi{" "}
        <span className="font-medium">{result.failed}</span> dòng.
      </p>
      {result.ignored_columns.length > 0 && (
        <p className="text-muted-foreground">
          Bỏ qua cột: {result.ignored_columns.join(", ")}
        </p>
      )}
      {result.errors.length > 0 && (
        <ul className="max-h-60 space-y-1 overflow-auto rounded-md border p-2">
          {result.errors.map((error) => (
            <li key={error.row}>
              <span className="font-medium">Dòng {error.row}:</span>{" "}
              {error.messages.join("; ")}
            </li>
          ))}
        </ul>
      )}
      {result.errors_truncated && (
        <p className="text-muted-foreground">
          Chỉ hiển thị {result.errors.length} lỗi đầu tiên.
        </p>
      )}
    </div>
  );
}

export function CustomerImportDialog() {
  const [open, setOpen] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [result, setResult] = useState<CustomerImportResult | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const importCustomers = useImportCustomers();
  const downloadTemplate = useDownloadCustomerTemplate();
  const isTooLarge = !!file && file.size > MAX_FILE_BYTES;

  const reset = () => {
    setFile(null);
    setResult(null);
    if (inputRef.current) inputRef.current.value = "";
  };

  const submit = () => {
    if (!file) return;
    importCustomers.mutate(file, {
      onSuccess: (res) => {
        if (res.status_code < 400) setResult(res.data);
      },
    });
  };

  return (
    <>
      <Button variant="outline" onClick={() => setOpen(true)}>
        <Upload className="size-4" />
        Nhập Excel
      </Button>
      <Dialog
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (!next) reset();
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Nhập khách hàng từ Excel</DialogTitle>
            <DialogDescription>
              Tối đa 5 MB và 5.000 dòng. Dòng lỗi được bỏ qua và báo lại, các
              dòng hợp lệ vẫn được nhập.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <Button
              type="button"
              variant="link"
              className="h-auto p-0"
              disabled={downloadTemplate.isPending}
              onClick={() => downloadTemplate.mutate()}
            >
              <Download className="size-4" />
              Tải file mẫu
            </Button>
            <Input
              ref={inputRef}
              type="file"
              accept=".xlsx"
              onChange={(event) => {
                setFile(event.target.files?.[0] ?? null);
                setResult(null);
              }}
            />
            {isTooLarge && (
              <p className="text-destructive text-sm">File vượt quá 5 MB.</p>
            )}
            {result && <ImportResult result={result} />}
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
            >
              Đóng
            </Button>
            <Button
              type="button"
              disabled={!file || isTooLarge || importCustomers.isPending}
              onClick={submit}
            >
              {importCustomers.isPending ? "Đang nhập..." : "Nhập"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
