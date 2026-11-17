"use client";

import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { useEffect, useMemo } from "react";
import { useSidebar } from "@/components/ui/sidebar";
import { settingsSidebarData } from "@/constants/settings-sidebar-data";
import { sidebarData } from "@/constants/sidebar-data";
import { useAuth } from "@/contexts/auth-context";
import { filterNavGroupsByPermissions } from "@/lib/filter-nav-items";
import { SHORTCUTS, type ShortcutDef } from "@/lib/shortcuts/definitions";
import {
  isModifierOnly,
  matchStep,
  parseCombo,
  stepHasCommandModifier,
  type KeyStep,
} from "@/lib/shortcuts/keys";
import { useShortcutStore } from "@/lib/shortcuts/store";
import { getShortcutHandler, useShortcut } from "@/lib/shortcuts/use-shortcut";
import { ShortcutSequenceHint } from "./shortcut-sequence-hint";
import { ShortcutsDialog } from "./shortcuts-dialog";

const SEQUENCE_TIMEOUT_MS = 1500;

function isTypingTarget(target: EventTarget | null): target is HTMLElement {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  if (target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement) return true;
  if (target instanceof HTMLInputElement) {
    // Ô chọn, nút bấm dạng input không phải nơi gõ chữ
    return !["checkbox", "radio", "button", "submit", "reset", "range", "color", "file"].includes(target.type);
  }
  return target.getAttribute("role") === "textbox";
}

/** Hộp thoại, menu thả xuống hay danh sách gợi ý đang mở thì phím thuộc về nó. */
function overlayOpen(): boolean {
  return !!document.querySelector(
    '[role="dialog"][data-state="open"], [role="alertdialog"][data-state="open"], [role="menu"][data-state="open"]',
  );
}

function insideOverlay(element: HTMLElement): boolean {
  return !!element.closest(
    '[role="dialog"], [role="alertdialog"], [role="listbox"], [role="menu"], [cmdk-root], [data-radix-popper-content-wrapper]',
  );
}

type Candidate = { def: ShortcutDef; steps: KeyStep[] };

const CANDIDATES: Candidate[] = SHORTCUTS.filter((def) => !def.displayOnly).flatMap((def) =>
  def.keys.map((combo) => ({ def, steps: parseCombo(combo) })),
);

function stepId(step: KeyStep): string {
  return [step.mod && "mod", step.ctrl && "ctrl", step.alt && "alt", step.shift && "shift", step.key]
    .filter(Boolean)
    .join("+");
}

/** Bộ nghe bàn phím duy nhất của ứng dụng; các màn hình chỉ đăng ký xử lý qua useShortcut. */
function ShortcutListener() {
  const hydrate = useShortcutStore((state) => state.hydrate);
  useEffect(() => hydrate(), [hydrate]);

  useEffect(() => {
    let pending: string | null = null;
    let timer: number | undefined;
    const setPending = (value: string | null) => {
      pending = value;
      window.clearTimeout(timer);
      if (value) timer = window.setTimeout(() => setPending(null), SEQUENCE_TIMEOUT_MS);
      useShortcutStore.getState().setPending(value);
    };

    const onKeyDown = (event: KeyboardEvent) => {
      const state = useShortcutStore.getState();
      if (!state.enabled || event.defaultPrevented || event.isComposing || event.keyCode === 229) return;
      if (isModifierOnly(event)) return;
      const platform = state.platform === "auto" ? state.detected : state.platform;
      const typing = isTypingTarget(event.target);

      // Esc trong ô nhập: rời ô để dùng tiếp phím tắt một phím (trừ khi ô nằm trong hộp thoại, menu)
      if (
        typing &&
        event.key === "Escape" &&
        !event.metaKey &&
        !event.ctrlKey &&
        !event.altKey &&
        !insideOverlay(event.target as HTMLElement)
      ) {
        (event.target as HTMLElement).blur();
        return;
      }

      const dialog = overlayOpen();
      const allowed = (candidate: Candidate) => {
        const first = candidate.steps[0];
        if (!state.singleKeys && !stepHasCommandModifier(first)) return false;
        if (typing && !(candidate.def.allowInInputs && stepHasCommandModifier(first))) return false;
        if (dialog && !candidate.def.allowInDialogs) return false;
        return true;
      };

      const waiting = pending;
      const match = CANDIDATES.find((candidate) => {
        if (!allowed(candidate)) return false;
        if (waiting) {
          return (
            candidate.steps.length === 2 &&
            stepId(candidate.steps[0]) === waiting &&
            matchStep(candidate.steps[1], event, platform) &&
            !!getShortcutHandler(candidate.def.id)
          );
        }
        return (
          candidate.steps.length === 1 &&
          matchStep(candidate.steps[0], event, platform) &&
          !!getShortcutHandler(candidate.def.id)
        );
      });

      if (match) {
        if (event.repeat && match.steps.length === 2) return;
        event.preventDefault();
        setPending(null);
        getShortcutHandler(match.def.id)?.(event);
        return;
      }

      if (waiting) {
        // Bước thứ hai không khớp: bỏ chuỗi; Esc chỉ để hủy
        setPending(null);
        if (event.key === "Escape") event.preventDefault();
        return;
      }

      const starter = CANDIDATES.find(
        (candidate) =>
          candidate.steps.length === 2 &&
          allowed(candidate) &&
          matchStep(candidate.steps[0], event, platform) &&
          !!getShortcutHandler(candidate.def.id),
      );
      if (starter && !event.repeat) {
        event.preventDefault();
        setPending(stepId(starter.steps[0]));
      }
    };

    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      window.clearTimeout(timer);
    };
  }, []);

  return null;
}

/** Phím tắt dùng chung: đi tới các trang (theo quyền), thanh menu, giao diện, hộp phím tắt. */
function GlobalShortcuts() {
  const router = useRouter();
  const { toggleSidebar } = useSidebar();
  const { resolvedTheme, setTheme } = useTheme();
  const { permissions, isPlatformAdmin, modules } = useAuth();
  const setHelpOpen = useShortcutStore((state) => state.setHelpOpen);

  /** Đích của từng mục "Đi tới" mà người dùng được vào; báo cáo đi tới báo cáo đầu tiên được xem. */
  const targets = useMemo(() => {
    const groups = filterNavGroupsByPermissions(
      [...sidebarData.navGroups, ...settingsSidebarData.navGroups],
      permissions,
      isPlatformAdmin,
      modules,
    );
    const urls: string[] = [];
    for (const group of groups) {
      for (const item of group.items) {
        if ("url" in item && typeof item.url === "string") urls.push(item.url);
        if ("items" in item && item.items) {
          for (const sub of item.items) if (typeof sub.url === "string") urls.push(sub.url);
        }
      }
    }
    const result = new Map<string, string>();
    for (const def of SHORTCUTS) {
      if (!def.href) continue;
      const exact = urls.find((url) => url === def.href);
      const nested = urls.find((url) => url.startsWith(`${def.href}/`));
      // Thiết lập luôn vào được (trang hồ sơ của chính mình)
      const target = exact ?? nested ?? (def.href === "/settings" ? "/settings" : undefined);
      if (target) result.set(def.id, target);
    }
    return result;
  }, [permissions, isPlatformAdmin, modules]);

  const go = (id: string) => () => {
    const target = targets.get(id);
    if (target) router.push(target);
  };
  useShortcut("go.dashboard", go("go.dashboard"), targets.has("go.dashboard"));
  useShortcut("go.tasks", go("go.tasks"), targets.has("go.tasks"));
  useShortcut("go.chats", go("go.chats"), targets.has("go.chats"));
  useShortcut("go.calls", go("go.calls"), targets.has("go.calls"));
  useShortcut("go.tickets", go("go.tickets"), targets.has("go.tickets"));
  useShortcut("go.customers", go("go.customers"), targets.has("go.customers"));
  useShortcut("go.leads", go("go.leads"), targets.has("go.leads"));
  useShortcut("go.care", go("go.care"), targets.has("go.care"));
  useShortcut("go.reports", go("go.reports"), targets.has("go.reports"));
  useShortcut("go.settings", go("go.settings"), targets.has("go.settings"));

  useShortcut("help", () => setHelpOpen(!useShortcutStore.getState().helpOpen));
  useShortcut("sidebar", () => toggleSidebar());
  useShortcut("theme", () => setTheme(resolvedTheme === "dark" ? "light" : "dark"));
  return null;
}

/** Gắn một lần trong layout, bên trong SidebarProvider. */
export function KeyboardShortcuts() {
  return (
    <>
      <ShortcutListener />
      <GlobalShortcuts />
      <ShortcutsDialog />
      <ShortcutSequenceHint />
    </>
  );
}
