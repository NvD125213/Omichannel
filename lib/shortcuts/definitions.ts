/**
 * Danh mục phím tắt của sản phẩm. Thêm phím mới ở đây rồi gắn xử lý bằng `useShortcut(id, handler)` tại màn hình
 * dùng nó. Trang Thiết lập → Phím tắt và hộp "Phím tắt" (bấm ?) đọc danh sách này nên tự cập nhật.
 */

export type ShortcutGroupId =
  | "general"
  | "navigate"
  | "chats"
  | "tickets"
  | "editor";

export const SHORTCUT_GROUPS: {
  id: ShortcutGroupId;
  label: string;
  hint?: string;
}[] = [
  { id: "general", label: "Chung" },
  {
    id: "navigate",
    label: "Đi tới",
    hint: "Bấm G, thả ra, rồi bấm phím thứ hai",
  },
  { id: "chats", label: "Trò chuyện", hint: "Trên màn Trò chuyện" },
  { id: "tickets", label: "Ticket", hint: "Trên màn danh sách ticket" },
  { id: "editor", label: "Khi đang soạn" },
];

export interface ShortcutDef {
  id: string;
  group: ShortcutGroupId;
  label: string;
  /** Các tổ hợp tương đương; cái đầu tiên là cái hiện chính. */
  keys: string[];
  /** Vẫn chạy khi con trỏ đang ở ô nhập (chỉ áp dụng cho tổ hợp có ⌘/Ctrl/Alt). */
  allowInInputs?: boolean;
  /** Vẫn chạy khi đang mở hộp thoại (để bấm lại thì đóng). */
  allowInDialogs?: boolean;
  /** Chỉ để hiện trong danh sách; phím do ô nhập tự xử lý. */
  displayOnly?: boolean;
  /** Mục "Đi tới": đường dẫn đích, ẩn khi người dùng không có quyền vào. */
  href?: string;
}

export const SHORTCUTS: ShortcutDef[] = [
  {
    id: "search",
    group: "general",
    label: "Tìm kiếm mọi thứ",
    keys: ["mod+k"],
    allowInInputs: true,
    allowInDialogs: true,
  },
  {
    id: "help",
    group: "general",
    label: "Xem phím tắt",
    keys: ["shift+/", "mod+/"],
    allowInInputs: true,
    allowInDialogs: true,
  },
  {
    id: "sidebar",
    group: "general",
    label: "Ẩn hoặc hiện thanh menu",
    keys: ["mod+b"],
    allowInInputs: true,
  },
  {
    id: "softphone",
    group: "general",
    label: "Mở hoặc ẩn bàn phím gọi",
    keys: ["shift+p"],
  },
  {
    id: "notifications",
    group: "general",
    label: "Mở thông báo",
    keys: ["shift+n"],
  },
  {
    id: "theme",
    group: "general",
    label: "Đổi giao diện sáng hoặc tối",
    keys: ["shift+l"],
  },

  {
    id: "go.dashboard",
    group: "navigate",
    label: "Dashboard",
    keys: ["g d"],
    href: "/dashboard",
  },
  {
    id: "go.tasks",
    group: "navigate",
    label: "Công việc",
    keys: ["g w"],
    href: "/tasks",
  },
  {
    id: "go.chats",
    group: "navigate",
    label: "Trò chuyện",
    keys: ["g c"],
    href: "/chats",
  },
  {
    id: "go.calls",
    group: "navigate",
    label: "Cuộc gọi",
    keys: ["g p"],
    href: "/call-logs",
  },
  {
    id: "go.tickets",
    group: "navigate",
    label: "Ticket",
    keys: ["g t"],
    href: "/tickets",
  },
  {
    id: "go.customers",
    group: "navigate",
    label: "Khách hàng",
    keys: ["g k"],
    href: "/customers",
  },
  {
    id: "go.leads",
    group: "navigate",
    label: "Khách hàng tiềm năng",
    keys: ["g l"],
    href: "/lead",
  },
  {
    id: "go.care",
    group: "navigate",
    label: "Chăm sóc",
    keys: ["g a"],
    href: "/customer-care",
  },
  {
    id: "go.reports",
    group: "navigate",
    label: "Báo cáo",
    keys: ["g r"],
    href: "/reports",
  },
  {
    id: "go.settings",
    group: "navigate",
    label: "Thiết lập",
    keys: ["g s"],
    href: "/settings",
  },

  { id: "chats.next", group: "chats", label: "Hội thoại kế tiếp", keys: ["j"] },
  { id: "chats.prev", group: "chats", label: "Hội thoại trước", keys: ["k"] },
  {
    id: "chats.reply",
    group: "chats",
    label: "Trả lời (đưa con trỏ vào ô soạn)",
    keys: ["r"],
  },
  {
    id: "chats.resolve",
    group: "chats",
    label: "Đánh dấu đã xử lý",
    keys: ["e"],
  },
  {
    id: "chats.send",
    group: "chats",
    label: "Gửi tin nhắn",
    keys: ["enter"],
    displayOnly: true,
  },
  {
    id: "chats.newline",
    group: "chats",
    label: "Xuống dòng",
    keys: ["shift+enter"],
    displayOnly: true,
  },

  { id: "tickets.new", group: "tickets", label: "Tạo ticket", keys: ["n"] },

  {
    id: "editor.submit",
    group: "editor",
    label: "Lưu ghi chú, gửi bình luận ticket",
    keys: ["mod+enter"],
    displayOnly: true,
  },
  {
    id: "editor.blur",
    group: "editor",
    label: "Rời ô đang gõ để dùng phím tắt một phím",
    keys: ["escape"],
    displayOnly: true,
  },
];

export const SHORTCUT_BY_ID = new Map(SHORTCUTS.map((def) => [def.id, def]));
