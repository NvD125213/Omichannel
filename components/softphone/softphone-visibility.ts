"use client";

import { create } from "zustand";

/**
 * Trạng thái "tạm ẩn" của webphone và popup thông tin cuộc gọi.
 *
 * Tạm ẩn chỉ là chuyện hiển thị: widget TeleSIP và cuộc gọi vẫn chạy, popup giữ nguyên nội
 * dung (kể cả ghi chú đang gõ). Nút điện thoại ở header hiện lại cả hai. CSS ẩn theo thuộc
 * tính trên <html> (xem softphone.css) nên không đụng style inline do SDK tự đặt và gỡ
 * thuộc tính là SDK trở lại đúng trạng thái của nó.
 */
interface SoftphoneVisibilityState {
  /** Webphone (bàn phím hoặc màn hình cuộc gọi) đang tạm ẩn */
  panelHidden: boolean;
  /** Popup thông tin cuộc gọi đang tạm ẩn */
  popupHidden: boolean;
  /** Popup đang có nội dung để hiện; để nút header báo "có popup đang ẩn" */
  popupActive: boolean;
  /** Bấm ra ngoài webphone: chỉ ẩn webphone */
  hidePanel: () => void;
  /** Mở hồ sơ khách, ticket... từ popup: ẩn cả webphone lẫn popup cho đỡ che trang */
  hideAll: () => void;
  showAll: () => void;
  setPopupActive: (active: boolean) => void;
}

export const useSoftphoneVisibility = create<SoftphoneVisibilityState>(
  (set) => ({
    panelHidden: false,
    popupHidden: false,
    popupActive: false,
    hidePanel: () =>
      set((state) => (state.panelHidden ? state : { panelHidden: true })),
    hideAll: () =>
      set((state) =>
        state.panelHidden && state.popupHidden
          ? state
          : { panelHidden: true, popupHidden: true },
      ),
    showAll: () =>
      set((state) =>
        !state.panelHidden && !state.popupHidden
          ? state
          : { panelHidden: false, popupHidden: false },
      ),
    setPopupActive: (popupActive) =>
      set((state) =>
        state.popupActive === popupActive ? state : { popupActive },
      ),
  }),
);

function mirrorToDocument(state: SoftphoneVisibilityState) {
  const root = document.documentElement;
  if (state.panelHidden) root.dataset.softphonePanelHidden = "true";
  else delete root.dataset.softphonePanelHidden;
  if (state.popupHidden) root.dataset.softphonePopupHidden = "true";
  else delete root.dataset.softphonePopupHidden;
}

// Phản ánh sang <html> để CSS ẩn đúng phần tử mà không cần component nào render lại
if (typeof document !== "undefined") {
  mirrorToDocument(useSoftphoneVisibility.getState());
  useSoftphoneVisibility.subscribe(mirrorToDocument);
}

/** Phần tử thuộc giao diện cuộc gọi: bấm vào đây không được coi là "bấm ra ngoài". */
const CALL_UI_SELECTOR = [
  "#ppContainer",
  "#pwWrapper",
  "[data-softphone-anchor]",
  ".softphone-call-popup",
  "[data-sonner-toast]",
].join(",");

/** Hộp thoại hoặc menu đang mở (vd. tạo ticket từ popup): bấm vào lớp phủ không được ẩn webphone. */
const OPEN_OVERLAY_SELECTOR = [
  '[role="dialog"][data-state="open"]',
  '[role="alertdialog"][data-state="open"]',
  '[role="menu"][data-state="open"]',
  '[role="listbox"][data-state="open"]',
].join(",");

export function isInsideCallUi(target: EventTarget | null): boolean {
  return target instanceof Element && target.closest(CALL_UI_SELECTOR) !== null;
}

export function hasOpenOverlay(): boolean {
  return document.querySelector(OPEN_OVERLAY_SELECTOR) !== null;
}

/**
 * Bấm vào liên kết nội bộ (mở hồ sơ khách, ticket...) bằng chuột trái, không phím bổ trợ.
 * Mở tab mới hay liên kết ngoài thì trang hiện tại vẫn ở đó nên không cần ẩn gì.
 */
export function isInternalNavigationClick(event: {
  target: EventTarget | null;
  button: number;
  metaKey: boolean;
  ctrlKey: boolean;
  shiftKey: boolean;
  altKey: boolean;
}): boolean {
  if (event.button !== 0) return false;
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
    return false;
  }
  if (!(event.target instanceof Element)) return false;
  const anchor = event.target.closest("a[href]");
  if (!anchor || anchor.getAttribute("target") === "_blank") return false;
  const href = anchor.getAttribute("href") ?? "";
  return href.startsWith("/") && !href.startsWith("//");
}
