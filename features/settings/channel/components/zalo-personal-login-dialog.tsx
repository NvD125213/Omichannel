"use client";

import { useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Loader2, RefreshCw, Smartphone, TriangleAlert } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useLocale } from "@/contexts/locale-context";
import { zaloPersonalListKey } from "@/hooks/chatwoot/use-zalo-personal";
import {
  cancelZaloPersonalLogin,
  getZaloPersonalLogin,
  startZaloPersonalLogin,
  type ZaloPersonalLogin,
} from "@/services/chatwoot/zalo-personal";

const ACTIVE = new Set(["starting", "waiting_scan", "scanned"]);
const POLL_MS = 2000;

export interface ZaloLoginApi {
  start: (id: string) => Promise<{ status_code: number; message: string; data: ZaloPersonalLogin }>;
  status: (id: string) => Promise<{ status_code: number; message: string; data: ZaloPersonalLogin }>;
  cancel: (id: string) => Promise<unknown>;
}

interface Props {
  tenantId: string;
  /** Mặc định: kênh dùng chung của doanh nghiệp. Zalo riêng truyền API của mình. */
  loginApi?: ZaloLoginApi;
  /** Khóa cache danh sách kênh cần làm mới khi xong */
  listKey?: readonly unknown[];
  channelId: string | null;
  channelName?: string | null;
  /** Trạng thái trả về ngay khi tạo kênh, để không gọi tạo mã lần hai */
  initial?: ZaloPersonalLogin | null;
  onClose: () => void;
}

/** Hộp thoại quét mã QR để đăng nhập một tài khoản Zalo cá nhân vào kênh. */
export function ZaloPersonalLoginDialog({ tenantId, loginApi, listKey, channelId, channelName, initial, onClose }: Props) {
  const { tx: i18n } = useLocale();
  const queryClient = useQueryClient();
  const [login, setLogin] = useState<ZaloPersonalLogin | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const api: ZaloLoginApi = loginApi ?? {
    start: (id) => startZaloPersonalLogin(tenantId, id),
    status: (id) => getZaloPersonalLogin(tenantId, id),
    cancel: (id) => cancelZaloPersonalLogin(tenantId, id),
  };
  const apiRef = useRef(api);
  apiRef.current = api;
  const refreshRef = useRef<readonly unknown[]>([]);
  refreshRef.current = listKey ?? zaloPersonalListKey(tenantId);
  const statusRef = useRef<string>("idle");
  statusRef.current = login?.status ?? "idle";

  const start = useCallback(async () => {
    if (!channelId) return;
    setFailed(null);
    setLogin({ status: "starting", qr_image: null, scanned: null, message: null });
    try {
      const res = await apiRef.current.start(channelId);
      if (res.status_code >= 400) setFailed(res.message);
      else setLogin(res.data);
    } catch (error: any) {
      setFailed(error?.response?.data?.message ?? i18n("Không tạo được mã QR"));
    }
  }, [tenantId, channelId, i18n]);

  useEffect(() => {
    if (!channelId) {
      setLogin(null);
      setFailed(null);
      return;
    }
    if (initial && ACTIVE.has(initial.status)) setLogin(initial);
    else void start();
    // Chỉ chạy khi mở hộp thoại cho một kênh
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [channelId]);

  const active = !!login && ACTIVE.has(login.status);

  useEffect(() => {
    if (!channelId || !active) return;
    let stopped = false;
    const timer = setInterval(async () => {
      try {
        const res = await apiRef.current.status(channelId);
        if (stopped || res.status_code >= 400) return;
        setLogin(res.data);
        if (res.data.status === "done") {
          queryClient.invalidateQueries({ queryKey: [...refreshRef.current] });
        }
      } catch {
        // Mất mạng thoáng qua: lần hỏi sau thử lại
      }
    }, POLL_MS);
    return () => {
      stopped = true;
      clearInterval(timer);
    };
  }, [tenantId, channelId, active, queryClient]);

  const close = () => {
    if (channelId && ACTIVE.has(statusRef.current)) {
      void Promise.resolve(apiRef.current.cancel(channelId)).catch(() => undefined);
    }
    queryClient.invalidateQueries({ queryKey: [...refreshRef.current] });
    onClose();
  };

  const status = login?.status ?? "idle";

  return (
    <Dialog open={channelId !== null} onOpenChange={(open) => !open && close()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{i18n("Đăng nhập Zalo")}</DialogTitle>
          <DialogDescription>
            {channelName ? `${channelName} · ` : ""}
            {i18n("Mở Zalo trên điện thoại, chọn biểu tượng quét mã QR rồi quét mã bên dưới.")}
          </DialogDescription>
        </DialogHeader>

        <div className="flex min-h-64 flex-col items-center justify-center gap-3 py-2 text-center">
          {failed ? (
            <>
              <TriangleAlert className="size-10 text-amber-500" />
              <p className="text-sm">{failed}</p>
            </>
          ) : status === "starting" || status === "idle" ? (
            <>
              <Loader2 className="text-muted-foreground size-8 animate-spin" />
              <p className="text-muted-foreground text-sm">{i18n("Đang tạo mã QR...")}</p>
            </>
          ) : status === "waiting_scan" && login?.qr_image ? (
            <>
              {/* Ảnh QR là dữ liệu base64 từ máy chủ, không tối ưu qua next/image */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={`data:image/png;base64,${login.qr_image}`}
                alt={i18n("Mã QR đăng nhập Zalo")}
                className="size-56 rounded-lg border bg-white p-2"
              />
              <p className="text-muted-foreground text-xs">{i18n("Mã có hiệu lực khoảng 100 giây.")}</p>
            </>
          ) : status === "scanned" ? (
            <>
              {login?.scanned?.avatar ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={login.scanned.avatar} alt="" className="size-16 rounded-full border" />
              ) : (
                <Smartphone className="size-10 text-blue-500" />
              )}
              <p className="text-sm font-medium">{login?.scanned?.name ?? i18n("Đã quét mã")}</p>
              <p className="text-muted-foreground text-sm">{i18n("Bấm Đăng nhập trên điện thoại để xác nhận.")}</p>
            </>
          ) : status === "done" ? (
            <>
              <CheckCircle2 className="size-10 text-emerald-500" />
              <p className="text-sm font-medium">{i18n("Đã kết nối Zalo")}</p>
              <p className="text-muted-foreground text-sm">
                {i18n("Đừng mở Zalo Web ở trình duyệt khác bằng tài khoản này, kênh sẽ bị ngắt.")}
              </p>
            </>
          ) : (
            <>
              <TriangleAlert className="size-10 text-amber-500" />
              <p className="text-sm">{login?.message ?? i18n("Đã hủy đăng nhập")}</p>
            </>
          )}
        </div>

        <DialogFooter>
          {(failed || (!active && status !== "done")) && (
            <Button variant="outline" onClick={() => void start()}>
              <RefreshCw className="size-4" />
              {i18n("Tạo mã mới")}
            </Button>
          )}
          <Button variant={status === "done" ? "default" : "ghost"} onClick={close}>
            {status === "done" ? i18n("Xong") : i18n("Đóng")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
