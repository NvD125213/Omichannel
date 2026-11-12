// Kiểm tra khung xem trước trong iframe (tình huống thật của trình chỉnh sửa): widget báo sẵn sàng, nhận giao diện liên tục, cập nhật cấu hình kênh tại chỗ, bỏ qua nguồn lạ. Chạy: npm i --no-save jsdom@24 && node e2e/widget-preview-iframe.check.mjs
import { JSDOM } from "jsdom";
import fs from "node:fs";
const code = fs.readFileSync(new URL("../public/inbox-widgets/default.js", import.meta.url), "utf8");
const tick = (ms = 80) => new Promise((r) => setTimeout(r, ms));

const parent = new JSDOM("<!doctype html><body></body>", { url: "https://admin.example/settings", runScripts: "dangerously", pretendToBeVisual: true });
const pw = parent.window;
const ready = [];
pw.addEventListener("message", (e) => { if (e.data && e.data.type === "omni-widget-ready") ready.push(e.origin); });

const html = `<!doctype html><html><body><script>
  window.fetch = function(){ return new Promise(function(){}); };
  window.__OMNICHANNEL_CHAT_WIDGET__ = { baseUrl: "https://chat.example", websiteToken: "tok", omniApiBaseUrl: "https://api.test/api/v1", previewMode: true, debug: false };
</script><script>${code.replace(/<\/script>/gi, "<\\/script>")}</script></body></html>`;
const iframe = pw.document.createElement("iframe");
pw.document.body.appendChild(iframe);
iframe.contentDocument.open();
iframe.contentDocument.write(html);
iframe.contentDocument.close();
await tick(400);
const iw = iframe.contentWindow;
console.log("location.href trong iframe:", iw.location.href, "| location.origin:", iw.location.origin, "| window.origin:", iw.origin);
console.log("widget đã mount:", !!iw.document.getElementById("omni-default-root"));
console.log("tin 'ready' tới trình chỉnh sửa:", ready.length, ready);
iframe.contentWindow.postMessage({ type: "omni-widget-theme", theme: { launcher: { size: 72 }, colors: { primary: "#e11d48" } }, open: true }, "*");
await tick(120);
const css = iw.document.getElementById("omni-default-theme")?.textContent || "";
console.log("theme áp được:", css.includes("--ow-launcher-size:72px") && css.includes("#e11d48"));
console.log("khung mở:", iw.document.querySelector(".omni-fsel-panel")?.classList.contains("is-open"));
console.log("config có trong iframe:", !!iw.__OMNICHANNEL_CHAT_WIDGET__, "| body:", iw.document.body && iw.document.body.innerHTML.slice(0, 80));

let bad = 0;
const check = (name, ok, extra = "") => { console.log((ok ? "PASS " : "FAIL ") + name + (ok ? "" : "  " + extra)); if (!ok) bad++; };
check("widget báo sẵn sàng cho trang cha trong iframe srcdoc", ready.length === 1);
const themeCss = () => iw.document.getElementById("omni-default-theme")?.textContent || "";
// jsdom không điền source/origin cho postMessage nên dựng đúng như trình duyệt: gửi từ trang cha
const send = (theme, open) => iw.dispatchEvent(new iw.MessageEvent("message", { data: { type: "omni-widget-theme", theme, open }, origin: "https://admin.example", source: pw }));
for (const size of [50, 58, 66, 74, 80]) { send({ launcher: { size }, colors: { primary: "#e11d48" } }, true); }
await tick(60);
check("kéo thanh trượt liên tục: nhận giá trị cuối", themeCss().includes("--ow-launcher-size:80px"));
check("khung mở theo lệnh", iw.document.querySelector(".omni-fsel-panel").classList.contains("is-open"));
send({ colors: { primary: "#0f766e" } }, false);
await tick(60);
check("đổi màu và đóng khung ngay", themeCss().includes("--ow-primary:#0f766e") && !iw.document.querySelector(".omni-fsel-panel").classList.contains("is-open"));
const styleNode = iw.document.getElementById("omni-default-style");
send({ launcher: { size: 60 } });
await tick(40);
check("không dựng lại CSS gốc khi chỉ đổi giao diện", iw.document.getElementById("omni-default-style") === styleNode);
// tin nhắn từ cửa sổ khác (không phải trang cha) bị bỏ qua
const other = new JSDOM("<!doctype html><body></body>", { url: "https://admin.example/other" }).window;
iw.dispatchEvent(new iw.MessageEvent("message", { data: { type: "omni-widget-theme", theme: { colors: { primary: "#000001" } } }, origin: "https://admin.example", source: other }));
await tick(30);
check("bỏ qua tin nhắn từ nguồn lạ", !themeCss().includes("#000001"));

// Cập nhật cấu hình kênh (form) tại chỗ, không tải lại khung
const cfg = (config) => iw.dispatchEvent(new iw.MessageEvent("message", { data: { type: "omni-widget-config", config }, origin: "https://admin.example", source: pw }));
const doc = iw.document;
const rootBefore = doc.getElementById("omni-default-root");
cfg({ assistantName: "Tư vấn Acme", logoUrl: "https://cdn.example.com/logo.png", primaryColor: "#7c3aed", welcomeTagline: "Chào mừng bạn đến Acme", greetingMessage: "Xin chào" });
await tick(60);
check("đổi tên trợ lý ngay", doc.querySelector(".omni-fsel-title").textContent === "Tư vấn Acme");
check("đổi ảnh đại diện ngay", doc.querySelector(".omni-fsel-logo")?.getAttribute("src") === "https://cdn.example.com/logo.png");
check("đổi màu chủ đạo ngay", themeCss().includes("--ow-primary:#7c3aed"));
check("hiện lời chào mới", doc.querySelector(".omni-fsel-bubble").textContent === "Chào mừng bạn đến Acme" && !doc.querySelector(".omni-fsel-message-block").classList.contains("is-hidden"));
check("không dựng lại khung (cùng một phần tử gốc)", doc.getElementById("omni-default-root") === rootBefore);
cfg({ logoUrl: "" });
await tick(40);
check("bỏ ảnh thì quay về chữ cái đầu", !doc.querySelector(".omni-fsel-logo") && doc.querySelector(".omni-fsel-initial").textContent === "T");
cfg({ primaryColor: "red;}body{display:none" });
await tick(30);
check("từ chối màu độc hại trong cấu hình", themeCss().includes("--ow-primary:#7c3aed"));
send({ launcher: { shape: "pill", label: "Chat" } }, undefined);
await tick(40);
check("giao diện đã lưu vẫn áp sau khi đổi cấu hình", !!doc.querySelector(".omni-fsel-launcher-label") && themeCss().includes("--ow-primary:#7c3aed"));

console.log(bad ? bad + " lỗi" : "Tất cả đạt");
process.exit(bad ? 1 : 0);
