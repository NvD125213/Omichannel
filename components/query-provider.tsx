"use client";


import { useLocale } from "@/contexts/locale-context";
import {
  QueryCache,
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { toast } from "sonner";
import { QueryParamProvider } from "use-query-params";
import { WindowHistoryAdapter } from "use-query-params/adapters/window";
import { useState } from "react";

export function QueryProvider({ children }: { children: React.ReactNode }) {
  const { tx: i18n } = useLocale();
  const [queryClient] = useState(
    () =>
      new QueryClient({
        queryCache: new QueryCache({
          onError: (error, query) => {
            // 401, 403 đã có màn đăng nhập và màn không có quyền xử lý
            const status = isAxiosError(error) ? error.response?.status : 0;
            if (status === 401 || status === 403) return;
            // Truy vấn tự hiển thị lỗi và nút thử lại ngay trên trang (meta.silent)
            if (query.meta?.silent) return;
            toast.error(i18n("Không tải được dữ liệu"), {
              id: "query-load-error",
              description: i18n("Kiểm tra kết nối mạng rồi thử lại."),
              action: {
                label: i18n("Thử lại"),
                onClick: () => void query.fetch(),
              },
            });
          },
        }),
        defaultOptions: {
          queries: {
            staleTime: 60 * 1000, // 1 minute
            retry: 1,
            refetchOnWindowFocus: false,
          },
        },
      }),
  );

  return (
    <QueryClientProvider client={queryClient}>
      <QueryParamProvider adapter={WindowHistoryAdapter}>
        {children}
      </QueryParamProvider>
    </QueryClientProvider>
  );
}
