"use client";



import { asText } from "@/lib/i18n/translate";
import { useLocale } from "@/contexts/locale-context";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { Check, Copy, MessageSquare, Plus, RotateCcw, X } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  WebPreview,
  WebPreviewBody,
  WebPreviewNavigation,
  WebPreviewScript,
} from "@/components/ai-elements/web-preview";
import { cn } from "@/lib/utils";
import type { ContactCaptureConfig } from "@/services/chatwoot/interface";
import { useWidgetTheme } from "@/hooks/chatwoot/use-widget-theme";
import { useMe } from "@/hooks/user/use-me";
import {
  buildChatEmbedScript,
  buildWidgetRuntimeConfig,
  buildWidgetSandboxSrcDoc,
  CHAT_PREVIEW_VARIANT_OPTIONS,
  getEmbedScriptFileName,
  resolveChatPreviewFromInbox,
  resolveChatPreviewTemplate,
  type ChatPreviewFormSource,
  type ChatPreviewVariantId,
} from "../chat-preview-config";
import { clearWidgetPreviewSession } from "../channel-widget-test-utils";

export const REPLY_TIME_OPTIONS = [
  { value: "in_a_few_minutes", label: "Trong vài phút" },
  { value: "in_a_few_hours", label: "Trong vài giờ" },
  { value: "in_a_day", label: "Trong một ngày" },
] as const;

export const FEATURE_FLAGS = [
  {
    key: "attachments",
    label: "Đính kèm tệp",
  },
  {
    key: "emoji_picker",
    label: "Bộ chọn emoji",
  },
  {
    key: "end_conversation",
    label: "Kết thúc hội thoại",
  },
  {
    key: "use_inbox_avatar_for_bot",
    label: "Avatar inbox cho bot",
  },
] as const;

export type FeatureFlagKey = (typeof FEATURE_FLAGS)[number]["key"];

export type ChannelKey =
  | "website"
  | "sms"
  | "whatsapp"
  | "email"
  | "api"
  | "telegram"
  | "line";

export const CHANNEL_TYPE_TO_KEY: Record<string, ChannelKey> = {
  website: "website",
  web_widget: "website",
  "Channel::WebWidget": "website",
  sms: "sms",
  "Channel::Sms": "sms",
  whatsapp: "whatsapp",
  "Channel::Whatsapp": "whatsapp",
  email: "email",
  "Channel::Email": "email",
  api: "api",
  "Channel::Api": "api",
  telegram: "telegram",
  "Channel::Telegram": "telegram",
  line: "line",
  "Channel::Line": "line",
};

export const CHANNEL_LABELS: Record<ChannelKey, string> = {
  website: "Website",
  sms: "SMS",
  whatsapp: "WhatsApp",
  email: "Email",
  api: "API",
  telegram: "Telegram",
  line: "LINE",
};

export type InboxEditFormValues = {
  name: string;
  website_url: string;
  widget_color: string;
  welcome_title: string;
  welcome_tagline: string;
  greeting_enabled: boolean;
  greeting_message: string;
  enable_email_collect: boolean;
  allow_messages_after_resolved: boolean;
  lock_to_single_conversation: boolean;
  continuity_via_email: boolean;
  hmac_mandatory: boolean;
  hmac_token: string;
  allowed_domains: string;
  widget_enabled_in_mobile_apps: boolean;
  sender_name_type: "friendly" | "professional";
  business_name: string;
  reply_time: string;
  webhook_url: string;
  portal_id: string;
  bubble_position: "left" | "right";
  bubble_type: "standard" | "expanded_bubble";
  launcher_title: string;
  selected_feature_flags: FeatureFlagKey[];
  contact_capture: ContactCaptureConfig;
  phone_number: string;
  provider_api_key: string;
  provider_api_secret: string;
  provider_application_id: string;
  provider_account_id: string;
  phone_number_id: string;
  business_account_id: string;
  email: string;
  bot_token: string;
  line_channel_id: string;
  line_channel_secret: string;
  line_channel_token: string;
};

export type AgentOption = {
  id: string;
  /** UUID user gắn với agent — gửi lên inbox_members.user_ids */
  userId: string | null;
  /** id số từ Chatwoot agent (để khớp payload inbox_members) */
  numericId: string | null;
  name: string;
  email: string;
  thumbnail?: string;
};

export function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    const a = parts[0]?.[0];
    const b = parts[parts.length - 1]?.[0];
    if (a && b) return (a + b).toUpperCase();
  }
  return name.slice(0, 2).toUpperCase() || "?";
}

export const INPUT_CLASSNAME = "border-border/80 p-2";
export const TEXTAREA_CLASSNAME = "border-border/80 p-2";
export const SELECT_TRIGGER_CLASSNAME = "w-full border-border/80 p-2";

export function parseAllowedDomains(value: string): string[] {
  if (!value.trim()) return [];
  const seen = new Set<string>();
  const domains: string[] = [];
  for (const part of value.split(/[,;\n]+/)) {
    const domain = part.trim();
    if (!domain) continue;
    const key = domain.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    domains.push(domain);
  }
  return domains;
}

export function serializeAllowedDomains(domains: string[]): string {
  return domains.join(",");
}

export function AllowedDomainsTagsInput({
  value,
  onChange,
  disabled,
}: {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}) {
  const { tx: i18n } = useLocale();
  const [draft, setDraft] = useState("");
  const domains = useMemo(() => parseAllowedDomains(value), [value]);

  const commitDraft = () => {
    const nextParts = parseAllowedDomains(draft);
    if (nextParts.length === 0) {
      setDraft("");
      return;
    }
    const merged = parseAllowedDomains(
      serializeAllowedDomains([...domains, ...nextParts]),
    );
    onChange(serializeAllowedDomains(merged));
    setDraft("");
  };

  const removeDomain = (domain: string) => {
    onChange(
      serializeAllowedDomains(
        domains.filter((item) => item.toLowerCase() !== domain.toLowerCase()),
      ),
    );
  };

  return (
    <div className="space-y-2">
      <div
        className={cn(
          "flex min-h-11 w-full flex-wrap items-center gap-2 rounded-md border border-border/80 bg-background p-2",
          disabled && "opacity-60",
        )}
      >
        {domains.map((domain) => (
          <Badge
            key={domain}
            variant="secondary"
            className="max-w-full gap-1 rounded-md px-2 py-1 text-xs font-normal"
            translate="no"
          >
            <span className="truncate">{domain}</span>
            <button
              type="button"
              className="rounded-sm opacity-70 transition-opacity hover:opacity-100"
              aria-label={i18n("Xóa {domain}", { domain: asText(domain) })}
              disabled={disabled}
              onClick={() => removeDomain(domain)}
            >
              <X className="size-3" />
            </button>
          </Badge>
        ))}
        <Input
          value={draft}
          disabled={disabled}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === ",") {
              event.preventDefault();
              commitDraft();
              return;
            }
            if (event.key === "Backspace" && !draft && domains.length > 0) {
              removeDomain(domains[domains.length - 1]!);
            }
          }}
          onBlur={commitDraft}
          placeholder={
            domains.length === 0
              ? i18n("Nhập tên miền rồi nhấn Enter hoặc Thêm")
              : i18n("Thêm tên miền…")
          }
          className="h-8 min-w-40 flex-1 border-0 bg-transparent p-0 shadow-none focus-visible:ring-0"
        />
      </div>
      <div className="flex justify-end">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={disabled || !draft.trim()}
          onMouseDown={(event) => event.preventDefault()}
          onClick={commitDraft}
        >
          <Plus className="size-3.5" />
          {i18n("Thêm tên miền")}
        </Button>
      </div>
    </div>
  );
}

export function InboxAvatarSetup({
  displayUrl,
  disabled,
  uploadInputId,
  onFileSelect,
}: {
  displayUrl?: string;
  disabled?: boolean;
  uploadInputId: string;
  onFileSelect: (file: File) => void;
}) {
  const { tx: i18n } = useLocale();
  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    onFileSelect(file);
  };

  return (
    <div className="flex items-center gap-3">
      <label
        htmlFor={uploadInputId}
        className={cn(
          "relative inline-flex shrink-0 cursor-pointer",
          disabled && "pointer-events-none opacity-60",
        )}
      >
        <Avatar className="size-14 rounded-full border border-border/80 bg-background">
          {displayUrl ? (
            <AvatarImage
              src={displayUrl}
              alt={i18n("Ảnh đại diện")}
              className="object-cover"
            />
          ) : null}
          <AvatarFallback className="rounded-full bg-muted">
            <MessageSquare className="size-5 text-muted-foreground" />
          </AvatarFallback>
        </Avatar>
        <span className="absolute -bottom-0.5 -right-0.5 flex size-6 items-center justify-center rounded-full border-2 border-background bg-primary text-primary-foreground shadow-sm">
          <Plus className="size-3.5" />
        </span>
        <input
          id={uploadInputId}
          type="file"
          accept="image/*"
          className="sr-only"
          disabled={disabled}
          onChange={handleFileChange}
        />
      </label>
      <div className="min-w-0">
        <p className="text-xs font-medium text-foreground">{i18n("Ảnh đại diện")}</p>
        <p className="text-[11px] leading-4 text-muted-foreground">
          {i18n("Nhấn dấu cộng để tải ảnh lên widget chat.")}
        </p>
      </div>
    </div>
  );
}

export function WebsiteChatPreview({
  inboxRecord,
  formValues,
  script,
}: {
  inboxRecord: Record<string, unknown> | null;
  formValues: ChatPreviewFormSource;
  script: string;
}) {
  const { tx: i18n } = useLocale();
  const [previewTab, setPreviewTab] = useState("widget");
  const [previewSession, setPreviewSession] = useState(0);
  const resolved = useMemo(
    () => resolveChatPreviewFromInbox(inboxRecord, formValues),
    [formValues, inboxRecord],
  );
  const [previewVariant, setPreviewVariant] = useState<ChatPreviewVariantId>(
    resolved.variantId,
  );
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setPreviewVariant(resolved.variantId);
  }, [resolved.variantId]);

  const previewTemplate = useMemo(
    () => resolveChatPreviewTemplate(previewVariant, inboxRecord),
    [inboxRecord, previewVariant],
  );

  const previewData = resolved.runtime;

  const widgetAssetsOrigin =
    typeof window !== "undefined" ? window.location.origin : "";

  const embedScript = useMemo(
    () =>
      buildChatEmbedScript(previewVariant, {
        baseScript: script,
        template: previewTemplate,
        data: previewData,
        widgetAssetsOrigin,
      }),
    [previewData, previewTemplate, previewVariant, script, widgetAssetsOrigin],
  );

  const scriptText =
    embedScript.trim() || "// Script sẽ xuất hiện sau khi inbox tải xong.";
  const scriptLines = useMemo(() => scriptText.split("\n"), [scriptText]);
  const scriptFileName = getEmbedScriptFileName(previewVariant);

  // Widget Omni: khung xem trước được dựng MỘT lần rồi nhận cập nhật qua postMessage,
  // nên đổi tên/ảnh/màu/lời chào trong form không làm tải lại khung và đóng widget.
  const omniData = useRef(previewData);
  omniData.current = previewData;
  const omniDoc = useMemo(
    () =>
      buildWidgetSandboxSrcDoc(
        buildChatEmbedScript("omni-default", {
          baseScript: script,
          template: resolveChatPreviewTemplate("omni-default", inboxRecord),
          data: omniData.current,
          widgetAssetsOrigin,
          previewMode: true,
        }),
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [script, widgetAssetsOrigin, previewSession],
  );

  const sandboxScripts = useMemo(
    () =>
      CHAT_PREVIEW_VARIANT_OPTIONS.map((item) => ({
        id: item.id,
        label: item.label,
        description: item.description,
        srcDoc:
          item.id === "omni-default"
            ? omniDoc
            : buildWidgetSandboxSrcDoc(
                buildChatEmbedScript(item.id, {
                  baseScript: script,
                  template: resolveChatPreviewTemplate(item.id, inboxRecord),
                  data: previewData,
                  widgetAssetsOrigin,
                }),
              ),
      })),
    [inboxRecord, omniDoc, previewData, script, widgetAssetsOrigin],
  );

  const { data: me } = useMe();
  const inboxId = String(inboxRecord?.id ?? "");
  const { data: storedTheme } = useWidgetTheme(me?.tenant_id ?? "", inboxId);
  const frameRef = useRef<HTMLIFrameElement>(null);
  const [frameReady, setFrameReady] = useState(false);
  const latest = useRef({ previewData, theme: storedTheme?.data?.theme, previewTemplate });
  latest.current = { previewData, theme: storedTheme?.data?.theme, previewTemplate };

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.data?.type === "omni-widget-ready" && event.source === frameRef.current?.contentWindow) {
        setFrameReady(true);
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);
  useEffect(() => setFrameReady(false), [omniDoc, previewVariant]);

  const pushToFrame = (includeTheme: boolean) => {
    const target = frameRef.current?.contentWindow;
    if (!target) return;
    const { previewData: data, theme, previewTemplate: template } = latest.current;
    target.postMessage(
      { type: "omni-widget-config", config: buildWidgetRuntimeConfig("omni-default", { template, data, widgetAssetsOrigin }) },
      window.location.origin,
    );
    if (includeTheme && theme) {
      target.postMessage({ type: "omni-widget-theme", theme }, window.location.origin);
    }
  };

  // Đổi form: cập nhật tại chỗ ngay (khung hình kế tiếp)
  useEffect(() => {
    if (!frameReady || previewVariant !== "omni-default") return;
    const id = requestAnimationFrame(() => pushToFrame(false));
    return () => cancelAnimationFrame(id);
  }, [previewData, frameReady, previewVariant]); // eslint-disable-line react-hooks/exhaustive-deps

  // Khung vừa sẵn sàng hoặc giao diện đã lưu thay đổi: áp giao diện đã lưu của kênh
  useEffect(() => {
    if (!frameReady || previewVariant !== "omni-default") return;
    pushToFrame(true);
  }, [frameReady, previewVariant, storedTheme]); // eslint-disable-line react-hooks/exhaustive-deps

  // Phòng khi tín hiệu "sẵn sàng" bị lỡ: gửi lại định kỳ cho tới khi widget phản hồi
  useEffect(() => {
    if (frameReady || previewVariant !== "omni-default" || !omniDoc) return;
    let tries = 0;
    const timer = window.setInterval(() => {
      pushToFrame(true);
      tries += 1;
      if (tries > 40) window.clearInterval(timer);
    }, 250);
    return () => window.clearInterval(timer);
  }, [frameReady, previewVariant, omniDoc]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleCopy = async () => {
    if (!embedScript.trim()) {
      toast.error(i18n("Chưa có script nhúng"));
      return;
    }
    try {
      await navigator.clipboard.writeText(embedScript);
      setCopied(true);
      toast.success(i18n("Đã sao chép script"));
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      toast.error(i18n("Không sao chép được script"));
    }
  };

  const handleResetPreviewSession = () => {
    clearWidgetPreviewSession();
    setPreviewSession((value) => value + 1);
    toast.success(i18n("Đã reset phiên test widget"));
  };

  return (
    <aside className="flex h-[78vh] min-h-112 min-w-0 flex-col xl:sticky xl:top-4 xl:h-[calc(100vh-2rem)] xl:max-h-224">
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-border/70 bg-background">
        <Tabs
          value={previewTab}
          onValueChange={setPreviewTab}
          className="flex min-h-0 flex-1 flex-col gap-0"
        >
          <div className="border-b border-border/70 px-4 pt-4">
            <div className="mb-3 space-y-0.5">
              <h3 className="text-sm font-medium">{i18n("Widget & nhúng")}</h3>
              <p className="text-xs text-muted-foreground">
                {i18n("Xem trước và sao chép script nhúng để thêm vào website bạn cần cấu hình.")}
              </p>
            </div>
            <TabsList className="h-auto w-full justify-start gap-1 rounded-none border-b-0 bg-transparent p-0">
              <TabsTrigger
                value="widget"
                className="rounded-none border-b-2 border-transparent px-3 py-2 text-xs data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none"
              >
                {i18n("Xem trước")}
              </TabsTrigger>
              <TabsTrigger
                value="script"
                className="rounded-none border-b-2 border-transparent px-3 py-2 text-xs data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none"
              >
                {i18n("Script nhúng")}
              </TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value="widget" className="mt-0 flex min-h-0 flex-1 flex-col p-4 outline-none">
            <WebPreview
              className="h-full min-h-0 overflow-hidden rounded-xl"
              scripts={sandboxScripts}
              defaultScriptId={previewVariant}
              reloadKey={previewSession}
              onScriptChange={(id) =>
                setPreviewVariant(id as ChatPreviewVariantId)
              }
            >
              <WebPreviewNavigation className="gap-2 p-3">
                <WebPreviewScript
                  className="min-w-0 flex-1"
                  placeholder={i18n("Chọn script widget")}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-10 shrink-0 gap-1.5 px-3"
                  onClick={handleResetPreviewSession}
                >
                  <RotateCcw className="size-3.5" />
                  {i18n("Reset phiên")}
                </Button>
              </WebPreviewNavigation>
              <WebPreviewBody ref={frameRef} className="min-h-0 bg-[#f4f4f5]" />
            </WebPreview>
          </TabsContent>

          <TabsContent
            value="script"
            className="mt-0 flex min-h-0 flex-1 flex-col p-4 outline-none"
          >
            <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-lg border border-[#2b2b2b] bg-[#1e1e1e] shadow-[0_8px_24px_rgba(0,0,0,0.35)]">
              <div className="flex shrink-0 items-center justify-between border-b border-[#2b2b2b] bg-[#252526] px-3 py-2">
                <div className="flex min-w-0 items-center gap-2">
                  <span className="size-2.5 shrink-0 rounded-full bg-[#ff5f57]" />
                  <span className="size-2.5 shrink-0 rounded-full bg-[#febc2e]" />
                  <span className="size-2.5 shrink-0 rounded-full bg-[#28c840]" />
                  <span className="ml-1 truncate text-xs text-[#cccccc]">
                    {scriptFileName}
                  </span>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-7 shrink-0 px-2 text-[11px] text-[#cccccc] hover:bg-[#2a2d2e] hover:text-white"
                  onClick={() => void handleCopy()}
                  disabled={!embedScript.trim()}
                >
                  {copied ? (
                    <Check className="size-3.5" />
                  ) : (
                    <Copy className="size-3.5" />
                  )}
                  {i18n("Sao chép")}
                </Button>
              </div>

              <div className="flex min-h-0 flex-1 overflow-auto">
                <div className="sticky left-0 shrink-0 border-r border-[#2b2b2b] bg-[#1e1e1e] px-3 py-3 text-right text-xs leading-5 text-[#858585] select-none">
                  {scriptLines.map((_, index) => (
                    <div key={index}>{index + 1}</div>
                  ))}
                </div>
                <pre className="min-w-0 flex-1 overflow-x-auto p-3 text-xs leading-5 text-[#d4d4d4]">
                  <code>{scriptText}</code>
                </pre>
              </div>

              <div className="flex shrink-0 items-center justify-between border-t border-[#007acc] bg-[#007acc] px-3 py-1 text-[10px] text-white">
                <span>{i18n("1 script nhúng")}</span>
                <span>{scriptLines.length} {i18n("dòng · UTF-8")}</span>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </aside>
  );
}
