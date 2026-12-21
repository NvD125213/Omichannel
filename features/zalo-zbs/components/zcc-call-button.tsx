"use client";


import { useLocale } from "@/contexts/locale-context";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronDown, PhoneOutgoing } from "lucide-react";
import { createContext, useContext, useMemo, type ReactNode } from "react";
import { toast } from "sonner";
import { useCGVCallSDK } from "@/components/cgv-call-sdk-provider";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { PERMISSIONS } from "@/constants/permission";
import { useAuth } from "@/contexts/auth-context";
import { ZBS_KEY } from "@/hooks/zalo-zbs/use-zalo-zbs";
import { cn } from "@/lib/utils";
import {
  type ZccCallOption,
  normalizeVnPhone,
  zbsService,
} from "@/services/zalo-zbs/service";

/** Người dùng gọi qua Zalo được: doanh nghiệp bật dịch vụ và có quyền gửi yêu cầu gọi */
export function useCanZcc() {
  const { hasPermission, modules } = useAuth();
  return (
    modules?.zalo_zbs === true &&
    hasPermission(PERMISSIONS.SEND_ZALO_CALL_REQUEST)
  );
}

/**
 * Tra một lần các số gọi qua Zalo được (khách đã đồng ý, còn hạn). Danh sách nên gọi một lần cho cả trang rồi
 * truyền qua `ZccScope`, để mỗi dòng không gọi API riêng.
 */
export function useZccCallable(phones: (string | null | undefined)[]) {
  const enabled = useCanZcc();
  const keys = useMemo(
    () =>
      Array.from(
        new Set(
          phones.map(normalizeVnPhone).filter((p): p is string => Boolean(p)),
        ),
      )
        .sort()
        .slice(0, 200),
    [phones],
  );
  const query = useQuery({
    queryKey: [...ZBS_KEY, "zcc-callable", keys],
    queryFn: () => zbsService.callable(keys),
    enabled: enabled && keys.length > 0,
    staleTime: 60_000,
  });
  return useMemo(() => {
    const items = query.data?.items ?? {};
    return (phone: string | null | undefined): ZccCallOption[] => {
      const key = normalizeVnPhone(phone);
      return key ? (items[key] ?? []) : [];
    };
  }, [query.data]);
}

type Lookup = (phone: string | null | undefined) => ZccCallOption[];
const ZccScopeContext = createContext<Lookup | null>(null);

/** Bọc một danh sách: tra số gọi qua Zalo được cho mọi dòng bằng một lần gọi */
export function ZccScope({
  phones,
  children,
}: {
  phones: (string | null | undefined)[];
  children: ReactNode;
}) {
  const lookup = useZccCallable(phones);
  return (
    <ZccScopeContext.Provider value={lookup}>
      {children}
    </ZccScopeContext.Provider>
  );
}

function useOptions(phone: string | null | undefined): ZccCallOption[] {
  const scoped = useContext(ZccScopeContext);
  // Ngoài danh sách thì tự tra số này (hồ sơ khách, ticket, chat)
  const own = useZccCallable(scoped ? [] : [phone]);
  return (scoped ?? own)(phone);
}

function until(iso: string) {
  const d = new Date(iso);
  return `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}`;
}

/**
 * Nút "Gọi qua Zalo" đặt cạnh nút gọi thường. Chỉ hiện khi khách đã đồng ý nhận cuộc gọi từ OA và quyền gọi còn hạn;
 * softphone quay prefix của OA + số để tổng đài chuyển sang kênh Zalo. Nhiều OA gọi được thì bấm ra menu chọn OA.
 */
export function ZccCallButton({
  phone,
  customerId,
  ticketId,
  displayName,
  size = "sm",
  className,
}: {
  phone: string | null | undefined;
  customerId?: string | null;
  ticketId?: string | null;
  displayName?: string | null;
  /** icon: chỉ biểu tượng (bảng, hàng thao tác hẹp); sm, default: có chữ */
  size?: "icon" | "sm" | "default";
  className?: string;
}) {
  const { tx: i18n } = useLocale();
  const options = useOptions(phone);
  const { makeCall, ready } = useCGVCallSDK();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  if (options.length === 0) return null;

  const dial = (option: ZccCallOption) => {
    if (!ready) {
      toast.error(
        i18n("Softphone chưa sẵn sàng. Kiểm tra máy lẻ ở Thiết lập, mục Tổng đài."),
      );
      return;
    }
    makeCall(option.dial, {
      customer_id: customerId ?? null,
      ticket_id: ticketId ?? null,
      tenant_id: user?.tenant_id ?? null,
      user_id: user?.id ?? null,
      display_name: displayName ?? phone ?? null,
    });
    void zbsService
      .markCalled(option.consent_id)
      .then(() => queryClient.invalidateQueries({ queryKey: ZBS_KEY }));
  };

  const label =
    size === "icon" ? null : options.length > 1 ? "Gọi Zalo" : "Gọi qua Zalo";
  const tip =
    options.length === 1
      ? `Gọi qua Zalo (${options[0].name}). Khách đã đồng ý, gọi được đến ${until(options[0].call_expires_at)} (còn ${options[0].days_left} ngày). Quay ${options[0].dial}.`
      : `Gọi qua Zalo: ${options.length} OA gọi được`;
  const look = cn(
    "border-sky-500/40 bg-sky-500/10 text-sky-700 hover:bg-sky-500/20 hover:text-sky-800 dark:text-sky-300 dark:hover:text-sky-200",
    size === "icon" && "size-8",
    size === "sm" && "h-8 gap-1.5",
    className,
  );
  const body = (
    <>
      <PhoneOutgoing
        className={size === "icon" ? "size-4" : "size-3.5"}
        aria-hidden
      />
      {i18n(label)}
      {size === "icon" && <span className="sr-only">{i18n("Gọi qua Zalo")}</span>}
    </>
  );

  if (options.length === 1)
    return (
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            type="button"
            variant="outline"
            size={size === "icon" ? "icon" : size === "sm" ? "sm" : "default"}
            className={look}
            disabled={!ready}
            aria-label={tip}
            onClick={(event) => {
              event.stopPropagation();
              dial(options[0]);
            }}
          >
            {body}
          </Button>
        </TooltipTrigger>
        <TooltipContent className="max-w-72">
          {ready ? tip : i18n("Softphone chưa sẵn sàng")}
        </TooltipContent>
      </Tooltip>
    );

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size={size === "icon" ? "icon" : size === "sm" ? "sm" : "default"}
          className={look}
          disabled={!ready}
          aria-label={tip}
          title={tip}
          onClick={(event) => event.stopPropagation()}
        >
          {body}
          {size !== "icon" && (
            <ChevronDown className="size-3.5 opacity-70" aria-hidden />
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuLabel className="text-xs">
          {i18n("Gọi qua Zalo từ OA")}
        </DropdownMenuLabel>
        {options.map((option) => (
          <DropdownMenuItem
            key={option.conf_id}
            onSelect={() => dial(option)}
            className="flex flex-col items-start gap-0"
          >
            <span className="text-sm">{option.name}</span>
            <span className="text-muted-foreground text-xs">
              {i18n("Còn")} {option.days_left} {i18n("ngày · quay")} {option.dial}
            </span>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
