// Kiểm tra widget default.js (giao diện tùy chỉnh, đính kèm, chưa đọc, trạng thái trực). Chạy: npm i --no-save jsdom@24 && node e2e/widget-theme.check.mjs
import { JSDOM } from "jsdom";
import fs from "node:fs";

const code = fs.readFileSync(new URL("../public/inbox-widgets/default.js", import.meta.url), "utf8");
let failures = 0;
const check = (name, ok, extra = "") => { console.log((ok ? "PASS " : "FAIL ") + name + (ok ? "" : "  " + extra)); if (!ok) failures++; };
const tick = (ms = 30) => new Promise((r) => setTimeout(r, ms));

async function boot({ url, theme, preview = false, cached = null, hang = false }) {
  const dom = new JSDOM("<!doctype html><html><head></head><body></body></html>", { url, pretendToBeVisual: true, runScripts: "outside-only" });
  const w = dom.window;
  const calls = [];
  w.fetch = async (u) => {
    calls.push(String(u));
    if (hang && String(u).endsWith("/theme")) return new Promise(() => {});
    const body = String(u).endsWith("/theme") ? { data: { theme } } : { data: { personas: [] } };
    return { ok: true, status: 200, text: async () => JSON.stringify(body), json: async () => body };
  };
  if (cached) w.localStorage.setItem("omni_widget_theme_tok", JSON.stringify(cached));
  w.__OMNICHANNEL_CHAT_WIDGET__ = { baseUrl: "https://chat.example", websiteToken: "tok", omniApiBaseUrl: "https://api.test/api/v1", assistantName: "Hỗ trợ", previewMode: preview, debug: false };
  w.eval(code);
  await tick();
  return { w, calls };
}

const themed = {
  launcher: { shape: "pill", label: "Chat ngay", position: "left", bg: "#e11d48", size: 56, pulse: true, icon: "headset", prompt_text: "Cần tư vấn?" },
  window: { title: "Hỗ trợ Acme", subtitle: "Phản hồi trong 1 phút", header_style: "gradient", radius: 8, font: "serif" },
  colors: { primary: "#e11d48", user_bg: "#fee2e2" },
  behavior: { hide_on_paths: ["/thanh-toan/*"], show_emoji: false },
  custom_css: ".omni-fsel-title{letter-spacing:.02em}",
};

// 1. giao diện từ server áp lên widget và được cache
{
  const { w, calls } = await boot({ url: "https://customer.example/san-pham/abc", theme: themed });
  const css = w.document.getElementById("omni-default-theme")?.textContent || "";
  const root = w.document.getElementById("omni-default-root");
  check("gọi API giao diện", calls.some((u) => u === "https://api.test/api/v1/public/live-chat/tok/theme"), calls.join(","));
  check("vị trí trái", css.includes("left:20px;right:auto"), css.slice(0, 160));
  check("bong bóng khách mặc định theo màu chủ đạo", css.includes("--ow-user-bg:#fee2e2"));
  check("header gradient dùng màu chủ đạo", css.includes("--ow-header-bg:linear-gradient(135deg,#e11d48"));
  check("bo góc 8px", css.includes("--ow-radius:8px"));
  check("font serif", css.includes("--ow-font:Georgia"));
  check("tắt emoji (mọi selector đều có tiền tố gốc)", css.includes("#omni-default-root .omni-fsel-emoji-btn,#omni-default-root .omni-fsel-emoji-panel{display:none!important}"));
  check("CSS tùy chỉnh được thêm", css.includes("letter-spacing:.02em"));
  check("nút dạng pill có nhãn", root.querySelector(".omni-fsel-launcher-label")?.textContent === "Chat ngay");
  check("nút dùng icon headset", /M3 14v-2a9 9/.test(root.querySelector(".omni-fsel-launcher").innerHTML));
  check("tiêu đề và phụ đề", root.querySelector(".omni-fsel-title").textContent === "Hỗ trợ Acme" && root.querySelector(".omni-fsel-subtitle").textContent === "Phản hồi trong 1 phút");
  check("lời nhắc theo cấu hình", root.querySelector(".omni-fsel-prompt").textContent === "Cần tư vấn?");
  check("cache giao diện", !!w.localStorage.getItem("omni_widget_theme_tok"));
  check("pulse có animation", css.includes("omniDefaultPulse"));
  check("không bị ẩn ở trang thường", root.style.display !== "none");
}

// 2. trang bị loại trừ thì ẩn widget
{
  const { w } = await boot({ url: "https://customer.example/thanh-toan/buoc-2", theme: themed });
  check("ẩn ở /thanh-toan/*", w.document.getElementById("omni-default-root").style.display === "none");
}

// 3. mở lần sau dùng cache ngay, không chờ mạng
{
  const { w } = await boot({ url: "https://customer.example/", theme: null, cached: themed, hang: true });
  const css3 = w.document.getElementById("omni-default-theme").textContent;
  check("lần sau dùng cache ngay (nhãn pill, bên trái)", css3.includes("left:20px") && !!w.document.querySelector(".omni-fsel-launcher-label"));
}

// 4. chưa tùy chỉnh: giữ mặc định
{
  const { w } = await boot({ url: "https://customer.example/", theme: null });
  const root = w.document.getElementById("omni-default-root");
  const css = w.document.getElementById("omni-default-theme").textContent;
  check("mặc định: nút tròn 56px", css.includes("--ow-launcher-size:56px") && css.includes("--ow-launcher-radius:999px"));
  check("mặc định: bên phải", css.includes("right:20px;left:auto"));
  check("mặc định: tiêu đề lấy từ tên trợ lý", root.querySelector(".omni-fsel-title").textContent === "Hỗ trợ");
  check("mặc định: không có nhãn pill", !root.querySelector(".omni-fsel-launcher-label"));
}

// 5. preview: nhận theme qua postMessage, mở cửa sổ, và từ chối giá trị độc hại
{
  const { w, calls } = await boot({ url: "https://admin.example/settings", theme: null, preview: true });
  check("preview không gọi API giao diện", !calls.some((u) => u.endsWith("/theme")));
  const evil = { colors: { primary: "red;}body{display:none", agent_bg: "#111" }, launcher: { bg: "url(javascript:alert(1))", size: 70 }, window: { header_style: "solid", header_bg: "#0f766e" } };
  w.dispatchEvent(new w.MessageEvent("message", { data: { type: "omni-widget-theme", theme: evil, open: true }, origin: w.location.origin }));
  await tick();
  const css = w.document.getElementById("omni-default-theme").textContent;
  check("không chèn màu độc hại", !css.includes("body{") && !css.includes("javascript") && !css.includes("red;"), css.slice(0,300));
  check("nhận màu hợp lệ", css.includes("--ow-agent-bg:#111") && css.includes("--ow-header-bg:#0f766e") && css.includes("--ow-launcher-size:70px"));
  check("preview mở cửa sổ", w.document.querySelector(".omni-fsel-panel").classList.contains("is-open"));
  w.dispatchEvent(new w.MessageEvent("message", { data: { type: "omni-widget-theme", theme: evil, open: false }, origin: "https://evil.example" }));
  w.dispatchEvent(new w.MessageEvent("message", { data: { type: "omni-widget-theme", theme: {}, open: false }, origin: "https://evil.example" }));
  await tick();
  check("bỏ qua tin nhắn từ origin lạ", w.document.querySelector(".omni-fsel-panel").classList.contains("is-open"));
}

// 6. không ở chế độ preview thì không nghe postMessage
{
  const { w } = await boot({ url: "https://customer.example/", theme: null });
  w.dispatchEvent(new w.MessageEvent("message", { data: { type: "omni-widget-theme", theme: { colors: { primary: "#ff0000" } }, open: true }, origin: w.location.origin }));
  await tick();
  check("trang thật bỏ qua postMessage", !w.document.getElementById("omni-default-theme").textContent.includes("#ff0000"));
}

{
  const { w } = await boot({ url: "https://customer.example/", theme: themed });
  const css = w.document.getElementById("omni-default-theme").textContent;
  const unscoped = [];
  css.split("\n").forEach((line) => {
    if (line.startsWith("@") || line.startsWith("#omni-default-root") || !line.includes("{")) return;
    unscoped.push(line.slice(0, 80));
  });
  check("mọi quy tắc đều gắn tiền tố gốc (trừ CSS tùy chỉnh của khách)", unscoped.every((l) => l.startsWith(".omni-fsel-title{letter")), unscoped.join(" | "));
}
{
  const { w } = await boot({ url: "https://customer.example/", theme: null, cached: themed });
  const css = w.document.getElementById("omni-default-theme").textContent;
  check("quản trị khôi phục mặc định thì widget bỏ giao diện cũ", css.includes("right:20px") && !w.document.querySelector(".omni-fsel-launcher-label") && !w.localStorage.getItem("omni_widget_theme_tok"));
}

// 7. giao diện tối, tự động theo hệ thống
{
  const { w } = await boot({ url: "https://admin.example/", theme: { window: { appearance: "dark" } }, preview: true });
  w.dispatchEvent(new w.MessageEvent("message", { data: { type: "omni-widget-theme", theme: { window: { appearance: "dark" } } }, origin: w.location.origin }));
  await tick();
  const css = w.document.getElementById("omni-default-theme").textContent;
  check("giao diện tối", css.includes("--ow-panel:#111827") && css.includes("color-scheme:dark"));
  w.dispatchEvent(new w.MessageEvent("message", { data: { type: "omni-widget-theme", theme: { window: { appearance: "light" } } }, origin: w.location.origin }));
  await tick();
  check("quay về giao diện sáng", w.document.getElementById("omni-default-theme").textContent.includes("--ow-panel:#ffffff"));
}

// 8. trạng thái trực + ngoài giờ
{
  const { w } = await boot({ url: "https://admin.example/", theme: null, preview: true });
  const send = (data) => { w.dispatchEvent(new w.MessageEvent("message", { data: { type: "omni-widget-theme", theme: {}, ...data }, origin: w.location.origin })); return tick(); };
  const q = (s) => w.document.querySelector(s);
  await send({ availability: { working_hours_enabled: true, online: false, out_of_office_message: "Nghỉ trưa, 13h quay lại" } });
  check("ngoài giờ: banner và chấm xám", q(".omni-fsel-away").textContent === "Nghỉ trưa, 13h quay lại" && q(".omni-fsel-away").classList.contains("is-visible") && q(".omni-fsel-status-dot").classList.contains("is-away") && q(".omni-fsel-subtitle").textContent === "Ngoài giờ làm việc");
  await send({ availability: { working_hours_enabled: true, online: true, reply_time: "in_a_few_minutes" } });
  check("đang trực: chấm xanh và thời gian phản hồi", !q(".omni-fsel-away").classList.contains("is-visible") && q(".omni-fsel-status-dot").classList.contains("is-online") && q(".omni-fsel-subtitle").textContent === "Thường trả lời trong vài phút");
  await send({ availability: { working_hours_enabled: true, online: false }, theme: { behavior: { show_status: false } } });
  check("tắt hiển thị trạng thái", !q(".omni-fsel-away").classList.contains("is-visible") && q(".omni-fsel-subtitle").textContent === "");
  await send({ availability: null, theme: { window: { subtitle: "Cố vấn trực tuyến" } } });
  check("dòng phụ tự đặt ưu tiên", q(".omni-fsel-subtitle").textContent === "Cố vấn trực tuyến");
}

// 9. tin nhắn: nhóm, ngày, tệp đính kèm, chống chèn mã
{
  const { w } = await boot({ url: "https://admin.example/", theme: null, preview: true });
  const d = w.__omniWidgetDebug;
  const now = Math.floor(Date.now() / 1000);
  d.state.showQuickReplies = false;
  d.mergeMessages([
    { id: 1, content: "Hôm qua tôi hỏi", message_type: 0, created_at: now - 86400 },
    { id: 2, content: "Xin chào", message_type: 1, created_at: now - 120 },
    { id: 3, content: "Em giúp gì được ạ?", message_type: 1, created_at: now - 100 },
    { id: 4, content: "<img src=x onerror=alert(1)>", message_type: 0, created_at: now - 60 },
    { id: 5, content: "", message_type: 1, created_at: now - 30, attachments: [
      { file_type: "image", data_url: "https://cdn.example.com/a%20b.png", thumb_url: "https://cdn.example.com/t.png" },
      { file_type: "file", data_url: "https://cdn.example.com/bao-gia.pdf" },
      { file_type: "file", data_url: "javascript:alert(1)" } ] },
  ]);
  d.renderMessages();
  const html = w.document.querySelector(".omni-fsel-messages").innerHTML;
  check("có ngăn cách ngày", html.includes("Hôm qua") && html.includes("Hôm nay"));
  check("gộp tin liên tiếp cùng người gửi (chỉ một tên)", (html.match(/omni-fsel-msg-name/g) || []).length === 2, String((html.match(/omni-fsel-msg-name/g) || []).length));
  check("không chèn được HTML từ tin nhắn", !w.document.querySelector(".omni-fsel-messages img[src=x]") && html.includes("&lt;img"));
  check("hiện ảnh đính kèm", !!w.document.querySelector(".omni-fsel-att-img[src='https://cdn.example.com/t.png']"));
  check("hiện tệp đính kèm", [...w.document.querySelectorAll(".omni-fsel-att-file")].length === 1 && html.includes("bao-gia.pdf"));
  check("bỏ tệp có địa chỉ javascript:", !html.includes("javascript:"));
  check("liên kết tệp mở tab mới an toàn", w.document.querySelector(".omni-fsel-att-file").getAttribute("rel") === "noopener noreferrer");
}

// 10. tin chưa đọc khi khung đóng
{
  const { w } = await boot({ url: "https://admin.example/", theme: null, preview: true });
  const d = w.__omniWidgetDebug; const q = (s) => w.document.querySelector(s);
  const now = Math.floor(Date.now() / 1000);
  d.setOpen(false);
  d.mergeMessages([{ id: 11, content: "Chúng tôi đã có báo giá cho **bạn**", message_type: 1, created_at: now }]);
  d.render();
  check("huy hiệu chưa đọc", q(".omni-fsel-badge").textContent === "1" && q(".omni-fsel-badge").classList.contains("is-visible"));
  check("xem trước tin mới cạnh nút", q(".omni-fsel-prompt").textContent === "Chúng tôi đã có báo giá cho bạn" && q(".omni-fsel-prompt").classList.contains("is-visible"));
  d.mergeMessages([{ id: 12, content: "Tin của khách", message_type: 0, created_at: now }]);
  d.mergeMessages([{ id: 13, content: "Lịch sử cũ", message_type: 1, created_at: now - 86400 }]);
  d.render();
  check("tin của khách và lịch sử cũ không tính chưa đọc", q(".omni-fsel-badge").textContent === "1");
  d.setOpen(true);
  check("mở khung thì xóa chưa đọc", d.state.unread === 0 && !q(".omni-fsel-badge").classList.contains("is-visible"));
}

// 11. chọn tệp đính kèm: kiểm tra định dạng, dung lượng, số lượng
{
  const { w } = await boot({ url: "https://admin.example/", theme: null, preview: true });
  const d = w.__omniWidgetDebug; const q = (s) => w.document.querySelector(s);
  const file = (name, size) => ({ name, size });
  d.addPendingFiles([file("virus.exe", 100)]);
  check("từ chối .exe", d.state.pendingFiles.length === 0 && d.state.error.includes("chưa được hỗ trợ"));
  d.addPendingFiles([file("lon.pdf", 11 * 1024 * 1024)]);
  check("từ chối tệp quá 10 MB", d.state.pendingFiles.length === 0 && d.state.error.includes("10 MB"));
  d.addPendingFiles([file("anh.PNG", 2048), file("hop-dong.docx", 4096)]);
  check("nhận tệp hợp lệ và hiện chip", d.state.pendingFiles.length === 2 && w.document.querySelectorAll(".omni-fsel-chip").length === 2 && q(".omni-fsel-pending").classList.contains("has-items"));
  d.addPendingFiles([file("a.pdf", 1), file("b.pdf", 1), file("c.pdf", 1), file("d.pdf", 1)]);
  check("tối đa 5 tệp", d.state.pendingFiles.length === 5 && d.state.error.includes("Tối đa 5"));
  q(".omni-fsel-chip-x").click();
  check("bỏ một tệp khỏi danh sách", d.state.pendingFiles.length === 4);
  const hidden = await boot({ url: "https://admin.example/", theme: null, preview: true });
  hidden.w.dispatchEvent(new hidden.w.MessageEvent("message", { data: { type: "omni-widget-theme", theme: { behavior: { allow_attachments: false } } }, origin: hidden.w.location.origin }));
  await tick();
  check("tắt đính kèm thì ẩn nút kẹp giấy", hidden.w.document.querySelector(".omni-fsel-attach-btn").classList.contains("is-hidden"));
}

console.log(failures ? `\n${failures} lỗi` : "\nTất cả đạt");
process.exit(failures ? 1 : 0);
