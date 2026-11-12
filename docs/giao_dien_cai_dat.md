# Cài đặt giao diện (Cài đặt → Giao diện)

Mọi tùy chỉnh hiển thị của người dùng nằm ở một trang: `/settings/appearance`. Không còn nút bánh răng
trên header (nút Sáng/Tối nhanh vẫn giữ). Lựa chọn lưu **trên trình duyệt** (localStorage), chưa đồng bộ
theo tài khoản.

## Có gì trên trang

| Mục                                                                      | Lưu ở                                     | Ghi chú                        |
| ------------------------------------------------------------------------ | ----------------------------------------- | ------------------------------ |
| Chế độ sáng / tối / theo thiết bị                                        | `theme` (next-themes)                     | Đổi bằng hiệu ứng loang tròn   |
| Bảng màu, màu chủ đạo, kiểu thanh menu, nền trang, bo góc, màu chỉnh tay | `app-appearance` (+ `app-appearance-css`) | Xem bên dưới                   |
| Phông chữ, cỡ chữ                                                        | `app-font-family`, `app-font-size`        | `contexts/font-context.tsx`    |
| Kiểu / cách thu gọn / vị trí thanh menu                                  | `app-sidebar-config`                      | `contexts/sidebar-context.tsx` |

Bên phải là khung xem trước trực tiếp (`appearance-preview.tsx`), dựng bằng các thành phần thật. Nút Sáng/Tối
trong khung chỉ đổi bộ màu của khung và bộ màu đang chỉnh, không đổi giao diện thật.

## Màu được áp dụng thế nào

1. `lib/appearance/theme-engine.ts` (hàm thuần) tính danh sách biến CSS của từng chế độ từ lựa chọn:
   bảng màu → màu chủ đạo → kiểu thanh menu → kiểu nền → bo góc → màu chỉnh tay (sau cùng nên thắng).
2. `contexts/appearance-context.tsx` giữ lựa chọn, ghi localStorage, sinh CSS `html:root{…}` và `html:root.dark{…}`.
   Chuyển sáng/tối chỉ là đổi class `dark` trên `<html>`, không cần tính lại.
3. `components/appearance-style.tsx` chèn CSS đó vào trang **chỉ ở layout `(dashboard)` và `(chatbot)`**.
   Trang đăng nhập và trang công khai (khách đánh giá…) không dùng, vẫn là màu mặc định của hệ thống.
   Thẻ này nằm ngoài `ProtectedRoute` để màn hình chờ đăng nhập cũng đúng màu.
4. `components/appearance-boot-script.tsx` thay CSS mặc định bằng CSS đã lưu trước khi trang vẽ (không nháy màu).
   Script chỉ có ở lần render đầu từ server; chuyển trang phía trình duyệt thì bỏ qua (React báo lỗi nếu tạo `<script>`).

Dữ liệu người dùng dán vào (nhập CSS) đi vào thẻ `<style>`, nên `isSafeThemeVar` chặn `{ } < > ; @ \`, `url(`,
`expression(`, `/*`. Đừng nới. Dữ liệu lưu hỏng được `sanitizeAppearance` đưa về mặc định.

Bảng giá trị mặc định trong engine (`GLOBAL_THEME_DEFAULTS`) chép từ `:root` và `.dark` của `app/globals.css`.
Sửa một bên thì sửa bên kia; `e2e/appearance-engine.check.ts` bắt lệch.

Chọn bảng màu khác thì bỏ mọi chỉnh tay (chúng được chỉnh trên bảng màu cũ) nhưng giữ độ bo góc.
Đặt màu chủ đạo lần đầu thì thanh menu và nền theo luôn; bỏ màu chủ đạo thì hai thứ đó về theo bảng màu.

## Phông chữ

Danh mục ở `config/app-fonts.ts`; nạp phông ở `app/fonts.ts`; luật `:root.font-<khóa> body` trong `app/globals.css`.
**Thêm phông mới phải sửa cả ba nơi**, và `app/fonts.ts` cần subset `vietnamese` (thiếu thì chữ có dấu rơi sang phông khác).
Tham số `next/font` phải là giá trị viết thẳng nên mảng `subsets` lặp lại ở từng phông.

Khóa cũ `app-font` vẫn được đọc khi chưa có khóa mới: trước đây "inter" thực chất là Noto Sans nên được ánh xạ
sang `noto-sans`. Phông chỉ tải khi được dùng; riêng trang Giao diện dùng thử mọi phông để vẽ mẫu nên tải hết.

Cỡ chữ đổi `font-size` của `<html>` (mọi cỡ trong app tính theo rem), nên cả khoảng cách cũng co giãn theo.

## Thanh menu

- Bên phải cần `AppSidebarProvider` (đảo chiều hàng flex): thanh menu luôn khai báo trước vùng nội dung trong DOM.
  Trước đây tùy chọn này chưa từng chạy đúng vì tab Layout của bảng tùy chỉnh cũ đã bị ẩn.
- "Luôn hiện" (`collapsible="none"`): cột cố định cao đúng màn hình, header ẩn nút thu gọn, điện thoại tự dùng ngăn kéo.

## Gotcha khi sửa

- **`position: sticky` trong trang settings**: `<main>` của `settings/layout.tsx` và vùng bọc của `ContentSection`
  đều có `overflow-auto` nhưng không thật sự cuộn (cả trang cuộn ở cấp tài liệu), nên phần tử sticky bên trong
  không bao giờ dính. Trang Giao diện không dùng `ContentSection` và đánh dấu `data-sticky-page` ở phần tử gốc;
  `app/globals.css` có luật `main:has(> [data-sticky-page]) { overflow: visible }`.
- Hiệu ứng loang tròn dùng View Transition và nuốt chuột khoảng 0,4 giây; kịch bản kiểm tra tự động cần chờ.
- Kiểm tra engine: `npx tsx e2e/appearance-engine.check.ts`.
