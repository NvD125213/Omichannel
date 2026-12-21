"use client";


import { useLocale } from "@/contexts/locale-context";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowRight,
  Bot,
  Info,
  Loader2,
  Mail,
  IdCard,
  Landmark,
  MapPin,
  MessageSquareText,
  Phone,
  ShieldCheck,
  TriangleAlert,
  UserRound,
} from "lucide-react";
import { Fragment, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { PERMISSIONS } from "@/constants/permission";
import { useAuth } from "@/contexts/auth-context";
import { SettingGroup } from "@/features/settings/appearance/setting-primitives";
import { cn } from "@/lib/utils";
import {
  type AiPrivacyPreview,
  type AiPrivacySettings,
  getAiPrivacySettings,
  type PiiKind,
  previewAiPrivacy,
  updateAiPrivacySettings,
} from "@/services/ai-privacy/service";

const KEY = ["ai-privacy-settings"];

const KINDS: {
  kind: PiiKind;
  label: string;
  icon: typeof Phone;
  examples: string;
}[] = [
  {
    kind: "phone",
    label: "Số điện thoại",
    icon: Phone,
    examples: "0912 345 678, +84 912 345 678, (024) 3456 7890, +65 6123 4567",
  },
  { kind: "email", label: "Email", icon: Mail, examples: "lan.tran@gmail.com, ten+shop@congty.com.vn" },
  {
    kind: "address",
    label: "Địa chỉ",
    icon: MapPin,
    examples: "số 12 ngõ 34 Láng Hạ, Đống Đa; 25B/3 hẻm 12 Nguyễn Văn Cừ, quận 5; thôn, xóm, ấp, căn hộ",
  },
  {
    kind: "bank",
    label: "Số tài khoản ngân hàng",
    icon: Landmark,
    examples: "stk 19034567890123, số tài khoản Vietcombank 0123456789, số thẻ 9704 1234 5678 9012",
  },
  {
    kind: "id_card",
    label: "Căn cước / CMND",
    icon: IdCard,
    examples: "079203001234, căn cước công dân 079 203 001 234, cmnd 123.456.789, chứng minh thư 012345678",
  },
];

const SAMPLE =
  "Chào shop, em là Lan. Số em 0912 345 678, mail lan.tran@gmail.com. CCCD 079203001234, stk Vietcombank 19034567890123. Giao giúp em tới số 12 ngõ 34 Láng Hạ, phường Thành Công, quận Ba Đình, Hà Nội nhé. Em ở Hà Nội, bên mình có chi nhánh gần không?";

const APPLIES_TO = [
  "Bot trả lời khách trên mọi kênh chat, gồm cả lịch sử hội thoại và hồ sơ trí nhớ gửi kèm",
  "AI hỗ trợ nhân viên: gợi ý trả lời, tóm tắt, nháp ticket",
  "Gộp trí nhớ khách và tạo công việc từ nội dung chat",
  "Khung chat thử AI trong trang quản trị AI Agent",
];

const TOKEN_SPLIT = /(\{\{[A-Z_]+_\d+\}\})/g;
// Không có cờ g: .test() của regex có cờ g nhớ vị trí lần trước và trả sai xen kẽ
const IS_TOKEN = /^\{\{[A-Z_]+_\d+\}\}$/;
const TOKEN_TONE: Record<string, string> = {
  SDT: "bg-sky-500/15 text-sky-700 dark:text-sky-300 ring-sky-500/30",
  EMAIL: "bg-violet-500/15 text-violet-700 dark:text-violet-300 ring-violet-500/30",
  DIA_CHI: "bg-amber-500/15 text-amber-800 dark:text-amber-300 ring-amber-500/30",
  STK: "bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 ring-emerald-500/30",
  CCCD: "bg-rose-500/15 text-rose-800 dark:text-rose-300 ring-rose-500/30",
};

function tokenTone(token: string) {
  const name = token.replace(/[{}]/g, "").replace(/_\d+$/, "");
  return TOKEN_TONE[name] ?? "bg-muted text-foreground ring-border";
}

function TokenChip({ token }: { token: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded px-1 py-px font-mono text-[0.8em] font-semibold whitespace-nowrap ring-1 ring-inset",
        tokenTone(token),
      )}
    >
      {token}
    </span>
  );
}

function WithTokens({ text }: { text: string }) {
  return (
    <>
      {text.split(TOKEN_SPLIT).map((part, index) =>
        IS_TOKEN.test(part) ? (
          <TokenChip key={index} token={part} />
        ) : (
          <Fragment key={index}>{part}</Fragment>
        ),
      )}
    </>
  );
}

/** Ba bước: khách nhắn, AI nhận biến, khách nhận câu trả lời đã điền lại. */
function FlowExplainer({ settings }: { settings?: AiPrivacySettings }) {
  const { tx: i18n } = useLocale();
  const phone = settings?.phone !== false;
  const steps = [
    { icon: UserRound, title: "Khách nhắn", body: "Gọi em số 0912 345 678 nhé" },
    {
      icon: Bot,
      title: "AI nhận được",
      body: phone ? "Gọi em số {{SDT_1}} nhé" : "Gọi em số 0912 345 678 nhé",
      highlight: true,
    },
    { icon: MessageSquareText, title: "Khách nhận trả lời", body: "Dạ, nhân viên sẽ gọi số 0912 345 678 trong hôm nay ạ" },
  ];
  return (
    <div className="grid items-stretch gap-2 md:grid-cols-[1fr_auto_1fr_auto_1fr]">
      {steps.map((step, index) => {
        const Icon = step.icon;
        return (
          <Fragment key={step.title}>
            {index > 0 ? (
              <div className="text-muted-foreground flex items-center justify-center" aria-hidden>
                <ArrowRight className="size-4 rotate-90 md:rotate-0" />
              </div>
            ) : null}
            <div
              className={cn(
                "rounded-lg border p-3",
                step.highlight ? "border-primary/40 bg-primary/5" : "bg-muted/30",
              )}
            >
              <div className="text-muted-foreground mb-1.5 flex items-center gap-1.5 text-xs font-medium">
                <Icon className="size-3.5" aria-hidden />
                {i18n(step.title)}
              </div>
              <p className="text-sm leading-relaxed">
                <WithTokens text={step.body} />
              </p>
            </div>
          </Fragment>
        );
      })}
    </div>
  );
}

function PreviewPanel({ kinds }: { kinds: PiiKind[] }) {
  const { tx: i18n } = useLocale();
  const [text, setText] = useState(SAMPLE);
  const [debounced, setDebounced] = useState(SAMPLE);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(text), 300);
    return () => clearTimeout(timer);
  }, [text]);

  const key = useMemo(() => [...kinds].sort().join(","), [kinds]);
  const { data, isFetching, isError } = useQuery({
    queryKey: ["ai-privacy-preview", debounced, key],
    queryFn: ({ signal }) => previewAiPrivacy(debounced, kinds, signal),
    enabled: debounced.trim().length > 0,
    placeholderData: (previous) => previous,
  });
  const result: AiPrivacyPreview | undefined = data?.status_code === 200 ? data.data : undefined;

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="space-y-1.5">
        <div className="flex items-baseline justify-between">
          <label htmlFor="ai-privacy-sample" className="text-sm font-medium">
            {i18n("Tin nhắn của khách")}
          </label>
          <span className="text-muted-foreground text-xs tabular-nums">{text.length}/4000</span>
        </div>
        <Textarea
          id="ai-privacy-sample"
          value={text}
          onChange={(event) => setText(event.target.value)}
          maxLength={4000}
          rows={8}
          className="resize-y text-sm"
        />
        <p className="text-muted-foreground text-xs">{i18n("Dán thử một tin nhắn thật. Không gửi cho AI, không lưu lại.")}</p>
      </div>
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-sm font-medium">
          {i18n("AI sẽ nhận được")}
          {isFetching ? <Loader2 className="text-muted-foreground size-3.5 animate-spin" aria-label={i18n("Đang xem thử")} /> : null}
        </div>
        <div
          className="bg-muted/30 min-h-[10.5rem] rounded-md border px-3 py-2 text-sm leading-relaxed whitespace-pre-wrap"
          aria-live="polite"
        >
          {isError ? (
            <span className="text-destructive">{i18n("Chưa xem thử được. Bạn thử lại sau.")}</span>
          ) : result ? (
            <WithTokens text={result.masked} />
          ) : (
            <span className="text-muted-foreground">{i18n("Nhập nội dung để xem thử.")}</span>
          )}
        </div>
        {result && result.items.length > 0 ? (
          <ul className="divide-y rounded-md border text-sm">
            {result.items.map((item) => (
              <li key={item.token} className="flex min-w-0 items-start gap-3 px-3 py-1.5">
                <TokenChip token={item.token} />
                <span className="text-muted-foreground w-20 shrink-0 pt-0.5 text-xs">{i18n(item.label)}</span>
                <span className="min-w-0 break-words">{item.value}</span>
              </li>
            ))}
          </ul>
        ) : result ? (
          <p className="text-muted-foreground text-xs">{i18n("Không có thông tin nào cần che trong tin này.")}</p>
        ) : null}
      </div>
    </div>
  );
}

export function AiPrivacySettings() {
  const { tx: i18n } = useLocale();
  const queryClient = useQueryClient();
  const { hasPermission } = useAuth();
  const canEdit = hasPermission(PERMISSIONS.MANAGE_AI_PRIVACY);
  const { data, isLoading } = useQuery({ queryKey: KEY, queryFn: getAiPrivacySettings });
  const settings = data?.status_code === 200 ? data.data : undefined;

  const save = useMutation({
    mutationFn: (patch: Partial<Record<PiiKind, boolean>>) => updateAiPrivacySettings(patch),
    onMutate: async (patch) => {
      await queryClient.cancelQueries({ queryKey: KEY });
      const previous = queryClient.getQueryData(KEY);
      queryClient.setQueryData(KEY, (old: typeof data) =>
        old ? { ...old, data: { ...old.data, ...patch } } : old,
      );
      return { previous };
    },
    onSuccess: (result) => {
      if (result.status_code >= 400) {
        toast.error(result.message);
        return;
      }
      queryClient.setQueryData(KEY, result);
      toast.success(i18n("Đã lưu, áp dụng cho lượt gọi AI tiếp theo"));
    },
    onError: (_error, _patch, context) => {
      queryClient.setQueryData(KEY, context?.previous);
      toast.error(i18n("Chưa lưu được. Bạn thử lại nhé."));
    },
  });

  const enabled = KINDS.filter(({ kind }) => settings?.[kind] !== false).map(({ kind }) => kind);
  const allOff = !!settings && enabled.length === 0;

  return (
    <div className="space-y-4">
      <SettingGroup
        title={i18n("Cách hoạt động")}
        description={i18n("Trước khi nội dung chat đi tới AI, thông tin cá nhân của khách được thay bằng biến. AI trả lời bằng biến, hệ thống điền lại thông tin thật trước khi gửi khách hoặc hiện cho nhân viên.")}
        action={<ShieldCheck className="text-primary size-5 shrink-0" aria-hidden />}
      >
        <FlowExplainer settings={settings} />
        <p className="text-muted-foreground text-xs leading-relaxed">
          {i18n("Một giá trị luôn mang cùng một biến với cùng một khách, kể cả khi khách viết khác nhau (0912 345 678 và +84912345678 đều là")} {"{{SDT_1}}"}{i18n("). Bảng biến được lưu mã hóa, chỉ hệ thống đọc được.")}
        </p>
      </SettingGroup>

      <SettingGroup
        title={i18n("Thông tin được che")}
        description={canEdit ? i18n("Bật cho loại thông tin cần giữ kín với AI. Mặc định che tất cả.") : i18n("Chỉ người có quyền cài đặt che dữ liệu mới đổi được.")}
      >
        {isLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
          </div>
        ) : (
          <div className="divide-y rounded-lg border">
            {KINDS.map(({ kind, label, icon: Icon, examples }) => {
              const on = settings?.[kind] !== false;
              return (
                <label
                  key={kind}
                  className={cn("flex items-start gap-3 p-3", canEdit ? "cursor-pointer" : "cursor-default")}
                >
                  <span className="bg-muted mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg">
                    <Icon className="size-4" aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-2 text-sm font-medium">
                      {i18n(label)}
                      <TokenChip token={settings?.tokens?.[kind] ?? ""} />
                    </span>
                    <span className="text-muted-foreground mt-0.5 block text-xs leading-relaxed">{i18n("Ví dụ:")} {examples}</span>
                  </span>
                  <Switch
                    checked={on}
                    disabled={!canEdit || save.isPending}
                    onCheckedChange={(value) => save.mutate({ [kind]: value })}
                    aria-label={i18n("Che {label}", { label: i18n(label) })}
                  />
                </label>
              );
            })}
          </div>
        )}
        {allOff ? (
          <div className="flex items-start gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-sm text-amber-900 dark:text-amber-200">
            <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
            {i18n("Đang tắt hết: thông tin cá nhân của khách sẽ được gửi nguyên văn cho AI.")}
          </div>
        ) : null}
      </SettingGroup>

      <SettingGroup title={i18n("Xem thử")} description={i18n("Gõ hoặc dán một tin nhắn để xem AI sẽ nhận được gì với cài đặt hiện tại.")}>
        <PreviewPanel kinds={enabled} />
      </SettingGroup>

      <SettingGroup title={i18n("Áp dụng cho")} description={i18n("Mọi nơi hệ thống gửi nội dung chat cho AI.")}>
        <ul className="space-y-1.5 text-sm">
          {APPLIES_TO.map((item) => (
            <li key={item} className="flex items-start gap-2">
              <ShieldCheck className="mt-0.5 size-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden />
              {i18n(item)}
            </li>
          ))}
        </ul>
        <div className="text-muted-foreground flex items-start gap-2 rounded-lg border p-3 text-xs leading-relaxed">
          <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden />
          <span>
            {i18n("Địa chỉ được nhận diện theo cách người Việt hay viết (số nhà, ngõ, hẻm, kiệt, thôn, ấp, tòa, căn hộ, tên đường kèm phường, quận). Chỉ nêu tỉnh, thành hay quận (“em ở Cầu Giấy”) thì không che, để AI vẫn gợi ý được chi nhánh gần. Số tài khoản cần đứng cạnh chữ stk, số tài khoản, số thẻ hoặc tên ngân hàng. Căn cước 12 số đúng cấu trúc được che cả khi đứng một mình; chứng minh thư 9 số cần có chữ cmnd, cmt hoặc chứng minh thư. Tên khách, nội dung trong ảnh và tệp đính kèm không thuộc bộ lọc này.")}
          </span>
        </div>
      </SettingGroup>
    </div>
  );
}
