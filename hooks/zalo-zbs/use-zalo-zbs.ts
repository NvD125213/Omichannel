import { tr } from "@/lib/i18n/translate";
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { toast } from "sonner";
import {
  type ZbsSendPayload,
  zbsPlatformService,
  zbsService,
} from "@/services/zalo-zbs/service";

export const ZBS_KEY = ["zalo-zbs"] as const;

export function zbsErrorText(error: unknown, fallback: string) {
  return error instanceof Error &&
    error.message &&
    !error.message.startsWith("Request failed")
    ? error.message
    : fallback;
}

function useInvalidate() {
  const queryClient = useQueryClient();
  return () => void queryClient.invalidateQueries({ queryKey: ZBS_KEY });
}

export function useZbsOas(enabled = true) {
  return useQuery({
    queryKey: [...ZBS_KEY, "oas"],
    queryFn: zbsService.oas,
    enabled,
    staleTime: 60_000,
  });
}

export function useZbsTemplates(
  params: { conf_id?: string; all?: boolean } = {},
  enabled = true,
) {
  return useQuery({
    queryKey: [...ZBS_KEY, "templates", params],
    queryFn: () => zbsService.templates(params),
    enabled,
  });
}

export function useZbsCompose(
  params: {
    customer_id?: string;
    ticket_id?: string;
    conversation_id?: number;
  },
  enabled: boolean,
) {
  return useQuery({
    queryKey: [...ZBS_KEY, "compose", params],
    queryFn: () => zbsService.compose(params),
    enabled,
    retry: false,
  });
}

export function useZbsSend() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (payload: ZbsSendPayload) => zbsService.send(payload),
    onSuccess: () => {
      toast.success(tr("Đã xếp tin Zalo vào hàng gửi"));
      invalidate();
    },
    onError: (error) =>
      toast.error(
        zbsErrorText(error, "Chưa gửi được tin Zalo. Bạn thử lại nhé."),
      ),
  });
}

export function useZbsMessages(
  params: {
    customer_id?: string;
    ticket_id?: string;
    conversation_id?: number;
    page?: number;
  },
  enabled = true,
) {
  return useQuery({
    queryKey: [...ZBS_KEY, "messages", params],
    queryFn: () => zbsService.messages({ page_size: 10, ...params }),
    enabled,
    // Trạng thái tin đổi ở nền (tới máy, lỗi)
    refetchInterval: (query) =>
      query.state.data?.items.some((item) =>
        ["queued", "sending", "sent"].includes(item.status),
      )
        ? 5000
        : false,
  });
}

export function useZbsCampaigns(params: { status?: string; page?: number }) {
  return useQuery({
    queryKey: [...ZBS_KEY, "campaigns", params],
    queryFn: () => zbsService.campaigns({ page_size: 20, ...params }),
    placeholderData: keepPreviousData,
    refetchInterval: (query) =>
      query.state.data?.items.some((item) =>
        ["validating", "running", "scheduled"].includes(item.status),
      )
        ? 5000
        : false,
  });
}

export function useZbsCampaign(id: string | null | undefined) {
  return useQuery({
    queryKey: [...ZBS_KEY, "campaign", id],
    queryFn: () => zbsService.campaign(id as string),
    enabled: Boolean(id),
    refetchInterval: (query) =>
      ["validating", "running", "scheduled"].includes(
        query.state.data?.status ?? "",
      )
        ? 4000
        : false,
  });
}

/** Mutation chung: báo lỗi nghiệp vụ, làm mới mọi dữ liệu ZBS */
export function useZbsAction<TArgs, TResult>(
  fn: (args: TArgs) => Promise<TResult>,
  done?: string,
  fallback = "Chưa làm được. Bạn thử lại nhé.",
) {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => {
      if (done) toast.success(done);
      invalidate();
    },
    onError: (error) => toast.error(zbsErrorText(error, fallback)),
  });
}

export function useZbsWallet(enabled = true) {
  return useQuery({
    queryKey: [...ZBS_KEY, "wallet"],
    queryFn: zbsService.wallet,
    enabled,
  });
}

export function useZbsWalletEntries(page: number, enabled = true) {
  return useQuery({
    queryKey: [...ZBS_KEY, "wallet-entries", page],
    queryFn: () => zbsService.walletEntries({ page, page_size: 20 }),
    placeholderData: keepPreviousData,
    enabled,
  });
}

export function useZbsPlatform() {
  return useQuery({
    queryKey: [...ZBS_KEY, "platform"],
    queryFn: zbsPlatformService.overview,
  });
}

export function useZbsComposeManual(enabled = true) {
  return useQuery({
    queryKey: [...ZBS_KEY, "compose-manual"],
    queryFn: zbsService.composeManual,
    enabled,
    staleTime: 60_000,
  });
}

export function useZbsLookup(phone: string | null, confId: string | undefined) {
  return useQuery({
    queryKey: [...ZBS_KEY, "lookup", phone, confId],
    queryFn: () => zbsService.lookup(phone as string, confId),
    enabled: Boolean(phone && confId),
    staleTime: 60_000,
    retry: false,
  });
}

export function useZbsHistory(params: {
  source?: string;
  status?: string;
  mine?: boolean;
  search?: string;
  page?: number;
  page_size?: number;
}) {
  return useQuery({
    queryKey: [...ZBS_KEY, "history", params],
    queryFn: () => zbsService.history({ page_size: 20, ...params }),
    placeholderData: keepPreviousData,
    refetchInterval: (query) =>
      query.state.data?.items.some((item) =>
        ["queued", "sending", "sent"].includes(item.status),
      )
        ? 4000
        : false,
  });
}

export function useZccConfigs(enabled = true) {
  return useQuery({
    queryKey: [...ZBS_KEY, "zcc-config"],
    queryFn: zbsService.zccConfigs,
    enabled,
  });
}

export function useZccConsents(
  params: {
    status?: string;
    search?: string;
    customer_id?: string;
    mine?: boolean;
    page?: number;
  },
  enabled = true,
) {
  return useQuery({
    queryKey: [...ZBS_KEY, "zcc-consents", params],
    queryFn: () => zbsService.consents({ page_size: 20, ...params }),
    placeholderData: keepPreviousData,
    enabled,
    // Khách phản hồi yêu cầu gọi ở nền
    refetchInterval: 15_000,
  });
}

export function useZccCallInfo(
  phone: string | null | undefined,
  enabled = true,
) {
  return useQuery({
    queryKey: [...ZBS_KEY, "zcc-call", phone],
    queryFn: () => zbsService.callInfo(phone as string),
    enabled: Boolean(phone) && enabled,
    retry: false,
  });
}
