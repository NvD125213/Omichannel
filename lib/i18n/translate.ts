import { WORK_EN } from "@/lib/i18n/en-work";

/** Ngôn ngữ giao diện. Tiếng Việt là bản gốc; khóa của bản dịch là chính câu tiếng Việt. */

export const LOCALES = ["vi", "en"] as const;
export type Locale = (typeof LOCALES)[number];
export const LOCALE_STORAGE_KEY = "app-locale";
export const DEFAULT_LOCALE: Locale = "vi";

export function isLocale(value: string | null | undefined): value is Locale {
  return value === "vi" || value === "en";
}

/**
 * Bản tiếng Anh. Chuỗi chưa có trong bảng này giữ nguyên tiếng Việt, nên màn hình chưa dịch
 * không hiện khóa thô và không vỡ câu.
 */
const EN: Record<string, string> = {
  // Đăng nhập
  "Phần mềm quản trị hợp nhất kinh doanh số và dữ liệu đa kênh":
    "One workspace for digital business and every customer channel",
  "Chào mừng trở lại": "Welcome back",
  "Hệ thống quản lý đa kênh của bạn": "Your omnichannel workspace",
  "Nền tảng quản lý đa kênh giúp tối ưu hóa hiệu quả kinh doanh của bạn.":
    "An omnichannel workspace that helps your team work faster.",
  "Đăng nhập": "Sign in",
  "Nhập thông tin đăng nhập để tiếp tục": "Enter your details to continue",
  "Tên doanh nghiệp": "Company",
  "Nhập tên doanh nghiệp": "Company name",
  "Tên đăng nhập": "Username",
  "Nhập tên đăng nhập": "Your username",
  "Mật khẩu": "Password",
  "Quên mật khẩu?": "Forgot password?",
  "Nhập mật khẩu": "Your password",
  "Đang đăng nhập...": "Signing in...",
  "Chưa có tài khoản?": "No account yet?",
  "Liên hệ admin để đăng ký nhé.": "Ask an admin to create one.",
  "Đăng nhập thất bại. Vui lòng kiểm tra lại thông tin.":
    "Sign-in failed. Check the details and try again.",
  "Mã xác thực hai lớp": "Two-factor code",
  "Mã 6 số hoặc mã khôi phục": "6-digit code or a recovery code",
  "Mở ứng dụng xác thực trên điện thoại để lấy mã.":
    "Open the authenticator app on your phone for the code.",
  "Xác nhận": "Confirm",
  "Quay lại đăng nhập": "Back to sign in",
  "Mã xác thực không đúng": "That code is not correct",
  "Vui lòng nhập tên doanh nghiệp": "Enter the company name",
  "Vui lòng nhập tên đăng nhập": "Enter your username",
  "Tên đăng nhập phải có ít nhất 3 ký tự":
    "Username must be at least 3 characters",
  "Vui lòng nhập mật khẩu": "Enter your password",
  "Mật khẩu phải có ít nhất 6 ký tự": "Password must be at least 6 characters",
  "Tin nhắn": "Messages",
  "Tài liệu AI": "AI documents",

  // Menu làm việc
  "Tổng quan": "Overview",
  Dashboard: "Dashboard",
  "Công việc": "Tasks",
  "Hỗ trợ khách hàng": "Support",
  "Trò chuyện": "Chats",
  "Cuộc gọi": "Calls",
  Ticket: "Tickets",
  "Khách hàng": "Customers",
  "Khách hàng tiềm năng": "Leads",
  "Chăm sóc": "Care",
  "Gửi tin chủ động": "Outreach",
  "Nhắn hàng loạt": "Broadcasts",
  "Zalo ZBS": "Zalo ZBS",
  "Phân tích": "Analytics",
  "Báo cáo": "Reports",
  "Tổng quan điều hành": "Executive",
  "Hội thoại": "Conversations",
  "Chia chat": "Chat routing",
  "Ticket và SLA": "Tickets and SLA",
  "Zalo ZBS và ZCC": "Zalo ZBS and ZCC",
  "Zalo của tôi": "My Zalo",
  "Đánh giá CSAT": "CSAT",
  "Bảng điểm nhân viên": "Agent scorecard",
  "Hiệu suất nhân viên": "Agent performance",
  "Hệ thống": "System",
  "Thiết lập": "Settings",

  // Menu thiết lập
  "Quay lại làm việc": "Back to work",
  "Tài khoản của tôi": "My account",
  "Hồ sơ": "Profile",
  "Bảo mật": "Security",
  "Thông báo": "Notifications",
  "Giao diện": "Appearance",
  "Phím tắt": "Shortcuts",
  "Doanh nghiệp": "Company",
  "Thông tin doanh nghiệp": "Company profile",
  "Bảo vệ dữ liệu AI": "AI data protection",
  "Người dùng": "Users",
  "Phòng ban": "Departments",
  "Đội nhóm": "Teams",
  "Vai trò": "Roles",
  "Phân quyền": "Permissions",
  "Trường thông tin khách": "Customer fields",
  "Tag khách hàng": "Customer tags",
  "Chăm sóc khách hàng": "Customer care",
  "Kênh liên lạc": "Channels",
  "Kênh chat": "Chat channels",
  "Tổng đài": "Phone system",
  "Ca trực": "Shifts",
  "Tin nhắn nhanh": "Quick replies",
  "Nhãn hội thoại": "Conversation labels",
  "Thuộc tính tùy chỉnh": "Custom attributes",
  "Luồng xử lý": "Workflows",
  SLA: "SLA",
  "Mẫu ticket": "Ticket templates",
  "Phân phối ticket": "Ticket routing",
  "Tag ticket": "Ticket tags",
  "Tự động và tích hợp": "Automation",
  "Tự động hóa": "Automations",
  Webhook: "Webhooks",

  // Menu quản trị và AI
  "Quản trị nền tảng": "Platform",
  "Nhật ký hoạt động": "Activity log",
  "Hệ thống A.I Agent": "AI agents",
  "Báo cáo thống kê": "Statistics",
  "Thiết lập cấu hình": "Configuration",
  "Quản lý tài liệu": "Documents",
  "Quản lý danh sách FAQ": "FAQs",
  "Quản lý dữ liệu web": "Web data",
  "Quản lý agent": "Agents",
  "Thử nghiệm Agent": "Try an agent",

  // Tài khoản trên đầu trang
  "Tài khoản của bạn": "Your account",
  "Hồ sơ của tôi": "My profile",
  "Đăng xuất": "Log out",
  "Đã đăng xuất thành công": "Signed out",
  "Bạn đã được đăng xuất khỏi tài khoản của mình.": "You have been signed out.",
  "Đăng xuất thất bại": "Could not sign out",
  "Đã xảy ra lỗi khi đăng xuất.": "Something went wrong while signing out.",

  // Tìm kiếm
  "Tìm kiếm": "Search",
  "Tìm khách hàng, ticket, hội thoại, tin nhắn, cuộc gọi và hơn thế nữa":
    "Find customers, tickets, conversations, messages, calls, and more",
  "Tìm khách hàng, ticket, hội thoại, số điện thoại...":
    "Customers, tickets, conversations, phone numbers...",
  "Không tìm thấy kết quả cho": "No results for",
  "Tìm gần đây": "Recent",
  Trang: "Pages",
  "↑↓ chọn · Enter mở · Esc đóng": "↑↓ move · Enter open · Esc close",
  "Tìm mọi thứ...": "Search...",

  // Giao diện
  "Chế độ sáng tối, màu sắc, bo góc, phông chữ, ngôn ngữ và thanh menu. Thay đổi hiện ngay trong khung xem trước và được lưu trên trình duyệt này.":
    "Theme, colors, corners, type, language, and the sidebar. Changes show in the preview and stay on this browser.",
  "Ngôn ngữ": "Language",
  "Ngôn ngữ của menu, trang này và các màn hình đã có bản dịch. Lưu trên trình duyệt này.":
    "Language for the menus, this page, and screens that already have a translation. Saved on this browser.",
  "Đã đổi sang tiếng Việt": "Switched to Vietnamese",
  "Đã đổi sang tiếng Anh": "Switched to English",
  "Chế độ hiển thị": "Theme",
  "Chọn nền sáng, nền tối hoặc để tự đổi theo cài đặt của thiết bị.":
    "Light, dark, or follow this device.",
  Sáng: "Light",
  Tối: "Dark",
  "Theo thiết bị": "System",
  "Bảng màu": "Palette",
  "Bộ màu nền của toàn ứng dụng. Chọn một bảng rồi tinh chỉnh tiếp ở các mục bên dưới; chọn bảng khác sẽ xóa các chỉnh màu đã làm.":
    "The base colors of the app. Pick a palette, then adjust it below. Choosing another palette clears those adjustments.",
  "Màu đã nhập": "Imported colors",
  "Nhập màu từ CSS": "Import colors from CSS",
  "Bỏ màu đã nhập": "Remove imported colors",
  "Màu chủ đạo và phối màu": "Brand color",
  "Chọn một màu thương hiệu: nút bấm, liên kết, viền khi chọn, thanh menu và nền sẽ đổi theo.":
    "Pick a brand color. Buttons, links, focus rings, the sidebar, and the page background follow it.",
  "Bấm một màu gợi ý hoặc chọn màu riêng.":
    "Pick a suggested color, or choose your own.",
  "Màu chủ đạo": "Brand color",
  "Màu chủ đạo gợi ý": "Suggested brand colors",
  "Màu chủ đạo riêng": "Custom brand color",
  "Dùng màu của bảng màu": "Use the palette color",
  "Đang dùng màu của bảng màu": "Using the palette color",
  "Màu của thanh menu bên trái.": "Color of the sidebar.",
  "Màu thanh menu": "Sidebar color",
  "Thanh menu": "Sidebar",
  "Theo bảng màu": "Palette",
  "Theo màu chủ đạo": "Brand",
  "Trung tính": "Neutral",
  "Màu phía sau nội dung các trang.": "Color behind page content.",
  "Nền trang": "Page background",
  "Nền phẳng": "Flat",
  "Chuyển sắc nhẹ": "Soft gradient",
  "Tinh chỉnh chi tiết từng màu": "Fine-tune each color",
  "Chỉnh riêng từng thành phần: nền, chữ, viền, nút, thanh menu, biểu đồ. Mỗi chế độ sáng và tối có bộ màu riêng.":
    "Adjust each part: background, text, borders, buttons, sidebar, charts. Light and dark each have their own set.",
  "Thu gọn": "Hide",
  "Mở ra": "Show",
  "Đang chỉnh màu cho chế độ": "Editing colors for",
  ". Khung xem trước cũng hiện chế độ này.":
    ". The preview shows this mode too.",
  "Xem chế độ sáng": "Preview light mode",
  "Xem chế độ tối": "Preview dark mode",
  "Chế độ xem trước": "Preview mode",
  "Nền và chữ": "Background and text",
  "Chữ chính": "Primary text",
  "Thẻ, bảng và hộp thoại": "Cards, tables, and dialogs",
  "Nền phụ": "Muted background",
  "Chữ phụ": "Muted text",
  "Đường viền": "Borders",
  "Điểm nhấn": "Accent",
  "Màu chủ đạo (nút chính)": "Brand color (primary button)",
  "Chữ trên màu chủ đạo": "Text on the brand color",
  "Nút phụ": "Secondary button",
  "Màu khi rê chuột, được chọn": "Hover and selected",
  "Cảnh báo, xóa": "Warning and delete",
  "Nền thanh menu": "Sidebar background",
  "Chữ thanh menu": "Sidebar text",
  "Biểu đồ": "Charts",
  "Màu biểu đồ 1": "Chart color 1",
  "Màu biểu đồ 2": "Chart color 2",
  "Màu biểu đồ 3": "Chart color 3",
  "Màu biểu đồ 4": "Chart color 4",
  "Màu biểu đồ 5": "Chart color 5",
  tối: "dark",
  sáng: "light",
  "Bỏ chỉnh: {label}": "Reset: {label}",
  "Bỏ mọi màu đã chỉnh tay": "Clear hand-tuned colors",
  "Độ bo góc": "Corners",
  "Mức bo tròn của nút, ô nhập, thẻ và hộp thoại. Tự động là theo bảng màu đang chọn.":
    "How round buttons, fields, cards, and dialogs are. Auto follows the palette.",
  "Tự động": "Auto",
  Chữ: "Type",
  "Phông chữ và cỡ chữ của toàn bộ giao diện làm việc. Mọi phông đều có đủ dấu tiếng Việt.":
    "Typeface and size for the whole workspace. Every font includes Vietnamese diacritics.",
  "Phông chỉ được tải khi bạn chọn nên không làm chậm trang.":
    "A font is downloaded only after you choose it.",
  "Phông chữ": "Typeface",
  "Phóng to hoặc thu nhỏ toàn bộ chữ và khoảng cách.":
    "Scale all text and spacing up or down.",
  "Cỡ chữ": "Size",
  Nhỏ: "Small",
  Chuẩn: "Normal",
  Lớn: "Large",
  "Rất lớn": "Largest",
  "Mặc định, rõ nét, đủ dấu tiếng Việt": "Default, clear, full Vietnamese",
  "Hiện đại, chuyên cho giao diện": "Modern, made for interfaces",
  "Thiết kế riêng cho tiếng Việt": "Designed for Vietnamese",
  "Quen thuộc, gọn gàng": "Familiar and compact",
  "Thân thiện, dễ đọc đoạn dài": "Friendly, easy for long text",
  "Hẹp, hiển thị được nhiều chữ": "Narrow, fits more text",
  "Kỹ thuật, nghiêm túc": "Technical and serious",
  "Hình học, hiện đại": "Geometric and modern",
  "Mềm mại, nhiều cá tính": "Soft, with character",
  "Bo tròn, gần gũi": "Rounded and friendly",
  "Rộng, nổi bật tiêu đề": "Wide, strong headings",
  "Giãn rộng, giảm mỏi mắt": "Open, easier on the eyes",
  "Phông của thiết bị": "System font",
  "Dùng phông hệ điều hành, tải nhanh nhất":
    "Uses the operating system font, loads fastest",
  "Hình dạng, cách thu gọn và vị trí của thanh menu bên cạnh màn hình làm việc.":
    "Shape, collapse behavior, and side of the sidebar.",
  Kiểu: "Style",
  "Kiểu thanh menu": "Sidebar style",
  "Mặc định": "Default",
  "Hệ thống Agent": "Agent system",
  "A.I Agent": "AI agent",
  "Chuyển hệ thống": "Switch workspace",
  "Mã màu: {label}": "Color code: {label}",
  "Xanh dương": "Blue",
  "Xanh da trời": "Sky",
  "Xanh ngọc": "Teal",
  "Xanh lá": "Green",
  "Vàng chanh": "Yellow",
  Cam: "Orange",
  Đỏ: "Red",
  Hồng: "Pink",
  Tím: "Purple",
  Chàm: "Indigo",
  Nâu: "Brown",
  "Than chì": "Slate",
  "Đang trong cuộc gọi {timer}": "On a call {timer}",
  "Có cuộc gọi đến": "Incoming call",
  "Đang gọi ra": "Calling",
  "Ẩn bàn phím gọi": "Hide the dial pad",
  "Mở bàn phím gọi": "Open the dial pad",
  "(chưa kết nối tổng đài)": "(phone system not connected)",
  "Bấm để hiện lại webphone": "Click to show the phone again",
  "và thông tin cuộc gọi": "and the call details",
  "Có đường kẻ phân cách": "Divider line",
  Nổi: "Floating",
  "Bo góc, có viền và bóng": "Rounded, border, shadow",
  "Liền khối": "Inset",
  "Không viền, liền với nền": "Flush with the page",
  "Cách thu gọn": "Collapse",
  "Cách thu gọn thanh menu": "How the sidebar collapses",
  "Thu về biểu tượng": "Icons only",
  "Còn lại cột biểu tượng": "Icon rail stays",
  "Trượt ra ngoài": "Slide away",
  "Ẩn hẳn khi thu gọn": "Hides when collapsed",
  "Luôn hiện": "Always on",
  "Không thu gọn được": "Cannot collapse",
  "Vị trí": "Side",
  "Vị trí thanh menu": "Sidebar side",
  "Bên trái": "Left",
  "Bên phải": "Right",
  "Thay đổi được áp dụng ngay và lưu trên trình duyệt này.":
    "Changes apply immediately and stay on this browser.",
  "Khôi phục mặc định": "Restore defaults",
  "Đã khôi phục giao diện mặc định": "Appearance restored to defaults",
  "Xem trước giao diện": "Appearance preview",
  "Xem trước trực tiếp": "Live preview",
  "Mọi thay đổi hiện ngay tại đây": "Every change shows up here",
  "Cài đặt": "Settings",
  "Hội thoại hôm nay": "Today's chats",
  "Tạo ticket": "New ticket",
  "Đang mở": "Open",
  "Chờ xử lý": "Waiting",
  "Theo giờ": "By hour",
  "Gói cước 5G còn ưu đãi không ạ?": "Is the 5G plan still on offer?",
  "Dạ còn ạ, em gửi anh chi tiết nhé.": "Yes, I'll send the details.",
  "Nhập tin nhắn...": "Write a message...",
  Gửi: "Send",
  Mới: "New",
  "Đang xử lý": "In progress",
  Chờ: "Waiting",
  "Quá hạn": "Overdue",
  "Tự động phân công": "Auto-assign",
  Hủy: "Cancel",
  "Nhập màu tùy chỉnh": "Import custom colors",
  "Dán CSS bảng màu vào đây, gồm khối": "Paste palette CSS here, including a",
  "(chế độ sáng) và": "(light) and",
  "(chế độ tối), với các biến như": "(dark), with variables such as",
  "Bảng màu sẽ tự đổi theo chế độ sáng hoặc tối.":
    "The palette follows light or dark mode.",
  "Không tìm thấy biến màu nào trong khối :root hoặc .dark.":
    "No color variables were found in a :root or .dark block.",
  "Không có biến màu hợp lệ nào để áp dụng.":
    "No valid color variables to apply.",
  "Không đọc được CSS này. Kiểm tra lại nội dung đã dán.":
    "This CSS could not be read. Check what you pasted.",
  "Áp dụng màu": "Apply colors",

  // Phím tắt
  "Thao tác nhanh bằng bàn phím, chạy đúng trên cả Windows và macOS.":
    "Keyboard actions that work on both Windows and macOS.",
  "Bàn phím của bạn": "Your keyboard",
  "Quyết định phím bổ trợ và cách hiện phím trong toàn bộ sản phẩm. Lưu trên trình duyệt này, nên mỗi máy chọn riêng được.":
    "Which modifier keys to use, and how shortcuts are shown. Saved on this browser, so each computer can differ.",
  "Tự nhận": "Detect",
  "Theo máy đang dùng": "Follow this computer",
  "Windows, Linux": "Windows, Linux",
  "Phím Ctrl, Alt": "Ctrl and Alt",
  macOS: "macOS",
  "Phím ⌘ Command, ⌥ Option": "⌘ Command and ⌥ Option",
  "Máy này: {name}": "This computer: {name}",
  "Windows hoặc Linux": "Windows or Linux",
  "Xem phím tắt": "View shortcuts",
  "Đang dùng ⌘ Command. Nếu bạn cắm bàn phím Windows vào Mac, phím Win đóng vai ⌘.":
    "Using ⌘ Command. On a Windows keyboard plugged into a Mac, the Win key acts as ⌘.",
  "Đang dùng Ctrl. Nếu bạn dùng Mac qua máy ảo hoặc điều khiển từ xa sang Windows, chọn Windows.":
    "Using Ctrl. If you use a Mac through a virtual machine or remote Windows, choose Windows.",
  "Bấm vào đây rồi bấm một tổ hợp phím": "Click here, then press a shortcut",
  "Ô bấm thử phím tắt": "Shortcut try-out field",
  "Bạn vừa bấm": "You pressed",
  "Phím đọc theo vị trí trên bàn phím nên vẫn đúng khi đang bật bộ gõ tiếng Việt.":
    "Keys follow their place on the keyboard, so they stay correct with a Vietnamese input method.",
  "Bật hoặc tắt": "On or off",
  "Phím của trình duyệt (tải lại trang, sao chép, dán…) không bị ảnh hưởng.":
    "Browser shortcuts (reload, copy, paste) are left alone.",
  "Dùng phím tắt": "Use shortcuts",
  "Tắt thì mọi phím tắt của sản phẩm ngừng chạy.":
    "Turning this off stops every product shortcut.",
  "Phím tắt một phím": "Single-key shortcuts",
  "Các phím như J, K, R, E, Shift N hay G rồi D. Tắt nếu bạn hay bấm nhầm hoặc dùng trình đọc màn hình; các tổ hợp có {mod} vẫn chạy.":
    "Keys such as J, K, R, E, Shift N, or G then D. Turn off if you hit them by mistake or use a screen reader. Shortcuts with {mod} still work.",
  "Danh sách phím tắt": "Shortcut list",
  "Mục Đi tới chỉ có trang bạn được vào. Mở nhanh danh sách này ở bất kỳ đâu bằng phím ?.":
    "Go to only lists pages you can open. Press ? anywhere to open this list.",
  "Tìm phím tắt": "Find a shortcut",
  "Tìm phím tắt, vd. ticket, gửi, menu":
    "Find a shortcut, e.g. ticket, send, menu",
  "Đang hiện phím cho {platform}.": "Showing keys for {platform}.",
  " Phím tắt đang tắt trong cài đặt.": " Shortcuts are turned off in settings.",
  "Phím tắt một phím không chạy khi đang gõ trong ô nhập. Bấm Esc để rời ô.":
    "Single-key shortcuts do not run while you are typing. Press Esc to leave the field.",
  "Cài đặt phím tắt": "Shortcut settings",
  "Không có phím tắt nào khớp.": "No shortcut matches.",
  "Bấm tiếp một phím để đi tới (Esc để hủy)":
    "Press another key to go (Esc to cancel)",
  "Bật/tắt thanh menu": "Toggle sidebar",
  hoặc: "or",
  Chung: "General",
  "Đi tới": "Go to",
  "Bấm G, thả ra, rồi bấm phím thứ hai":
    "Press G, release, then the second key",
  "Trên màn Trò chuyện": "On the Chats screen",
  "Trên màn danh sách ticket": "On the ticket list",
  "Khi đang soạn": "While writing",
  "Tìm kiếm mọi thứ": "Search everything",
  "Ẩn hoặc hiện thanh menu": "Hide or show the sidebar",
  "Mở hoặc ẩn bàn phím gọi": "Show or hide the dial pad",
  "Mở thông báo": "Open notifications",
  "Đổi giao diện sáng hoặc tối": "Switch light or dark",
  "Đổi giao diện sáng tối": "Switch light or dark",
  "Hội thoại kế tiếp": "Next conversation",
  "Hội thoại trước": "Previous conversation",
  "Trả lời (đưa con trỏ vào ô soạn)": "Reply (move the cursor to the composer)",
  "Đánh dấu đã xử lý": "Mark resolved",
  "Gửi tin nhắn": "Send the message",
  "Xuống dòng": "New line",
  "Lưu ghi chú, gửi bình luận ticket": "Save a note or send a ticket comment",
  "Rời ô đang gõ để dùng phím tắt một phím":
    "Leave the field to use single-key shortcuts",

  // Màn Hôm nay
  "Hôm nay": "Today",
  "Hoạt động": "Activity",
  "Hội thoại đang hoạt động và các chỉ số chính theo khoảng thời gian.":
    "Active conversations and the main numbers for the selected period.",
  "Chọn khoảng thời gian": "Choose a period",
  "Đang tải việc hôm nay": "Loading today's work",
  "Chưa tải được việc hôm nay": "Couldn't load today's work",
  "Kiểm tra kết nối rồi thử lại. Dữ liệu vẫn an toàn.":
    "Check the connection and try again. Your data is safe.",
  "Thử lại": "Try again",
  "Cả đội hôm nay": "The team today",
  "Xin chào {name}, hôm nay bạn cần làm":
    "Hello {name}, here's what to do today",
  "Hôm nay bạn cần làm": "Here's what to do today",
  "Không còn việc nào cần xử lý lúc này.": "Nothing left to handle right now.",
  "Cả đội không còn việc nào cần xử lý lúc này.":
    "The team has nothing left to handle right now.",
  "Có {total} việc cần xử lý: {list}.": "{total} to handle: {list}.",
  "Cả đội có {total} việc cần xử lý: {list}.":
    "The team has {total} to handle: {list}.",
  "{n} khách đang chờ": "{n} customer waiting",
  "{n} khách đang chờ, nhiều": "{n} customers waiting",
  "{n} quá hạn": "{n} overdue",
  "{n} sắp đến hạn": "{n} due soon",
  "{n} còn lại hôm nay": "{n} left today",
  "Phạm vi xem": "Whose work to show",
  "Của tôi": "Mine",
  "Cả đội": "Whole team",
  "Làm mới ngay": "Refresh now",
  "Cập nhật {time}": "Updated {time}",
  "công việc": "tasks",
  "cuộc gọi": "calls",
  "hội thoại": "conversations",
  ticket: "tickets",
  lead: "leads",
  "Chưa tải được {list}, số liệu bên dưới có thể thiếu.":
    "Couldn't load {list}. The numbers below may be incomplete.",
  "Tổng hợp trong ngày": "Today's summary",
  "Khách đang chờ": "Customers waiting",
  "Hội thoại khách nhắn sau cùng mà chưa ai trả lời, và cuộc gọi nhỡ trong 48 giờ qua chưa được gọi lại.":
    "Conversations where the customer wrote last and nobody has replied, plus missed calls from the last 48 hours that have not been returned.",
  "Công việc quá hạn và ticket có hạn SLA (phản hồi hoặc xử lý) đã qua mà chưa đạt.":
    "Tasks past their due time, and tickets whose reply or resolution deadline has passed.",
  "Sắp đến hạn": "Due soon",
  "Trong 2 giờ tới: công việc đến hạn, ticket sắp trễ SLA, và lead mới trong 30 phút đầu (liên hệ càng sớm càng dễ chốt).":
    "In the next 2 hours: tasks coming due, tickets close to an SLA miss, and leads from the last 30 minutes.",
  "Còn lại hôm nay": "Left today",
  "Phần còn lại của hôm nay: công việc có hạn trong ngày, ticket mới giao chưa phản hồi hoặc ưu tiên cao, lead mới chưa liên hệ.":
    "The rest of today: tasks due today, newly assigned tickets with no reply or high priority, and new leads not yet contacted.",
  "Cách tính: {label}": "How this is counted: {label}",
  "{n} hội thoại": "{n} chats",
  "{n} cuộc gọi nhỡ": "{n} missed calls",
  "{n} công việc": "{n} tasks",
  "{n} ticket": "{n} tickets",
  "{n} lead mới": "{n} new leads",
  "{n} lead": "{n} leads",
  "Không có khách nào đang chờ": "No customers waiting",
  "Không có": "None",
  Lead: "Leads",
  "Việc cần xử lý": "To handle",
  "Xếp theo độ gấp: khách đang chờ, quá hạn, sắp đến hạn, rồi phần còn lại của hôm nay.":
    "Ordered by urgency: customers waiting, overdue, due soon, then the rest of today.",
  "Bỏ lọc": "Clear filter",
  "Lọc theo loại": "Filter by type",
  "Tất cả": "All",
  "Không có việc nào khớp bộ lọc.": "Nothing matches this filter.",
  "Hiện thêm {n} việc": "Show {n} more",
  "Đang hiện {shown} việc gấp nhất trong {total}.":
    "Showing the {shown} most urgent of {total}.",
  Gấp: "Urgent",
  "Gọi lại": "Call back",
  "Gửi báo giá": "Send a quote",
  "Hẹn lịch": "Book a time",
  "Gọi tư vấn": "Consultation call",
  "Chăm sóc lại": "Follow up",
  Khác: "Other",
  "Chưa giao": "Unassigned",
  "Nhận việc": "Take it",
  Gọi: "Call",
  "Gọi {phone}": "Call {phone}",
  "Tổng đài chưa sẵn sàng": "Phone system is not ready",
  Xong: "Done",
  Hoãn: "Snooze",
  "Hoãn việc": "Snooze this task",
  "Thêm 1 giờ": "Add 1 hour",
  "Thêm 3 giờ": "Add 3 hours",
  "Sáng mai (9:00)": "Tomorrow morning (9:00)",
  "Thứ Hai tuần sau (9:00)": "Next Monday (9:00)",
  "Chọn thời gian khác…": "Choose another time…",
  "1 giờ nữa": "in 1 hour",
  "3 giờ nữa": "in 3 hours",
  "9:00 sáng mai": "9:00 tomorrow",
  "9:00 thứ Hai": "9:00 Monday",
  "Đã xong việc": "Marked done",
  "Hoàn tác": "Undo",
  "Đã hoãn tới {when}": "Snoozed until {when}",
  "Đã nhận việc": "You took this task",
  "Lịch sử": "History",
  Mở: "Open",
  "Trả lời": "Reply",
  "Tài khoản chưa được cấp quyền xem việc nào":
    "This account can't see any work yet",
  "Liên hệ quản trị viên để được cấp quyền xem công việc, ticket hoặc hội thoại.":
    "Ask an admin for access to tasks, tickets, or conversations.",
  "Không còn việc nào cần xử lý lúc này": "Nothing left to handle right now",
  "Khi có khách chờ, việc đến hạn hay lead mới, chúng sẽ hiện ở đây.":
    "When a customer is waiting, something comes due, or a new lead arrives, it shows up here.",
  "Ngày mai có {n} việc đến hạn.": "{n} due tomorrow.",
  "{n} việc đến hạn trong 7 ngày tới.": "{n} due in the next 7 days.",
  "{n} việc đang mở chưa đặt hạn.": "{n} open items have no due date.",
  "Tiến độ hôm nay": "Today's progress",
  "Cách tính: tiến độ hôm nay": "How today's progress is counted",
  "Số công việc và ticket đã xong hôm nay trên tổng việc phải xong trong ngày (đã xong cộng với việc quá hạn, sắp đến hạn và còn lại hôm nay). Hội thoại và cuộc gọi chờ không có mốc “xong” rõ ràng nên không tính vào.":
    "Tasks and tickets finished today, out of everything that should be finished today (done, plus overdue, due soon, and left today). Waiting chats and calls have no clear “done”, so they are left out.",
  "Chưa có công việc hoặc ticket nào cần xong hôm nay.":
    "No tasks or tickets need to be finished today.",
  "/ {total} việc": "/ {total}",
  "Tiến độ hôm nay (thanh)": "Today's progress",
  "Đã xong hết việc trong ngày.": "Everything due today is done.",
  "Còn {n} việc cần xong.": "{n} left to finish.",
  " (đã xong)": " (done)",
  " (quá hạn)": " (overdue)",
  "Lịch hôm nay": "Today's schedule",
  "Xem lịch": "Open calendar",
  "Hôm nay chưa có việc hay hạn ticket nào đặt giờ.":
    "Nothing is scheduled for a time today.",
  "Bây giờ {time}": "Now {time}",
  "Bây giờ": "Now",
  "7 ngày tới": "Next 7 days",
  "Cách tính: 7 ngày tới": "How the next 7 days are counted",
  "Số công việc đang mở và ticket có hạn xử lý rơi vào từng ngày, để thấy ngày nào dồn việc và dời bớt. Việc quá hạn không nằm ở đây vì đã có ở mục Quá hạn.":
    "Open tasks and ticket deadlines on each day, so you can see which day is crowded. Overdue work is not here; it stays under Overdue.",
  "Chưa có việc nào đến hạn trong 7 ngày tới.":
    "Nothing is due in the next 7 days.",
  Nay: "Today",
  "không có việc nào đến hạn": "nothing due",
  "{n} hạn ticket": "{n} ticket deadlines",
  "Chưa có người nhận": "Nobody assigned",
  "Việc chưa giao cho ai. Nhận việc để khách không phải chờ.":
    "Not assigned to anyone. Take it so the customer is not left waiting.",
  "Lead mới": "New leads",
  "Chat chờ nhận": "Chats to take",
  "Khối lượng theo nhân viên": "Workload by person",
  "Công việc và ticket đang mở của từng người, xếp theo số quá hạn.":
    "Open tasks and tickets for each person, ordered by how many are overdue.",
  "Chú thích": "Legend",
  "Trong hạn": "On time",
  "Chưa ai đang giữ việc nào.": "Nobody is holding any work.",
  "{n} việc": "{n} items",
  "{name}: {total} việc đang mở, {overdue} quá hạn":
    "{name}: {total} open, {overdue} overdue",
  "Bắt đầu với OMNI HUB ({done}/{total})":
    "Get started with OMNI HUB ({done}/{total})",
  "Ẩn hướng dẫn": "Hide the guide",
  "Kết nối kênh chat": "Connect a chat channel",
  "Thêm nhân viên": "Add a teammate",
  "Tạo AI Agent": "Create an AI agent",
  "Thêm khách hàng": "Add a customer",
  "Tạo ticket đầu tiên": "Create the first ticket",

  // Tab Hoạt động
  "Đang tải báo cáo…": "Loading the report…",
  "Không tải được báo cáo": "Couldn't load the report",
  "Vui lòng thử lại sau.": "Please try again later.",
  "Chưa có dữ liệu overview": "No overview data yet",
  "API không trả về summary cho khoảng thời gian đã chọn.":
    "The API returned no summary for the selected period.",
  "Tin nhắn đến": "Incoming",
  "Tin nhắn đi": "Outgoing",
  "Đã giải quyết": "Resolved",
  "tin nhắn": "messages",
  "RTT là thời gian phản hồi đầu tiên trung bình kể từ khi khách gửi tin nhắn đến lúc nhận được phản hồi đầu tiên.":
    "RTT is the average time from the customer's message to the first reply.",
  "ATTD là thời gian xử lý trung bình từ lúc hội thoại được tạo đến khi được đánh dấu đã giải quyết.":
    "ATTD is the average time from when a conversation opens until it is marked resolved.",
  "Tổng {n} hội thoại đang hoạt động": "{n} conversations active now",
  "Không có hội thoại realtime.": "No live conversations.",
  "Biểu đồ phân bố hội thoại realtime": "Live conversation chart",
  "Chưa xử lý": "Unattended",
  "Chưa gán": "Unassigned",
  "Đang chờ": "Pending",
  "Kỳ trước": "Previous period",
  "Giải thích {label}": "Explain {label}",
  "Chỉ số tổng quan": "Overview metrics",

  // Chọn khoảng ngày
  "Hôm qua": "Yesterday",
  "7 ngày qua": "Last 7 days",
  "14 ngày qua": "Last 14 days",
  "30 ngày qua": "Last 30 days",
  "Tuần này": "This week",
  "Tháng này": "This month",
  "3 tháng qua": "Last 3 months",
  "6 tháng qua": "Last 6 months",
  "Năm qua": "Last year",
  "Khoảng thời gian": "Time range",
  "Hoặc nhập số lần lượt: ngày → tháng → năm":
    "Or type the numbers in order: day, month, year",
  "Ngày bắt đầu": "Start date",
  "Ngày kết thúc": "End date",
  "Ngày không hợp lệ": "Invalid date",
  "Giờ bắt đầu": "Start time",
  "Giờ kết thúc": "End time",
  Xóa: "Delete",
  "Xóa khoảng ngày": "Clear",
  "Áp dụng": "Apply",
  Cao: "High",
  giây: "sec",
  "Hiện tại, không theo kỳ": "Right now, not for the selected period",
  "Không thể tải dữ liệu biểu đồ.": "Could not load the chart.",
  "so với kỳ trước": "vs previous period",
  "{rate} chuyển nhân viên": "{rate} handed to an agent",
  "{value} phút": "{value} min",
  "{customers} hồ sơ / {groups} nhóm": "{customers} records / {groups} groups",
  "Mục tiêu từ {v0}": "Target from {v0}",
  ", {n} lỗi": ", {n} failed",
  "Phụ trách: {name}": "Owner: {name}",
  "tạo {when}": "created {when}",
  "{date}, lúc {time}": "{date}, at {time}",
  "trao đổi {when}": "last contact {when}",
  "chưa từng trao đổi": "no contact yet",
  "nhắc trước {days} ngày": "remind {days} days ahead",
  "Đàm thoại {duration}": "Talk time {duration}",
  "Nhân viên: {name}": "Agent: {name}",
  "Hotline {hotline}": "Hotline {hotline}",
  " (tạm dừng)": " (paused)",
  "{label} tăng {size}": "{label} up {size}",
  "{label} giảm {size}": "{label} down {size}",
  "{n} điểm": "{n} points",
  "{n} sao": "{n} stars",
  "{count} {label}": "{count} {label}",
  Xem: "View",
  "Đã gửi {n} yêu cầu": "Sent {n} requests",
  "bỏ qua {n} số đã có yêu cầu hoặc đã đồng ý":
    "skipped {n} numbers that already have a request or consent",
  "{n} số sai": "{n} invalid numbers",
  "Gửi {when}": "Sent {when}",
  "phản hồi {when}": "replied {when}",
  "còn {n} ngày gọi được": "{n} days left to call",
  "chờ tới {when}": "waiting until {when}",
  "đã gọi {when}": "called {when}",
  ", lỗi {n}": ", {n} failed",
  "{field} không được để trống": "{field} is required",
  "Tìm kiếm...": "Search...",
  "Chọn giá trị bất kỳ": "Any value",
  "Chọn độ ưu tiên": "Choose a priority",
  "Danh mục": "Category",
  "Đang phát triển": "In development",
  "Đang trong giai đoạn phát triển, dữ liệu được dùng là dữ liệu mẫu":
    "Still in development. The data shown is sample data.",
  "Tiếp tục xem": "Keep looking",
  "Hướng dẫn nhanh": "Quick guide",
  "Ví dụ": "Example",
  "Nhập giá trị rồi nhấn Enter...": "Type a value and press Enter...",
  "Chưa có dữ liệu trong khoảng này": "No data in this range",
  "Theo dõi và quản lý các trang web đã crawl cho agent":
    "Track and manage pages crawled for the agent",
  "Danh sách khách hàng": "Customer list",
  "Lead từ mọi nguồn: AI agent thu trong chat, khách điền form, nhân viên nhập, nhập file.":
    "Leads from every source: the AI agent in chat, forms, staff entry, and file import.",
  "Viết ghi chú nội bộ về khách hàng này...":
    "Write an internal note about this customer...",
  "Danh sách nhóm": "Group list",
  "Danh sách doanh nghiệp": "Company list",
  "Quản lý Template": "Manage templates",
  "Danh sách người dùng": "User list",
  "Không đổi": "No change",
  điểm: "pts",
  sao: "stars",
  phút: "min",
  giờ: "hr",
  ngày: "day",
  "Dưới 1 ngày": "Under 1 day",
  "1–3 ngày": "1–3 days",
  "1-3 ngày": "1–3 days",
  "3–7 ngày": "3–7 days",
  "3-7 ngày": "3–7 days",
  "7–14 ngày": "7–14 days",
  "7-14 ngày": "7–14 days",
  "Trên 14 ngày": "Over 14 days",
  "Từ trò chuyện": "From a conversation",
  "Từ cuộc gọi": "From a call",
  "Tạo thủ công": "Entered by hand",
  "Không dùng mẫu": "No template",
  "Mật khẩu và lớp xác thực thứ hai khi đăng nhập.":
    "Password and the second sign-in check.",
  "Thông tin cá nhân, ảnh đại diện và mật khẩu của bạn.":
    "Your personal details, photo, and password.",
  "Thông tin doanh nghiệp hiện tại của bạn.":
    "Details of your current company.",
  "Xem thông tin doanh nghiệp. Chỉnh chatbot, người phản hồi mặc định và đánh giá hội thoại khi có quyền cập nhật.":
    "View company details. Edit the chatbot, the default assignee, and conversation ratings when you have permission to update them.",
  "Ví trả trước, mẫu tin ZBS nhân viên được dùng, và cấu hình gọi ra qua Zalo OA (ZCC).":
    "Prepaid wallet, ZBS templates agents can use, and outbound calls through the Zalo OA (ZCC).",
  "Kết nối tổng đài và gán extension cho nhân viên.":
    "Connect the phone system and assign an extension to each agent.",
  "Thêm trường, sắp xếp bố cục và chọn trường dùng để tìm kiếm. Áp dụng cho tất cả khách hàng của doanh nghiệp.":
    "Add fields, arrange the layout, and choose which fields search uses. Applies to every customer in the company.",
  "Xếp lịch ai trực ca nào. Kênh dùng chế độ Ca trực chỉ giao chat cho người đang trực.":
    "Schedule who is on which shift. A channel in shift mode only assigns chats to people on duty.",
  "Trường thông tin thêm cho hội thoại và khách hàng trong kênh chat.":
    "Extra fields for conversations and customers in chat channels.",
  "Quy tắc liên hệ định kỳ, nhóm phụ trách và kiểu khách hàng của doanh nghiệp.":
    "Follow-up rules, owner groups, and how this company treats customers.",
  "Quản lý label để phân loại tin nhắn.":
    "Manage labels used to organize messages.",
  "Chọn loại thông báo bạn muốn nhận. Thay đổi được lưu ngay và áp dụng trên mọi thiết bị.":
    "Choose which notifications you want. Changes save immediately and apply on every device.",
  "Che số điện thoại, email, địa chỉ của khách trước khi gửi cho AI, điền lại khi AI trả lời.":
    "Mask customer phone numbers, emails, and addresses before they go to the AI, and fill them back in when the AI replies.",
  "Quy tắc tự chạy khi có hội thoại mới và macro một chạm cho nhân viên.":
    "Rules that run when a conversation starts, and one-tap macros for agents.",
  "Mẫu dùng chung cho nhân viên, chèn trong ô chat bằng dấu /.":
    "Shared replies agents insert in the chat box with /.",
  "Nhân sự hỗ trợ là thành viên trong nhóm hỗ trợ khách hàng của bạn, người có thể xem và trả lời tin nhắn của người dùng.":
    "Support staff belong to your customer-support team. They can view and reply to customer messages.",
  "Chọn cách chat mới đến tay nhân viên: tự nhận hoặc do quản trị viên gán.":
    "Choose how a new chat reaches an agent: they take it, or an admin assigns it.",
  "Kết nối sự kiện hội thoại với hệ thống bên ngoài.":
    "Send conversation events to an outside system.",
  "Khách của nhóm khác coi như không tồn tại (danh sách, tìm kiếm, hồ sơ). Khách chưa có nhóm ai cũng thấy để còn nhận về chăm sóc. Việc thì thấy việc của nhóm mình, của đồng đội, được giao cho mình hoặc do mình tạo. Quản trị viên luôn thấy tất cả. Chưa áp dụng cho ticket, cuộc gọi và hội thoại.":
    "Customers in other groups are hidden from the list, search, and profile. Customers with no group stay visible so someone can take them on. You see your group's tasks, your teammates' tasks, tasks assigned to you, and tasks you created. Admins always see everything. This does not cover tickets, calls, or conversations yet.",
  "Khi chia chat theo hàng đợi hoặc ca trực, chat của khách đã có nhóm phụ trách được giao cho thành viên sẵn sàng của nhóm đó trước. Nhóm không ai sẵn sàng thì giao như thường, chat không bị kẹt.":
    "When chats are assigned by queue or shift, a customer who already has an owner group goes to an available member of that group first. If nobody in the group is available, assignment continues as usual and the chat is not stuck.",
  "Chọn theo cách doanh nghiệp bán hàng. Đổi sang công ty không làm mất dữ liệu: hồ sơ hiện có trở thành đầu mối.":
    "Match how the company sells. Switching to companies does not delete data: existing profiles become contacts.",
  "Khách quá số ngày này mà chưa ai liên hệ thì hệ thống tự tạo việc trong hàng chờ của nhóm phụ trách.":
    "When nobody has contacted a customer for this many days, the system creates a task in the owner group's queue.",
  "Sinh nhật, ngày thành lập, hết hạn hợp đồng và các ngày đáng nhớ nhập trong hồ sơ khách. Tới gần ngày, hệ thống tạo việc cho nhóm phụ trách để lần liên hệ có lý do. Khách sắp có dịp thì việc định kỳ dời tới sau dịp, không liên hệ hai lần sát nhau; xong việc của dịp cũng tính là đã liên hệ.":
    "Birthdays, founding days, contract end dates, and other dates saved on the customer. As the date approaches, the system creates a task for the owner group so the contact has a reason. If an occasion is coming up, the regular task moves past it. Finishing the occasion task counts as a contact.",
  "Khách được xếp Ổn, Cần chú ý hoặc Rủi ro theo các quy tắc dưới đây, kèm lý do đọc được. Quy tắc có tag chỉ áp cho khách mang tag đó, ví dụ ngưỡng chặt hơn cho khách VIP.":
    "Customers are marked Healthy, Needs attention, or At risk by the rules below, with a reason you can read. A rule with a tag applies only to customers who have that tag, for example a tighter threshold for VIP customers.",
  "Trưởng nhóm được báo khi việc của nhóm chưa ai nhận và khi khách của nhóm đánh giá thấp. Phó nhóm nhận cùng thông báo.":
    "The group lead is notified when a group task has not been taken and when a customer in the group leaves a low rating. The deputy gets the same notice.",
  "Giới hạn theo nhóm và cách chat tự giao nhắm tới nhóm phụ trách.":
    "Group limits, and how automatic chat assignment prefers the owner group.",
  "Thời gian chờ trước khi báo trưởng nhóm, và hạn xử lý của mỗi việc chăm sóc.":
    "How long to wait before alerting the group lead, and the due date of each care task.",
  Ngày: "Day",
  Tháng: "Month",
  Năm: "Year",
};

export function translate(
  locale: Locale,
  message: string,
  vars?: Record<string, string>,
): string {
  const template =
    locale === "en" ? (EN[message] ?? EXTRA[message] ?? message) : message;
  if (!vars) return template;
  return template.replace(
    /\{(\w+)\}/g,
    (token, name: string) => vars[name] ?? token,
  );
}

/** Bản dịch bổ sung cho các màn làm việc. Khóa vẫn là câu tiếng Việt. */
export const EXTRA: Record<string, string> = WORK_EN;

let activeLocale: Locale = DEFAULT_LOCALE;

/** LocaleProvider cập nhật trước khi vẽ, để hàm ngoài component cũng dịch đúng. */
export function setActiveLocale(locale: Locale) {
  activeLocale = locale;
}

export function tr(message: string, vars?: Record<string, string>): string {
  return translate(activeLocale, message, vars);
}

export function currentLocale(): Locale {
  return activeLocale;
}

/** Đưa giá trị nội suy vào câu dịch. null và false thành chuỗi rỗng. */
export function asText(value: unknown): string {
  if (typeof value === "string") return value;
  if (value == null || typeof value === "boolean") return "";
  return String(value);
}
