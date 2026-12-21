"use client";


import { useLocale } from "@/contexts/locale-context";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  MessageCircleMore,
  ShieldCheck,
  UserRound,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { CopyField } from "@/components/copy-field";
import { SettingsGuide } from "@/components/settings-guide";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useAuthorizeZaloOa,
  useCreateZaloOa,
  useZaloOaSetup,
} from "@/hooks/chatwoot/use-zalo-oa";
import { useMe } from "@/hooks/user/use-me";
import { cn } from "@/lib/utils";
import type { ZaloOaConnection } from "@/services/chatwoot/zalo-oa";

function FlowDiagram() {
  const { tx: i18n } = useLocale();
  const nodes = [
    { icon: UserRound, label: "Khách nhắn Zalo" },
    { icon: MessageCircleMore, label: "Zalo OA của bạn" },
    { icon: ShieldCheck, label: "OmniHub" },
    { icon: Users, label: "Nhân viên trả lời" },
  ];
  return (
    <div className="flex flex-wrap items-center justify-center gap-2 rounded-xl border bg-muted/20 p-4">
      {nodes.map((node, index) => (
        <div key={node.label} className="flex items-center gap-2">
          <div className="flex w-28 flex-col items-center gap-1.5 text-center">
            <span className="flex size-10 items-center justify-center rounded-full bg-blue-500/15 text-blue-600 dark:text-blue-400">
              <node.icon className="size-5" />
            </span>
            <span className="text-xs font-medium">{i18n(node.label)}</span>
          </div>
          {index < nodes.length - 1 && (
            <ArrowRight className="text-muted-foreground size-4 shrink-0" />
          )}
        </div>
      ))}
    </div>
  );
}

function StepCard({
  number,
  title,
  done,
  children,
}: {
  number: number;
  title: string;
  done?: boolean;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-xl border p-4">
      <div className="mb-3 flex items-center gap-2.5">
        <span
          className={cn(
            "flex size-6 items-center justify-center rounded-full text-xs font-semibold",
            done ? "bg-emerald-500 text-white" : "bg-primary text-primary-foreground",
          )}
        >
          {done ? <CheckCircle2 className="size-4" /> : number}
        </span>
        <h3 className="text-sm font-semibold">{title}</h3>
      </div>
      <div className="space-y-3 text-sm">{children}</div>
    </section>
  );
}

const ext = (href: string, text: string) => (
  <a
    href={href}
    target="_blank"
    rel="noopener noreferrer"
    className="text-primary inline-flex items-center gap-0.5 font-medium underline-offset-2 hover:underline"
  >
    {text}
    <ExternalLink className="size-3" />
  </a>
);

export function ZaloOaSetup() {
  const { tx: i18n } = useLocale();
  const router = useRouter();
  const { data: currentUser } = useMe();
  const tenantId = currentUser?.tenant_id ?? "";
  const { data: setup, isLoading } = useZaloOaSetup(tenantId);
  const create = useCreateZaloOa(tenantId);
  const authorize = useAuthorizeZaloOa(tenantId);

  const [name, setName] = useState("Zalo OA");
  const [appId, setAppId] = useState("");
  const [secret, setSecret] = useState("");
  const [created, setCreated] = useState<ZaloOaConnection | null>(null);

  const appIdValid = /^\d{5,30}$/.test(appId.trim());
  const canCreate = name.trim().length > 0 && appIdValid && secret.trim().length >= 8;

  const submit = async () => {
    const res = await create.mutateAsync({
      name: name.trim(),
      app_id: appId.trim(),
      secret_key: secret.trim(),
    });
    if (res.status_code < 400) {
      setCreated((res as any).data as ZaloOaConnection);
      setSecret("");
      toast.success(i18n("Đã tạo kênh. Bước cuối: cấp quyền cho Zalo OA."));
    }
  };

  const goAuthorize = async () => {
    if (!created) return;
    const direct = created.authorization_url;
    const url =
      direct ?? (await authorize.mutateAsync(created.id).then((r: any) => r.data?.authorization_url));
    if (url) window.location.href = url;
    else toast.success(i18n("Kết nối đã sẵn sàng"));
  };

  return (
    <div className="mx-auto w-full max-w-3xl space-y-5">
      <div className="flex items-start gap-3">
        <Button asChild variant="ghost" size="icon" className="mt-0.5 shrink-0">
          <Link href="/settings/channel" aria-label={i18n("Quay lại")}>
            <ArrowLeft className="size-4" />
          </Link>
        </Button>
        <div className="space-y-1">
          <h2 className="text-xl font-semibold tracking-tight">{i18n("Kết nối Zalo OA")}</h2>
          <p className="text-muted-foreground text-sm">
            {i18n("Nhận và trả lời tin nhắn khách gửi tới Official Account ngay trong OmniHub.")}
          </p>
        </div>
      </div>

      <FlowDiagram />

      <SettingsGuide
        id="zalo-oa-setup"
        title={i18n("Cần chuẩn bị gì trước khi bắt đầu")}
        steps={[
          {
            title: "Tài khoản quản trị của Official Account",
            body: "Người thực hiện phải là quản trị viên của OA trên oa.zalo.me, vì Zalo sẽ hỏi quyền ở bước cuối.",
          },
          {
            title: "Một Zalo App đã liên kết với OA",
            body: <>{i18n("Tạo ở")} {ext("https://developers.zalo.me", "developers.zalo.me")}{i18n(", mục Official Account → Liên kết OA.")}</>,
          },
          {
            title: "App ID và Secret Key",
            body: "Lấy trong trang ứng dụng; Secret Key bấm Hiển thị để xem. Thông tin này chỉ dùng để nhận tin, không chia sẻ cho ai.",
          },
        ]}
      />

      {isLoading ? (
        <Skeleton className="h-40 w-full" />
      ) : (
        <StepCard number={1} title={i18n("Khai báo hai địa chỉ trên Zalo")}>
          <p className="text-muted-foreground">
            {i18n("Dán đúng từng ký tự, không thêm dấu")} <code>/</code> {i18n("ở cuối. Chờ 1 đến 2 phút để Zalo cập nhật.")}
          </p>
          {setup && (
            <>
              <div className="space-y-1">
                <CopyField label="Official Account Callback URL" value={setup.oauth_callback_url} />
                <p className="text-muted-foreground text-xs">
                  {i18n("Dán ở")} {ext("https://oa.zalo.me", "oa.zalo.me")} {i18n("→ Quản lý → Thiết lập chung. Sai chỗ này sẽ báo lỗi “Invalid redirect uri”.")}
                </p>
              </div>
              <div className="space-y-1">
                <CopyField label="Webhook URL" value={setup.zalo_webhook_url} />
                <p className="text-muted-foreground text-xs">
                  {i18n("Dán ở developers.zalo.me → ứng dụng → Official Account → Webhook, và tích quyền nhận tin nhắn từ người dùng.")}
                </p>
              </div>
            </>
          )}
        </StepCard>
      )}

      <StepCard number={2} title={i18n("Nhập thông tin Zalo App")} done={!!created}>
        {created ? (
          <p className="text-muted-foreground">
            {i18n("Đã tạo kênh")} <span className="text-foreground font-medium">{created.name}</span>.
          </p>
        ) : (
          <>
            <div className="space-y-1.5">
              <Label htmlFor="zalo-name">{i18n("Tên kênh")}</Label>
              <Input id="zalo-name" value={name} onChange={(e) => setName(e.target.value)} />
              <p className="text-muted-foreground text-xs">{i18n("Nhân viên sẽ thấy tên này trong danh sách hội thoại.")}</p>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="zalo-app">App ID</Label>
                <Input
                  id="zalo-app"
                  inputMode="numeric"
                  autoComplete="off"
                  placeholder="vd: 1234567890123456789"
                  value={appId}
                  onChange={(e) => setAppId(e.target.value.replace(/\s/g, ""))}
                />
                {appId && !appIdValid && (
                  <p className="text-destructive text-xs">{i18n("App ID chỉ gồm chữ số.")}</p>
                )}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="zalo-secret">Secret Key</Label>
                <Input
                  id="zalo-secret"
                  type="password"
                  autoComplete="new-password"
                  value={secret}
                  onChange={(e) => setSecret(e.target.value)}
                />
              </div>
            </div>
            <Button type="button" disabled={!canCreate || create.isPending} onClick={() => void submit()}>
              {create.isPending ? i18n("Đang tạo...") : i18n("Tạo kênh Zalo OA")}
            </Button>
          </>
        )}
      </StepCard>

      <StepCard number={3} title={i18n("Cấp quyền cho Official Account")}>
        <p className="text-muted-foreground">
          {i18n("OmniHub sẽ chuyển bạn sang Zalo để đồng ý cấp quyền. Xong Zalo đưa bạn quay lại màn hình kênh và trạng thái chuyển sang “Đã kết nối”.")}
        </p>
        <Button type="button" disabled={!created || authorize.isPending} onClick={() => void goAuthorize()}>
          {i18n("Mở Zalo để cấp quyền")}
        </Button>
        {!created && (
          <p className="text-muted-foreground text-xs">{i18n("Hoàn thành bước 2 trước.")}</p>
        )}
      </StepCard>

      <div className="text-muted-foreground flex items-center justify-between text-xs">
        <span>{i18n("Sau khi kết nối, thêm nhân viên vào kênh ở Cài đặt kênh để họ nhận được hội thoại.")}</span>
        <Button type="button" variant="ghost" size="sm" onClick={() => router.push("/settings/channel")}>
          {i18n("Về danh sách kênh")}
        </Button>
      </div>
    </div>
  );
}
