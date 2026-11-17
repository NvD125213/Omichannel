/**
 * Cú pháp tổ hợp phím, khớp sự kiện bàn phím và cách hiện phím theo hệ điều hành.
 *
 * Cú pháp: các bước cách nhau bằng dấu cách ("g d" = bấm G rồi D), mỗi bước là các phím nối bằng "+"
 * ("mod+shift+k"). `mod` là ⌘ Command trên macOS và Ctrl trên Windows/Linux; `ctrl` luôn là Ctrl.
 * Phím được đọc từ `event.code` (vị trí phím) nên không phụ thuộc bộ gõ tiếng Việt hay phím Option của Mac.
 */

export type ShortcutPlatform = "mac" | "windows";

type Modifier = "mod" | "ctrl" | "alt" | "shift";

export interface KeyStep {
  key: string;
  mod: boolean;
  ctrl: boolean;
  alt: boolean;
  shift: boolean;
}

export function parseStep(step: string): KeyStep {
  const parts = step.toLowerCase().split("+");
  // "mod++" không dùng; dấu cộng thật viết là "plus"
  const key = parts.pop() ?? "";
  const has = (name: Modifier) => parts.includes(name);
  return {
    key,
    mod: has("mod"),
    ctrl: has("ctrl"),
    alt: has("alt"),
    shift: has("shift"),
  };
}

export function parseCombo(combo: string): KeyStep[] {
  return combo.trim().split(/\s+/).map(parseStep);
}

const CODE_KEYS: Record<string, string> = {
  Slash: "/",
  Comma: ",",
  Period: ".",
  Semicolon: ";",
  Quote: "'",
  BracketLeft: "[",
  BracketRight: "]",
  Backslash: "\\",
  Minus: "-",
  Equal: "=",
  Backquote: "`",
  Enter: "enter",
  NumpadEnter: "enter",
  Escape: "escape",
  Space: "space",
  Tab: "tab",
  Backspace: "backspace",
  ArrowUp: "arrowup",
  ArrowDown: "arrowdown",
  ArrowLeft: "arrowleft",
  ArrowRight: "arrowright",
};

/** Tên phím của sự kiện theo vị trí phím, không theo ký tự gõ ra. */
export function eventKey(event: KeyboardEvent): string {
  const { code } = event;
  if (/^Key[A-Z]$/.test(code)) return code.slice(3).toLowerCase();
  if (/^Digit[0-9]$/.test(code)) return code.slice(5);
  if (/^Numpad[0-9]$/.test(code)) return code.slice(6);
  if (code in CODE_KEYS) return CODE_KEYS[code];
  return (event.key || "").toLowerCase();
}

export function isModifierOnly(event: KeyboardEvent): boolean {
  return ["Shift", "Control", "Alt", "Meta", "CapsLock", "Fn"].includes(
    event.key,
  );
}

/** Bước có phím bổ trợ "thật" (không tính Shift) thì dùng được cả khi đang gõ chữ. */
export function stepHasCommandModifier(step: KeyStep): boolean {
  return step.mod || step.ctrl || step.alt;
}

export function matchStep(
  step: KeyStep,
  event: KeyboardEvent,
  platform: ShortcutPlatform,
): boolean {
  if (eventKey(event) !== step.key) return false;
  const wantMeta = platform === "mac" && step.mod;
  const wantCtrl = step.ctrl || (platform === "windows" && step.mod);
  return (
    event.metaKey === wantMeta &&
    event.ctrlKey === wantCtrl &&
    event.altKey === step.alt &&
    event.shiftKey === step.shift
  );
}

const MAC_LABELS: Record<string, string> = {
  mod: "⌘",
  ctrl: "⌃",
  alt: "⌥",
  shift: "⇧",
  enter: "↵",
  escape: "Esc",
  space: "Space",
  tab: "Tab",
  backspace: "⌫",
  arrowup: "↑",
  arrowdown: "↓",
  arrowleft: "←",
  arrowright: "→",
};

const WINDOWS_LABELS: Record<string, string> = {
  mod: "Ctrl",
  ctrl: "Ctrl",
  alt: "Alt",
  shift: "Shift",
  enter: "Enter",
  escape: "Esc",
  space: "Space",
  tab: "Tab",
  backspace: "Backspace",
  arrowup: "↑",
  arrowdown: "↓",
  arrowleft: "←",
  arrowright: "→",
};

/** Nhãn các phím của một bước, theo thứ tự quen thuộc của từng hệ điều hành. */
export function stepLabels(
  step: KeyStep,
  platform: ShortcutPlatform,
): string[] {
  const labels = platform === "mac" ? MAC_LABELS : WINDOWS_LABELS;
  // macOS: ⌃ ⌥ ⇧ ⌘; Windows: Ctrl Alt Shift
  const order: Modifier[] =
    platform === "mac"
      ? ["ctrl", "alt", "shift", "mod"]
      : ["mod", "ctrl", "alt", "shift"];
  const out: string[] = [];
  for (const modifier of order) {
    if (!step[modifier]) continue;
    const label = labels[modifier];
    if (!out.includes(label)) out.push(label);
  }
  // Shift + / hiện là "?" cho dễ đọc
  if (step.shift && step.key === "/" && !step.mod && !step.ctrl && !step.alt)
    return ["?"];
  out.push(labels[step.key] ?? step.key.toUpperCase());
  return out;
}

export function comboLabels(
  combo: string,
  platform: ShortcutPlatform,
): string[][] {
  return parseCombo(combo).map((step) => stepLabels(step, platform));
}

/** Chuỗi đọc được, dùng cho aria-label và tooltip: "Ctrl K", "G rồi D". */
export function comboText(combo: string, platform: ShortcutPlatform): string {
  return comboLabels(combo, platform)
    .map((keys) => keys.join(platform === "mac" ? "" : "+"))
    .join(" rồi ");
}

/** Tổ hợp vừa bấm, dùng cho ô bấm thử ở trang cài đặt. */
export function describeEvent(
  event: KeyboardEvent,
  platform: ShortcutPlatform,
): string[] {
  const step: KeyStep = {
    key: eventKey(event),
    mod: platform === "mac" ? event.metaKey : event.ctrlKey,
    ctrl: platform === "mac" ? event.ctrlKey : false,
    alt: event.altKey,
    shift: event.shiftKey,
  };
  if (platform === "windows" && event.metaKey)
    return ["Win", ...stepLabels(step, platform)];
  return stepLabels(step, platform);
}

export function detectPlatform(): ShortcutPlatform {
  if (typeof navigator === "undefined") return "windows";
  const nav = navigator as Navigator & {
    userAgentData?: { platform?: string };
  };
  const source =
    nav.userAgentData?.platform || nav.platform || nav.userAgent || "";
  // iPad bản mới báo "MacIntel"; bàn phím rời của iPad cũng dùng ⌘
  return /mac|iphone|ipad|ipod/i.test(source) ? "mac" : "windows";
}
