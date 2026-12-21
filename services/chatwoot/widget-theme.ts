import apiClient from "@/lib/api-client";

export interface LauncherTheme {
  shape: "circle" | "rounded" | "pill";
  size: number;
  icon: "logo" | "chat" | "message" | "headset" | "help" | "sparkle";
  icon_url: string | null;
  label: string;
  bg: string | null;
  fg: string | null;
  position: "right" | "left";
  offset_x: number;
  offset_y: number;
  shadow: boolean;
  pulse: boolean;
  show_prompt: boolean;
  prompt_text: string | null;
  prompt_delay_s: number;
}

export interface WindowTheme {
  width: number;
  height: number;
  radius: number;
  header_style: "light" | "solid" | "gradient";
  header_bg: string | null;
  header_fg: string | null;
  title: string | null;
  subtitle: string | null;
  show_avatar: boolean;
  show_close: boolean;
  mobile_fullscreen: boolean;
  font: "inter" | "system" | "serif" | "mono";
  font_scale: number;
  appearance: "light" | "dark" | "auto";
}

export interface ColorTheme {
  primary: string | null;
  body_bg: string | null;
  agent_bg: string | null;
  agent_fg: string | null;
  user_bg: string | null;
  user_fg: string | null;
  input_bg: string | null;
  link: string | null;
}

export interface WidgetTheme {
  version: 1;
  launcher: LauncherTheme;
  window: WindowTheme;
  colors: ColorTheme;
  texts: { placeholder: string | null };
  behavior: {
    auto_open_delay_s: number;
    show_on_paths: string[];
    hide_on_paths: string[];
    show_emoji: boolean;
    allow_attachments: boolean;
    notify_sound: boolean;
    show_unread_preview: boolean;
    show_status: boolean;
  };
  custom_css: string;
}

/** Khớp mặc định ở backend (`WidgetTheme`) và widget (`DEFAULT_WIDGET_THEME`). */
export const DEFAULT_WIDGET_THEME: WidgetTheme = {
  version: 1,
  launcher: {
    shape: "circle",
    size: 56,
    icon: "logo",
    icon_url: null,
    label: "",
    bg: null,
    fg: null,
    position: "right",
    offset_x: 20,
    offset_y: 20,
    shadow: true,
    pulse: false,
    show_prompt: true,
    prompt_text: null,
    prompt_delay_s: 0,
  },
  window: {
    width: 400,
    height: 640,
    radius: 22,
    header_style: "light",
    header_bg: null,
    header_fg: null,
    title: null,
    subtitle: null,
    show_avatar: true,
    show_close: true,
    mobile_fullscreen: true,
    font: "inter",
    font_scale: 1,
    appearance: "light",
  },
  colors: {
    primary: null,
    body_bg: null,
    agent_bg: null,
    agent_fg: null,
    user_bg: null,
    user_fg: null,
    input_bg: null,
    link: null,
  },
  texts: { placeholder: null },
  behavior: {
    auto_open_delay_s: 0,
    show_on_paths: [],
    hide_on_paths: [],
    show_emoji: true,
    allow_attachments: true,
    notify_sound: true,
    show_unread_preview: true,
    show_status: true,
  },
  custom_css: "",
};

export interface WidgetThemeState {
  inbox_id: number;
  website_token: string;
  customized: boolean;
  theme: WidgetTheme;
}

interface ApiBody<T> {
  status: string;
  status_code: number;
  message: string;
  data: T;
}

const path = (tenantId: string, inboxId: string) =>
  `/messaging/tenants/${tenantId}/inboxes/${inboxId}/widget-theme`;

export const getWidgetTheme = async (tenantId: string, inboxId: string) =>
  (await apiClient.get<ApiBody<WidgetThemeState>>(path(tenantId, inboxId)))
    .data;

export const saveWidgetTheme = async (
  tenantId: string,
  inboxId: string,
  theme: WidgetTheme,
) =>
  (
    await apiClient.put<ApiBody<WidgetThemeState>>(
      path(tenantId, inboxId),
      theme,
    )
  ).data;

export const resetWidgetTheme = async (tenantId: string, inboxId: string) =>
  (await apiClient.delete<ApiBody<WidgetThemeState>>(path(tenantId, inboxId)))
    .data;
