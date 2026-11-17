"use client";

import { useShortcut } from "@/lib/shortcuts/use-shortcut";

import { Phone, PhoneCall, PhoneIncoming, PhoneOutgoing } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useCGVCallSDK } from "@/components/cgv-call-sdk-provider";
import { useLocale } from "@/contexts/locale-context";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  hasOpenOverlay,
  isInsideCallUi,
  useSoftphoneVisibility,
} from "./softphone-visibility";

/**
 * Nút điện thoại ở thanh trên, thay cho nút tròn nổi của TeleSIP.
 *
 * Widget TeleSIP vẫn chạy như cũ (đăng ký SIP, bàn phím, màn hình cuộc gọi). Nút nổi của
 * nó bị ẩn bằng CSS khi nút này đang hiện, còn panel được neo ngay dưới nút. Trạng thái
 * đọc từ Vue app của widget (`sdk.widget.vueApp`): 0 chưa sẵn sàng, 1 chỉ có nút nổi,
 * 2 bàn phím, 3 đang trong cuộc gọi.
 *
 * Webphone tạm ẩn khi bấm ra ngoài nó (trừ lúc đang đổ chuông cuộc gọi đến, để còn nút
 * nghe) hoặc khi mở hồ sơ từ popup cuộc gọi. Nút này hiện lại; trạng thái nằm ở
 * softphone-visibility.ts.
 */

const ANCHOR_ATTR = "data-softphone-anchor";
const PANEL_GAP_PX = 6;
const SCREEN_GAP_PX = 8;
const FALLBACK_PANEL_WIDTH_PX = 288;
const SYNC_INTERVAL_MS = 250;
const PANEL_VARS = ["--softphone-panel-top", "--softphone-panel-left"] as const;

interface WidgetState {
  status: number;
  registered: boolean;
  minimized: boolean;
}

const IDLE_WIDGET: WidgetState = {
  status: 0,
  registered: false,
  minimized: false,
};

function readVueApp(sdk: any): any {
  try {
    return sdk?.widget?.vueApp ?? null;
  } catch {
    return null;
  }
}

function readWidgetState(sdk: any): WidgetState {
  const app = readVueApp(sdk);
  if (!app) return IDLE_WIDGET;
  return {
    status: Number(app.widgetStatus) || 0,
    registered: !!app.isRegistered,
    minimized: !!app.isMinimized,
  };
}

function setRootVar(root: HTMLElement, name: string, value: string) {
  if (root.style.getPropertyValue(name) !== value) {
    root.style.setProperty(name, value);
  }
}

/**
 * Ghi vị trí panel vào biến CSS (softphone.css đọc): ngay dưới header, mép phải trùng
 * mép phải của nút. Popup thông tin khách đọc cùng biến để đứng cạnh panel, không đè nhau.
 */
function syncPanelAnchor(root: HTMLElement) {
  const anchor = document.querySelector<HTMLElement>(`[${ANCHOR_ATTR}]`);
  if (!anchor) return;

  const rect = anchor.getBoundingClientRect();
  const bar = anchor.closest("header") ?? anchor;
  const top = bar.getBoundingClientRect().bottom + PANEL_GAP_PX;

  const panel = document.getElementById("ppContainer");
  const panelRect = panel?.getBoundingClientRect();
  const isOpen =
    !!panel &&
    !!panelRect &&
    panelRect.width > 0 &&
    getComputedStyle(panel).display !== "none";
  const width = isOpen && panelRect ? panelRect.width : FALLBACK_PANEL_WIDTH_PX;
  const maxLeft = Math.max(SCREEN_GAP_PX, window.innerWidth - width - SCREEN_GAP_PX);
  const left = Math.min(Math.max(SCREEN_GAP_PX, rect.right - width), maxLeft);

  setRootVar(root, "--softphone-panel-top", `${Math.round(top)}px`);
  setRootVar(root, "--softphone-panel-left", `${Math.round(left)}px`);
  const panelState = isOpen ? "open" : "closed";
  if (root.dataset.softphonePanel !== panelState) {
    root.dataset.softphonePanel = panelState;
  }
}

function formatTimer(totalSeconds: number) {
  const seconds = Math.max(0, totalSeconds);
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const rest = String(seconds % 60).padStart(2, "0");
  return hours > 0
    ? `${hours}:${String(minutes).padStart(2, "0")}:${rest}`
    : `${String(minutes).padStart(2, "0")}:${rest}`;
}

export function SoftphoneHeaderButton() {
  const { sdk, ready, callSession, widgetAllowed } = useCGVCallSDK();
  const { t } = useLocale();
  const [widget, setWidget] = useState<WidgetState>(IDLE_WIDGET);
  const [elapsed, setElapsed] = useState(0);
  const panelHidden = useSoftphoneVisibility((state) => state.panelHidden);
  const popupHidden = useSoftphoneVisibility((state) => state.popupHidden);
  const popupActive = useSoftphoneVisibility((state) => state.popupActive);
  const visible = ready && widgetAllowed;

  // Trình nghe "bấm ra ngoài" đọc giá trị mới nhất qua ref nên không phải gắn lại mỗi lần đổi
  const latest = useRef({ widget, callSession });
  useEffect(() => {
    latest.current = { widget, callSession };
  });

  // Cuộc gọi mới thì webphone và popup phải hiện, dù lần trước người dùng đã ẩn
  const callActive = callSession.status !== "idle";
  const wasCallActive = useRef(false);
  useEffect(() => {
    if (callActive && !wasCallActive.current) {
      useSoftphoneVisibility.getState().showAll();
    }
    wasCallActive.current = callActive;
  }, [callActive]);

  useEffect(() => {
    if (!visible) return;
    const onPointerDown = (event: PointerEvent) => {
      if (event.button !== 0) return;
      const { panelHidden: hidden, hidePanel } =
        useSoftphoneVisibility.getState();
      const { widget: current, callSession: call } = latest.current;
      // Không có panel nào đang hiện hoặc đã ẩn rồi
      if (hidden || current.status < 2) return;
      // Cuộc gọi đến đang đổ chuông: giữ nút nghe và từ chối trước mặt người dùng
      if (call.status === "ringing" && call.direction === "inbound") return;
      if (isInsideCallUi(event.target) || hasOpenOverlay()) return;
      hidePanel();
    };
    document.addEventListener("pointerdown", onPointerDown, true);
    return () =>
      document.removeEventListener("pointerdown", onPointerDown, true);
  }, [visible]);

  useEffect(() => {
    if (!visible) return;
    const root = document.documentElement;
    root.dataset.softphoneHeader = "on";

    const sync = () => {
      const next = readWidgetState(sdk);
      setWidget((prev) =>
        prev.status === next.status &&
        prev.registered === next.registered &&
        prev.minimized === next.minimized
          ? prev
          : next,
      );
      syncPanelAnchor(root);
    };

    sync();
    const timer = window.setInterval(sync, SYNC_INTERVAL_MS);
    window.addEventListener("resize", sync);
    // Ẩn hay hiện webphone xong thì đặt lại vị trí popup ngay, không đợi lượt đo kế tiếp
    const unsubscribe = useSoftphoneVisibility.subscribe(sync);
    return () => {
      unsubscribe();
      window.clearInterval(timer);
      window.removeEventListener("resize", sync);
      delete root.dataset.softphoneHeader;
      delete root.dataset.softphonePanel;
      for (const name of PANEL_VARS) root.style.removeProperty(name);
    };
  }, [visible, sdk]);

  const connectedAt =
    callSession.status === "connected" ? callSession.connectedAt : null;
  useEffect(() => {
    if (!connectedAt) {
      setElapsed(0);
      return;
    }
    const tick = () =>
      setElapsed(Math.floor((Date.now() - connectedAt) / 1000));
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [connectedAt]);

  const toggle = useCallback(() => {
    const state = useSoftphoneVisibility.getState();
    const app = readVueApp(sdk);
    const status = Number(app?.widgetStatus) || 0;
    try {
      if (state.panelHidden || state.popupHidden) {
        // Đang tạm ẩn: hiện lại webphone và popup; chưa có panel nào thì mở bàn phím
        state.showAll();
        if (app && status === 1) app.showDialPad();
        return;
      }
      if (app) {
        if (status === 1) app.showDialPad();
        else if (status >= 2) {
          // Panel đang thu nhỏ thì bung ra, đang mở thì tạm ẩn
          if (app.isMinimized) app.onCallMinimize(false);
          else state.hidePanel();
        }
        return;
      }
    } catch {
      // rơi xuống cách dự phòng bên dưới
    }
    // Dự phòng khi SDK đổi cấu trúc nội bộ: bấm đúng nút của widget
    (
      document.getElementById("pwButton") ??
      document.querySelector<HTMLElement>("#ppContainer .pp-heading-btn")
    )?.click();
  }, [sdk]);

  useShortcut("softphone", toggle, visible);

  if (!visible) return null;

  const isOpen = !panelHidden && widget.status >= 2 && !widget.minimized;
  const isHidden = panelHidden || popupHidden;
  const connected = callSession.status === "connected";
  const ringingInbound =
    callSession.status === "ringing" && callSession.direction === "inbound";
  const dialing =
    callSession.status === "connecting" ||
    (callSession.status === "ringing" && callSession.direction === "outbound");
  const inCall = connected || ringingInbound || dialing;
  const timer = formatTimer(elapsed);

  const Icon = connected
    ? PhoneCall
    : ringingInbound
      ? PhoneIncoming
      : dialing
        ? PhoneOutgoing
        : Phone;

  const label = connected
    ? t("Đang trong cuộc gọi {timer}", { timer })
    : ringingInbound
      ? t("Có cuộc gọi đến")
      : dialing
        ? t("Đang gọi ra")
        : isOpen
          ? t("Ẩn bàn phím gọi")
          : t("Mở bàn phím gọi");
  const baseTitle =
    !inCall && !widget.registered
      ? `${label} ${t("(chưa kết nối tổng đài)")}`
      : label;
  const title = isHidden
    ? `${baseTitle} · ${t("Bấm để hiện lại webphone")}${popupActive ? ` ${t("và thông tin cuộc gọi")}` : ""}`
    : baseTitle;

  return (
    <Button
      type="button"
      variant="ghost"
      size={connected ? "default" : "icon"}
      data-softphone-anchor=""
      aria-label={title}
      aria-pressed={isOpen}
      title={title}
      onClick={toggle}
      className={cn(
        "relative text-muted-foreground hover:text-foreground",
        isOpen && "bg-accent text-foreground",
        connected &&
          "gap-1.5 px-2.5 has-[>svg]:px-2.5 text-emerald-500 hover:text-emerald-500",
        ringingInbound && "text-amber-500 hover:text-amber-500",
        dialing && "text-sky-500 hover:text-sky-500",
      )}
    >
      {ringingInbound && (
        <span
          aria-hidden
          className="absolute inset-0 animate-ping rounded-md ring-2 ring-amber-500/60 motion-reduce:animate-none"
        />
      )}
      <Icon
        className={cn(
          "h-[1.2rem] w-[1.2rem]",
          ringingInbound && "softphone-ring",
          dialing && "animate-pulse motion-reduce:animate-none",
        )}
      />
      {connected && (
        <span className="text-xs font-medium tabular-nums max-lg:hidden">
          {timer}
        </span>
      )}
      {popupHidden && popupActive && (
        <span
          aria-hidden
          className="ring-background absolute top-1 right-1 size-2 rounded-full bg-sky-500 ring-2"
        />
      )}
      {!inCall && (
        <span
          aria-hidden
          className={cn(
            "ring-background absolute right-1.5 bottom-1.5 size-2 rounded-full ring-2",
            widget.registered ? "bg-emerald-500" : "bg-amber-500",
          )}
        />
      )}
    </Button>
  );
}
