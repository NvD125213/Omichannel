# Màn hình trò chuyện (`/chats`)

Tài liệu ngắn cho người sửa màn hình này. Mã nằm ở `features/chats/` và `features/customers/components/chat-customer-panel.tsx`.

## Cấu trúc

```
Chat (chats.tsx)
├─ Cột trái: cột thư mục (ChatNotificationSidebar) + danh sách (ChatConversationList)
├─ Cột giữa: ChatHeader, MessageList, MessageInput
└─ Thông tin khách hàng (ChatCustomerPanel): cột ghim hoặc ngăn kéo
```

Trạng thái chọn hội thoại nằm ở URL (`?conversation_id=`), không nằm trong store.

## Bố cục theo chiều rộng khung chứa

`useChatLayout` (`hooks/use-chat-layout.ts`) đo **chiều rộng của chính khung chat**, không đo cửa sổ trình duyệt, vì thanh menu trái của ứng dụng lúc rộng (280px) lúc thu gọn (48px).

| Nhóm     | Khung chứa           | Hành vi                                                                                                                                                                                              |
| -------- | -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `narrow` | < 768px (điện thoại) | Hiện lần lượt **danh sách** hoặc **hội thoại**. Chọn hội thoại là một bước điều hướng mới (`pushIn`), nút Back của máy quay về danh sách. Thư mục mở toàn màn hình, chọn xong tự quay lại danh sách. |
| `medium` | 768–1119px           | Danh sách + hội thoại. Thông tin khách mở bằng ngăn kéo (nút ở header).                                                                                                                              |
| `wide`   | ≥ 1120px             | Danh sách + hội thoại + cột thông tin khách ghim bên phải (nhớ đóng/mở trong `localStorage`, khóa `omni-chat-customer-panel`).                                                                       |

Khi vào màn trò chuyện mà cửa sổ rộng dưới 1680px, thanh menu trái của ứng dụng tự thu gọn, và trả lại như cũ khi rời đi. Chỉ thu gọn một lần lúc vào: người dùng mở lại thì giữ nguyên.

Độ rộng cột trái dùng `clamp()` (22rem–31rem ở chế độ mặc định), không dùng phần trăm trần.

Cột thông tin khách dùng `Sheet` ở `medium`/`narrow` và chỉ gọi API khi ngăn kéo đang mở.

## Hiệu năng danh sách hội thoại

Danh sách có thể có hàng trăm hội thoại. Đã đo (bản dev, 200 hội thoại, 4 lần chuyển hội thoại): thời gian vẽ danh sách giảm từ ~17.000ms xuống ~460ms.

- Đăng ký `useChat` bằng selector, không đăng ký cả store.
- `normalizeConversationCached` (WeakMap theo bản ghi thô) giữ nguyên đối tượng hội thoại không đổi, nên mỗi dòng `memo` chỉ vẽ lại khi dữ liệu của nó đổi.
- Dòng là `ConversationListItem` (`memo`), không có `framer-motion layout`, dùng `content-visibility: auto`.
- **Một** menu chuột phải dùng chung cho cả danh sách (`ConversationContextMenuContent`), nhớ dòng được bấm qua `data-conversation-id`. Không dựng một menu cho mỗi dòng.
- Thẻ xem trước tin nhắn cuối ẩn khi menu chuột phải đang mở (`setConversationMenuOpen`), nếu không nó đè lên menu và nuốt phím Esc đầu tiên.
- Nhấp nháy huy hiệu chưa đọc chỉ chạy 3 lần, không chạy vô hạn.

Nếu thêm trường vào dòng hội thoại, hãy truyền dữ liệu nguyên thủy (chuỗi, số, boolean) để `memo` còn hiệu lực; truyền hàm mới tạo mỗi lần vẽ sẽ làm vẽ lại cả danh sách.

## Bản nháp tin nhắn

`MessageInput` được gắn `key` theo hội thoại, nên mỗi hội thoại có ô soạn riêng. Nháp (chữ) giữ trong `utils/chat-drafts.ts` (bộ nhớ + `sessionStorage`, mất khi đóng tab), tệp đính kèm chưa gửi giữ trong bộ nhớ của tab (tối đa 6 hội thoại gần nhất).

Chế độ "ghi chú nội bộ" **cố ý** giữ khi đổi hội thoại (gửi nhầm thành ghi chú ít hại hơn để lộ ghi chú cho khách), nên nó được lưu ở `chat-drafts.ts`.

Trên thiết bị cảm ứng (`pointer: coarse`), Enter xuống dòng và tin nhắn gửi bằng nút Gửi; trên máy tính Enter gửi, Shift+Enter xuống dòng.

## Header hội thoại

`ChatHeader` chuyển sang bố cục gọn khi hẹp hơn 460px (`useBelowWidth`): trạng thái chỉ còn chấm màu, thao tác ticket nằm trong menu "⋯". Menu portal không nằm trong container query, nên các thay đổi này điều khiển bằng state JS chứ không bằng `@container`.
