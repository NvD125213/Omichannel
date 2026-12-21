"use client";


import { useLocale } from "@/contexts/locale-context";
import { ArrowLeft, Monitor, RotateCcw, Smartphone } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { useGetTenantInbox } from "@/hooks/chatwoot/use-chatwoot";
import {
  useResetWidgetTheme,
  useSaveWidgetTheme,
  useWidgetTheme,
} from "@/hooks/chatwoot/use-widget-theme";
import { useMe } from "@/hooks/user/use-me";
import apiClient from "@/lib/api-client";
import { useQuery } from "@tanstack/react-query";
import {
  DEFAULT_WIDGET_THEME,
  type WidgetTheme,
} from "@/services/chatwoot/widget-theme";
import {
  buildChatEmbedScript,
  buildWidgetSandboxSrcDoc,
  CHAT_PREVIEW_TEMPLATES,
  resolveChatPreviewFromInbox,
} from "./chat-preview-config";
import { CopyField } from "@/components/copy-field";
import { SettingsGuide } from "@/components/settings-guide";
import { pickInboxString, unwrapInboxRecord } from "./channel-widget-test-utils";

type Patch<K extends keyof WidgetTheme> = Partial<Extract<WidgetTheme[K], object>>;

const PRESETS: { id: string; label: string; help: string; theme: Partial<WidgetTheme> }[] = [
  { id: "default", label: "Mặc định", help: "Nút tròn, cửa sổ sáng", theme: {} },
  {
    id: "minimal",
    label: "Tối giản",
    help: "Nút vuông bo, không viền bóng",
    theme: {
      launcher: { ...DEFAULT_WIDGET_THEME.launcher, shape: "rounded", icon: "message", shadow: false },
      window: { ...DEFAULT_WIDGET_THEME.window, radius: 10, header_style: "light" },
    },
  },
  {
    id: "bold",
    label: "Nổi bật",
    help: "Nút dài có chữ, nhịp sáng, header đậm",
    theme: {
      launcher: { ...DEFAULT_WIDGET_THEME.launcher, shape: "pill", label: "Chat với chúng tôi", icon: "message", pulse: true, size: 54 },
      window: { ...DEFAULT_WIDGET_THEME.window, header_style: "gradient", radius: 16 },
      colors: { ...DEFAULT_WIDGET_THEME.colors, primary: "#e11d48" },
    },
  },
  {
    id: "corporate",
    label: "Doanh nghiệp",
    help: "Header xanh đậm, góc vuông vừa",
    theme: {
      launcher: { ...DEFAULT_WIDGET_THEME.launcher, shape: "rounded", icon: "headset" },
      window: { ...DEFAULT_WIDGET_THEME.window, header_style: "solid", radius: 8, font: "system", subtitle: "Thường trả lời trong vài phút" },
      colors: { ...DEFAULT_WIDGET_THEME.colors, primary: "#0f766e" },
    },
  },
];

/** Hình thu nhỏ của một mẫu: khung chat và nút mở chat theo đúng màu, hình dạng, vị trí. */
function PresetThumb({ theme }: { theme: WidgetTheme }) {
  const primary = theme.colors.primary ?? "#2563eb";
  const launcherBg = theme.launcher.bg ?? primary;
  const headerBg =
    theme.window.header_style === "light" ? "#ffffff" : theme.window.header_bg ?? primary;
  const gradient = theme.window.header_style === "gradient";
  const left = theme.launcher.position === "left";
  const radius = theme.launcher.shape === "rounded" ? 6 : 999;
  return (
    <div className="bg-muted/40 relative h-20 overflow-hidden rounded-lg border">
      <div
        className="absolute top-2 h-14 w-16 overflow-hidden border bg-white shadow-sm"
        style={{ borderRadius: Math.min(theme.window.radius / 2, 10), [left ? "left" : "right"]: 8 }}
      >
        <div
          className="h-4"
          style={{ background: gradient ? `linear-gradient(135deg, ${headerBg}, ${headerBg}aa)` : headerBg, borderBottom: "1px solid #e5e7eb" }}
        />
        <div className="mt-1.5 ml-1.5 h-2 w-8 rounded-full bg-slate-200" />
        <div className="mt-1 mr-1.5 ml-auto h-2 w-6 rounded-full" style={{ background: primary }} />
      </div>
      <div
        className="absolute bottom-1.5 flex h-5 items-center justify-center text-[8px] font-semibold text-white shadow"
        style={{
          background: launcherBg,
          borderRadius: radius,
          width: theme.launcher.shape === "pill" ? 34 : 20,
          [left ? "left" : "right"]: 8,
        }}
      >
        {theme.launcher.shape === "pill" ? "Chat" : ""}
      </div>
    </div>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  const { tx: i18n } = useLocale();
  return (
    <div className="space-y-1.5">
      <Label className="text-sm">{i18n(label)}</Label>
      {children}
      {i18n(hint) && <p className="text-muted-foreground text-xs">{i18n(hint)}</p>}
    </div>
  );
}

function Toggle({ label, hint, checked, onChange }: { label: string; hint?: string; checked: boolean; onChange: (v: boolean) => void }) {
  const { tx: i18n } = useLocale();
  return (
    <div className="flex items-start justify-between gap-4">
      <div className="space-y-0.5">
        <Label className="text-sm font-medium">{i18n(label)}</Label>
        {i18n(hint) && <p className="text-muted-foreground text-xs">{i18n(hint)}</p>}
      </div>
      <Switch checked={checked} onCheckedChange={onChange} className="mt-0.5 shrink-0" />
    </div>
  );
}

function Range({ label, value, min, max, step = 1, unit = "px", onChange }: { label: string; value: number; min: number; max: number; step?: number; unit?: string; onChange: (v: number) => void }) {
  const { tx: i18n } = useLocale();
  return (
    <Field label={`${i18n(label)}: ${value}${unit.startsWith(" ") ? ` ${i18n(unit.trim())}` : i18n(unit)}`}>
      <input
        type="range"
        className="accent-primary w-full"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-label={i18n(label)}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </Field>
  );
}

function ColorField({ label, value, fallback, onChange }: { label: string; value: string | null; fallback: string; onChange: (v: string | null) => void }) {
  const { tx: i18n } = useLocale();
  const shown = value && /^#[0-9a-fA-F]{6}$/.test(value) ? value : fallback;
  return (
    <Field label={i18n(label)}>
      <div className="flex items-center gap-2">
        <input
          type="color"
          aria-label={i18n(label)}
          className="h-9 w-12 cursor-pointer rounded-md border bg-transparent p-1"
          value={shown}
          onChange={(e) => onChange(e.target.value)}
        />
        <Input
          className="h-9 font-mono text-xs"
          placeholder={i18n("Mặc định")}
          value={value ?? ""}
          onChange={(e) => onChange(e.target.value.trim() || null)}
        />
        {value && (
          <Button type="button" size="sm" variant="ghost" className="h-9 px-2 text-xs" onClick={() => onChange(null)}>
            {i18n("Bỏ")}
          </Button>
        )}
      </div>
    </Field>
  );
}

function Pick<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: { value: T; label: string }[]; onChange: (v: T) => void }) {
  const { tx: i18n } = useLocale();
  return (
    <Field label={i18n(label)}>
      <Select value={value} onValueChange={(v) => onChange(v as T)}>
        <SelectTrigger className="w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map((o) => (
            <SelectItem key={o.value} value={o.value}>
              {i18n(o.label)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  );
}

const lines = (text: string) => text.split("\n").map((l) => l.trim()).filter(Boolean).slice(0, 10);

export function WidgetAppearanceEditor({ inboxId }: { inboxId: string }) {
  const { tx: i18n } = useLocale();
  const { data: me } = useMe();
  const tenantId = me?.tenant_id ?? "";
  const { data: inboxRes } = useGetTenantInbox(tenantId, inboxId);
  const { data: stored, isLoading } = useWidgetTheme(tenantId, inboxId);
  const save = useSaveWidgetTheme(tenantId, inboxId);
  const reset = useResetWidgetTheme(tenantId, inboxId);

  const [theme, setTheme] = useState<WidgetTheme>(DEFAULT_WIDGET_THEME);
  const [baseline, setBaseline] = useState(JSON.stringify(DEFAULT_WIDGET_THEME));
  const [open, setOpen] = useState(true);
  const [mobile, setMobile] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [previewReady, setPreviewReady] = useState(false);
  const frame = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    if (!stored?.data?.theme) return;
    setTheme(stored.data.theme);
    setBaseline(JSON.stringify(stored.data.theme));
  }, [stored]);

  const inbox = useMemo(() => unwrapInboxRecord(inboxRes), [inboxRes]);
  const inboxName = inbox ? pickInboxString([inbox], "name") : "";
  const baseScript = inbox ? pickInboxString([inbox, (inbox.channel as Record<string, unknown>) ?? {}], "web_widget_script") : "";
  const origin = typeof window !== "undefined" ? window.location.origin : "";

  const bundle = useMemo(() => (inbox ? resolveChatPreviewFromInbox(inbox) : null), [inbox]);
  const embed = (previewMode: boolean) =>
    baseScript && bundle
      ? buildChatEmbedScript("omni-default", {
          baseScript,
          template: CHAT_PREVIEW_TEMPLATES["omni-default"],
          data: bundle.runtime,
          widgetAssetsOrigin: origin,
          previewMode,
        })
      : "";
  const srcDoc = useMemo(() => buildWidgetSandboxSrcDoc(embed(true)), [baseScript, bundle, origin]); // eslint-disable-line react-hooks/exhaustive-deps
  const publicEmbed = useMemo(() => embed(false), [baseScript, bundle, origin]); // eslint-disable-line react-hooks/exhaustive-deps

  const publicToken = stored?.data?.website_token ?? "";
  const { data: availability } = useQuery({
    queryKey: ["widget-availability", publicToken],
    enabled: !!publicToken,
    staleTime: 60_000,
    queryFn: async () => {
      const res = await apiClient.get(`/public/live-chat/${publicToken}/theme`);
      return (res.data?.data?.availability ?? null) as Record<string, unknown> | null;
    },
  });

  // Widget báo sẵn sàng; chỉ tin tín hiệu đến từ chính khung xem trước
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.data?.type === "omni-widget-ready" && event.source === frame.current?.contentWindow) {
        setPreviewReady(true);
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  // Giá trị mới nhất, để gửi ngay trong khung hình kế tiếp khi đang kéo thanh trượt
  const latest = useRef({ theme, open, availability });
  // Cập nhật ref trong effect (không ghi ref khi render); effect này khai báo trước nên chạy trước các effect gửi tin bên dưới
  useEffect(() => {
    latest.current = { theme, open, availability };
  });
  const rafId = useRef(0);
  const post = () => {
    frame.current?.contentWindow?.postMessage(
      { type: "omni-widget-theme", ...latest.current, availability: latest.current.availability ?? null },
      window.location.origin,
    );
  };

  useEffect(() => {
    if (!previewReady) return;
    cancelAnimationFrame(rafId.current);
    rafId.current = requestAnimationFrame(post);
    return () => cancelAnimationFrame(rafId.current);
  }, [theme, open, previewReady, availability]); // eslint-disable-line react-hooks/exhaustive-deps

  // Phòng khi tín hiệu "sẵn sàng" bị lỡ: gửi lại định kỳ cho tới khi widget phản hồi
  useEffect(() => {
    if (previewReady || !srcDoc) return;
    let tries = 0;
    const timer = window.setInterval(() => {
      post();
      tries += 1;
      if (tries > 40) window.clearInterval(timer);
    }, 250);
    return () => window.clearInterval(timer);
  }, [previewReady, srcDoc]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => setPreviewReady(false), [srcDoc]);

  const dirty = JSON.stringify(theme) !== baseline;
  const set = <K extends keyof WidgetTheme>(section: K, patch: Patch<K>) =>
    setTheme((t) => ({ ...t, [section]: { ...(t[section] as object), ...patch } }));
  const { launcher: L, window: W, colors: C, behavior: B } = theme;

  const applyPreset = (preset: Partial<WidgetTheme>) =>
    setTheme({ ...DEFAULT_WIDGET_THEME, ...preset, texts: theme.texts, behavior: theme.behavior, custom_css: theme.custom_css });

  const submit = async () => {
    const res = (await save.mutateAsync(theme)) as { status_code: number };
    if (res.status_code < 400) setBaseline(JSON.stringify(theme));
  };

  const isWebsite = !inbox || String(inbox.channel_type ?? "").includes("WebWidget");

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Button asChild variant="ghost" size="icon">
            <Link href="/settings/channel" aria-label={i18n("Quay lại")}>
              <ArrowLeft className="size-4" />
            </Link>
          </Button>
          <div>
            <h2 className="text-xl font-semibold tracking-tight">{i18n("Giao diện widget")}{inboxName ? `: ${inboxName}` : ""}</h2>
            <p className="text-muted-foreground text-sm">
              {i18n("Tùy chỉnh nút mở chat và khung chat trên website. Xem trước dùng đúng widget thật.")}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button type="button" variant="outline" disabled={reset.isPending} onClick={() => setConfirmReset(true)}>
            <RotateCcw className="size-4" /> {i18n("Khôi phục mặc định")}
          </Button>
          <Button type="button" disabled={!dirty || save.isPending} onClick={() => void submit()}>
            {save.isPending ? i18n("Đang lưu...") : dirty ? i18n("Lưu giao diện") : i18n("Đã lưu")}
          </Button>
        </div>
      </div>

      <SettingsGuide
        id="widget-appearance"
        title={i18n("Hướng dẫn: tùy chỉnh khung chat trên website")}
        steps={[
          { title: "Chọn một mẫu có sẵn rồi chỉnh tiếp", body: "Bốn mẫu ở trên là điểm xuất phát. Mọi thay đổi hiện ngay ở khung Xem trước bên phải." },
          { title: "Chỉnh theo từng nhóm", body: "Nút mở chat (hình dạng, chữ, vị trí, nhịp sáng), Khung chat (đầu khung, kích thước, phông), Màu sắc, và Nội dung & hành vi (tự mở, ẩn ở trang thanh toán)." },
          { title: "Bấm Lưu giao diện", body: "Website đã nhúng mã sẽ tự cập nhật trong vòng 1 phút, không cần dán lại mã." },
        ]}
      />

      {!isWebsite ? (
        <p className="text-muted-foreground rounded-lg border p-4 text-sm">{i18n("Chỉ kênh Website mới có giao diện widget.")}</p>
      ) : isLoading ? (
        <Skeleton className="h-96 w-full" />
      ) : (
        <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]">
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => applyPreset(p.theme)}
                  className="hover:border-primary/60 hover:bg-muted/30 group cursor-pointer space-y-2 rounded-xl border p-2.5 text-left transition-all hover:-translate-y-0.5 hover:shadow-sm"
                >
                  <PresetThumb theme={{ ...DEFAULT_WIDGET_THEME, ...p.theme } as WidgetTheme} />
                  <div className="px-0.5">
                    <p className="text-sm font-medium">{i18n(p.label)}</p>
                    <p className="text-muted-foreground text-xs">{p.help}</p>
                  </div>
                </button>
              ))}
            </div>

            <Tabs defaultValue="launcher">
              <TabsList className="flex-wrap">
                <TabsTrigger value="launcher">{i18n("Nút mở chat")}</TabsTrigger>
                <TabsTrigger value="window">Khung chat</TabsTrigger>
                <TabsTrigger value="colors">{i18n("Màu sắc")}</TabsTrigger>
                <TabsTrigger value="behavior">{i18n("Nội dung & hành vi")}</TabsTrigger>
                <TabsTrigger value="advanced">{i18n("Nâng cao")}</TabsTrigger>
              </TabsList>

              <TabsContent value="launcher" className="space-y-4 pt-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Pick label={i18n("Hình dạng")} value={L.shape} onChange={(v) => set("launcher", { shape: v })}
                    options={[{ value: "circle", label: "Tròn" }, { value: "rounded", label: "Vuông bo góc" }, { value: "pill", label: "Dài, có chữ" }]} />
                  <Pick label={i18n("Biểu tượng")} value={L.icon} onChange={(v) => set("launcher", { icon: v })}
                    options={[{ value: "logo", label: "Logo của kênh" }, { value: "chat", label: "Bong bóng chat" }, { value: "message", label: "Tin nhắn" }, { value: "headset", label: "Tai nghe hỗ trợ" }, { value: "help", label: "Trợ giúp" }, { value: "sparkle", label: "Lấp lánh" }]} />
                </div>
                {L.shape === "pill" && (
                  <Field label={i18n("Chữ trên nút")} hint={i18n("Tối đa 40 ký tự.")}>
                    <Input value={L.label} maxLength={40} placeholder={i18n("Chat với chúng tôi")} onChange={(e) => set("launcher", { label: e.target.value })} />
                  </Field>
                )}
                <Field label={i18n("Ảnh biểu tượng riêng (https)")} hint={i18n("Để trống để dùng biểu tượng ở trên. Ưu tiên cao hơn biểu tượng.")}>
                  <Input value={L.icon_url ?? ""} placeholder="https://..." onChange={(e) => set("launcher", { icon_url: e.target.value.trim() || null })} />
                </Field>
                <div className="grid gap-4 sm:grid-cols-2">
                  <ColorField label={i18n("Màu nền nút")} value={L.bg} fallback={C.primary ?? "#1f93ff"} onChange={(v) => set("launcher", { bg: v })} />
                  <ColorField label={i18n("Màu biểu tượng")} value={L.fg} fallback="#ffffff" onChange={(v) => set("launcher", { fg: v })} />
                </div>
                <Range label={i18n("Kích thước nút")} value={L.size} min={44} max={80} onChange={(v) => set("launcher", { size: v })} />
                <div className="grid gap-4 sm:grid-cols-3">
                  <Pick label={i18n("Vị trí")} value={L.position} onChange={(v) => set("launcher", { position: v })}
                    options={[{ value: "right", label: "Góc phải" }, { value: "left", label: "Góc trái" }]} />
                  <Range label={i18n("Cách mép ngang")} value={L.offset_x} min={0} max={120} onChange={(v) => set("launcher", { offset_x: v })} />
                  <Range label={i18n("Cách mép dưới")} value={L.offset_y} min={0} max={120} onChange={(v) => set("launcher", { offset_y: v })} />
                </div>
                <Toggle label={i18n("Bóng đổ")} checked={L.shadow} onChange={(v) => set("launcher", { shadow: v })} />
                <Toggle label={i18n("Nhịp sáng thu hút chú ý")} hint={i18n("Vòng sáng nhấp nháy nhẹ quanh nút khi cửa sổ đang đóng.")} checked={L.pulse} onChange={(v) => set("launcher", { pulse: v })} />
                <Toggle label={i18n("Hiện lời nhắc cạnh nút")} checked={L.show_prompt} onChange={(v) => set("launcher", { show_prompt: v })} />
                {L.show_prompt && (
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label={i18n("Nội dung lời nhắc")}>
                      <Input value={L.prompt_text ?? ""} maxLength={120} placeholder={i18n("Bạn có cần hỗ trợ gì không?")} onChange={(e) => set("launcher", { prompt_text: e.target.value || null })} />
                    </Field>
                    <Range label={i18n("Hiện sau")} value={L.prompt_delay_s} min={0} max={60} unit=" giây" onChange={(v) => set("launcher", { prompt_delay_s: v })} />
                  </div>
                )}
              </TabsContent>

              <TabsContent value="window" className="space-y-4 pt-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label={i18n("Tiêu đề")}><Input value={W.title ?? ""} maxLength={40} placeholder={i18n("Tên trợ lý của kênh")} onChange={(e) => set("window", { title: e.target.value || null })} /></Field>
                  <Field label={i18n("Dòng phụ")}><Input value={W.subtitle ?? ""} maxLength={120} placeholder={i18n("Thường trả lời trong vài phút")} onChange={(e) => set("window", { subtitle: e.target.value || null })} /></Field>
                </div>
                <Pick label={i18n("Kiểu đầu khung")} value={W.header_style} onChange={(v) => set("window", { header_style: v })}
                  options={[{ value: "light", label: "Sáng" }, { value: "solid", label: "Màu đặc" }, { value: "gradient", label: "Chuyển màu" }]} />
                <div className="grid gap-4 sm:grid-cols-2">
                  <ColorField label={i18n("Màu nền đầu khung")} value={W.header_bg} fallback={C.primary ?? "#1f93ff"} onChange={(v) => set("window", { header_bg: v })} />
                  <ColorField label={i18n("Màu chữ đầu khung")} value={W.header_fg} fallback="#ffffff" onChange={(v) => set("window", { header_fg: v })} />
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Range label={i18n("Chiều rộng")} value={W.width} min={320} max={520} onChange={(v) => set("window", { width: v })} />
                  <Range label={i18n("Chiều cao")} value={W.height} min={420} max={800} onChange={(v) => set("window", { height: v })} />
                  <Range label={i18n("Bo góc")} value={W.radius} min={0} max={32} onChange={(v) => set("window", { radius: v })} />
                  <Range label={i18n("Cỡ chữ")} value={W.font_scale} min={0.85} max={1.3} step={0.05} unit="x" onChange={(v) => set("window", { font_scale: v })} />
                </div>
                <Pick label={i18n("Phông chữ")} value={W.font} onChange={(v) => set("window", { font: v })}
                  options={[{ value: "inter", label: "Inter (mặc định)" }, { value: "system", label: "Phông hệ thống" }, { value: "serif", label: "Có chân (Georgia)" }, { value: "mono", label: "Đơn cách" }]} />
                <Pick label={i18n("Chế độ sáng / tối")} value={W.appearance} onChange={(v) => set("window", { appearance: v })}
                  options={[{ value: "light", label: "Sáng" }, { value: "dark", label: "Tối" }, { value: "auto", label: "Theo thiết bị của khách" }]} />
                <Toggle label={i18n("Hiện ảnh đại diện")} checked={W.show_avatar} onChange={(v) => set("window", { show_avatar: v })} />
                <Toggle label={i18n("Hiện nút đóng")} hint={i18n("Trên điện thoại nút đóng luôn hiện.")} checked={W.show_close} onChange={(v) => set("window", { show_close: v })} />
                <Toggle label={i18n("Toàn màn hình trên điện thoại")} hint={i18n("Khung chat phủ kín màn hình khi rộng dưới 480px.")} checked={W.mobile_fullscreen} onChange={(v) => set("window", { mobile_fullscreen: v })} />
              </TabsContent>

              <TabsContent value="colors" className="space-y-4 pt-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <ColorField label={i18n("Màu chủ đạo")} value={C.primary} fallback="#1f93ff" onChange={(v) => set("colors", { primary: v })} />
                  <ColorField label={i18n("Nền khung chat")} value={C.body_bg} fallback="#f7f8fa" onChange={(v) => set("colors", { body_bg: v })} />
                  <ColorField label={i18n("Bong bóng của nhân viên: nền")} value={C.agent_bg} fallback="#ffffff" onChange={(v) => set("colors", { agent_bg: v })} />
                  <ColorField label={i18n("Bong bóng của nhân viên: chữ")} value={C.agent_fg} fallback="#111827" onChange={(v) => set("colors", { agent_fg: v })} />
                  <ColorField label={i18n("Bong bóng của khách: nền")} value={C.user_bg} fallback="#eef2f7" onChange={(v) => set("colors", { user_bg: v })} />
                  <ColorField label={i18n("Bong bóng của khách: chữ")} value={C.user_fg} fallback="#111827" onChange={(v) => set("colors", { user_fg: v })} />
                  <ColorField label={i18n("Nền ô nhập tin")} value={C.input_bg} fallback="#ffffff" onChange={(v) => set("colors", { input_bg: v })} />
                  <ColorField label={i18n("Màu liên kết")} value={C.link} fallback="#2563eb" onChange={(v) => set("colors", { link: v })} />
                </div>
                <p className="text-muted-foreground text-xs">{i18n("Bấm \"Bỏ\" cạnh ô màu để quay về màu mặc định của widget.")}</p>
              </TabsContent>

              <TabsContent value="behavior" className="space-y-4 pt-4">
                <Field label={i18n("Gợi ý trong ô nhập tin")}><Input value={theme.texts.placeholder ?? ""} maxLength={120} placeholder={i18n("Nhập tin nhắn...")} onChange={(e) => setTheme((t) => ({ ...t, texts: { placeholder: e.target.value || null } }))} /></Field>
                <Toggle label={i18n("Cho khách gửi tệp và ảnh")} hint={i18n("Tối đa 5 tệp, mỗi tệp 10 MB. Chỉ nhận ảnh, PDF, văn bản, bảng tính, nén, âm thanh, video.")} checked={B.allow_attachments} onChange={(v) => set("behavior", { allow_attachments: v })} />
                <Toggle label={i18n("Hiện trạng thái trực và thông báo ngoài giờ")} hint={i18n("Lấy từ giờ làm việc của kênh: chấm xanh khi đang trực, banner nhắn khách khi ngoài giờ.")} checked={B.show_status} onChange={(v) => set("behavior", { show_status: v })} />
                <Toggle label={i18n("Xem trước tin mới khi khung đang đóng")} hint={i18n("Hiện nội dung tin vừa nhận cạnh nút chat, kèm huy hiệu số tin chưa đọc.")} checked={B.show_unread_preview} onChange={(v) => set("behavior", { show_unread_preview: v })} />
                <Toggle label={i18n("Âm báo khi có tin mới")} checked={B.notify_sound} onChange={(v) => set("behavior", { notify_sound: v })} />
                <Toggle label={i18n("Cho phép chọn biểu tượng cảm xúc")} checked={B.show_emoji} onChange={(v) => set("behavior", { show_emoji: v })} />
                <Range label={i18n("Tự mở khung chat sau")} value={B.auto_open_delay_s} min={0} max={120} unit=" giây" onChange={(v) => set("behavior", { auto_open_delay_s: v })} />
                <p className="text-muted-foreground -mt-2 text-xs">{i18n("Đặt 0 để không tự mở. Mỗi khách chỉ tự mở một lần mỗi phiên và không tự mở trên điện thoại.")}</p>
                <Field label={i18n("Chỉ hiện ở các trang (mỗi dòng một đường dẫn)")} hint={i18n("Để trống nghĩa là hiện ở mọi trang. Dùng * làm ký tự đại diện, ví dụ /san-pham/*.")}>
                  <Textarea rows={3} value={B.show_on_paths.join("\n")} placeholder="/san-pham/*" onChange={(e) => set("behavior", { show_on_paths: lines(e.target.value) })} />
                </Field>
                <Field label={i18n("Ẩn ở các trang (mỗi dòng một đường dẫn)")} hint={i18n("Ví dụ /thanh-toan/* để không làm phiền khách đang thanh toán.")}>
                  <Textarea rows={3} value={B.hide_on_paths.join("\n")} placeholder="/thanh-toan/*" onChange={(e) => set("behavior", { hide_on_paths: lines(e.target.value) })} />
                </Field>
              </TabsContent>

              <TabsContent value="advanced" className="space-y-4 pt-4">
                <Field label={i18n("CSS tùy chỉnh")} hint={i18n("Dành cho người biết CSS. Chỉ áp lên widget. Không dùng được thẻ HTML, @import hay url() ngoài https.")}>
                  <Textarea rows={8} className="font-mono text-xs" maxLength={4000} value={theme.custom_css} placeholder={".omni-fsel-title { letter-spacing: .02em; }"}
                    onChange={(e) => setTheme((t) => ({ ...t, custom_css: e.target.value }))} />
                </Field>
                <p className="text-muted-foreground text-xs">{theme.custom_css.length}{i18n("/4000 ký tự")}</p>
              </TabsContent>
            </Tabs>

            <div className="space-y-2 rounded-xl border p-4">
              <h3 className="text-sm font-semibold">{i18n("Mã nhúng cho website")}</h3>
              <p className="text-muted-foreground text-xs">
                {i18n("Dán một lần vào website. Sau đó mọi thay đổi giao diện ở đây tự áp dụng, không cần dán lại. Chỉ widget Omni mới nhận giao diện này.")}
              </p>
              <Textarea readOnly rows={6} className="font-mono text-xs" value={publicEmbed} />
              <CopyField label={i18n("Mã kênh (website token)")} value={stored?.data?.website_token ?? ""} />
            </div>
          </div>

          <div className="space-y-2 lg:sticky lg:top-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold">{i18n("Xem trước")}</h3>
              <div className="flex items-center gap-1">
                <Button type="button" size="sm" variant={mobile ? "outline" : "secondary"} onClick={() => setMobile(false)}>
                  <Monitor className="size-4" /> {i18n("Máy tính")}
                </Button>
                <Button type="button" size="sm" variant={mobile ? "secondary" : "outline"} onClick={() => setMobile(true)}>
                  <Smartphone className="size-4" /> {i18n("Điện thoại")}
                </Button>
                <Button type="button" size="sm" variant="outline" onClick={() => setOpen((v) => !v)}>
                  {open ? i18n("Đóng khung") : i18n("Mở khung")}
                </Button>
              </div>
            </div>
            <div className="bg-muted/30 flex justify-center overflow-hidden rounded-xl border p-2">
              {srcDoc && baseScript ? (
                <iframe
                  ref={frame}
                  key={srcDoc}
                  title={i18n("Xem trước widget")}
                  srcDoc={srcDoc}
                  className="bg-background rounded-lg border"
                  style={{ width: mobile ? 390 : "100%", height: "clamp(520px, calc(100vh - 11rem), 820px)", maxWidth: "100%" }}
                />
              ) : (
                <p className="text-muted-foreground p-6 text-sm">{i18n("Đang tải kênh...")}</p>
              )}
            </div>
            <p className="text-muted-foreground text-xs">
              {i18n("Đây là widget thật nên nếu bạn gõ tin nhắn trong khung xem trước, tin sẽ tạo hội thoại thật trên kênh này.")}
            </p>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={confirmReset}
        onOpenChange={setConfirmReset}
        title={i18n("Khôi phục giao diện mặc định")}
        description={<span>{i18n("Mọi tùy chỉnh của kênh này sẽ bị xóa và các website đã nhúng quay về giao diện mặc định.")}</span>}
        confirmText={i18n("Khôi phục")}
        cancelText={i18n("Hủy")}
        confirmVariant="destructive"
        onConfirm={async () => {
          const res = (await reset.mutateAsync(undefined as never)) as { status_code: number };
          if (res.status_code < 400) {
            setTheme(DEFAULT_WIDGET_THEME);
            setBaseline(JSON.stringify(DEFAULT_WIDGET_THEME));
          }
          setConfirmReset(false);
        }}
      />
    </div>
  );
}
