# Phím tắt

Cập nhật 2026-11-14.

## Cấu trúc

- `lib/shortcuts/definitions.ts`: danh mục mọi phím tắt (nhóm, nhãn, tổ hợp). Hộp "Phím tắt" (bấm `?`) và trang Thiết lập → Phím tắt đọc danh sách này.
- `lib/shortcuts/keys.ts`: cú pháp, khớp sự kiện, cách hiện phím theo hệ điều hành.
  - `mod` là ⌘ trên macOS và Ctrl trên Windows/Linux; `ctrl` luôn là Ctrl.
  - Các bước cách nhau bằng dấu cách: `"g d"` là G rồi D.
  - Phím đọc theo `event.code` (vị trí phím), nên không lệch khi bật Unikey/EVKey hay khi giữ Option trên Mac.
- `lib/shortcuts/store.ts`: cài đặt (Tự nhận / Windows / macOS, bật tắt, phím một phím), lưu localStorage theo từng máy.
- `lib/shortcuts/use-shortcut.ts`: `useShortcut(id, handler, enabled)` gắn xử lý khi component đang hiển thị; màn mở sau cùng được ưu tiên.
- `components/shortcuts/keyboard-shortcuts.tsx`: bộ nghe bàn phím duy nhất, gắn trong layout `(dashboard)` và `(chatbot)`.

## Quy tắc chạy

- Đang gõ trong ô nhập: chỉ phím có ⌘/Ctrl/Alt và được đánh dấu `allowInInputs` mới chạy. Esc rời ô (trừ ô trong hộp thoại hay menu).
- Đang mở hộp thoại hay menu: chỉ phím `allowInDialogs` (tìm kiếm, xem phím tắt) chạy, để không thao tác lên màn phía sau.
- Tắt "Phím tắt một phím" thì mọi phím không có ⌘/Ctrl/Alt (J, K, Shift N, G rồi D…) ngừng chạy.
- Mục "Đi tới" chỉ bật cho trang người dùng được vào (lọc theo menu và quyền).
- Ô tìm kiếm (cmdk) đã tắt `vimBindings`, vì Ctrl+K của cmdk trùng phím đóng ô tìm kiếm trên Windows.

## Thêm phím mới

1. Thêm một dòng vào `SHORTCUTS`.
2. Gọi `useShortcut("id", handler)` trong component phụ trách.
3. Tránh phím trình duyệt đang dùng: ⌘, (cài đặt Chrome trên Mac), ⌘⇧Q (thoát Chrome), Ctrl/⌘ + T, W, N, L, R, D, P, S.
