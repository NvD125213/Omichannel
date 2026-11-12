// Kiểm tra bộ máy giao diện (lib/appearance/theme-engine.ts): bảng màu, màu chủ đạo, ghi đè, dữ liệu xấu.
// Chạy: npx tsx e2e/appearance-engine.check.ts
import {
  BRAND_SWATCHES,
  DEFAULT_APPEARANCE,
  GLOBAL_THEME_DEFAULTS,
  PALETTES,
  buildThemeCss,
  buildThemeVars,
  contrastRatio,
  isSafeThemeVar,
  mixHex,
  normalizeHex,
  resolveTokenHex,
  sanitizeAppearance,
  sanitizeImportedTheme,
  type AppearanceState,
  type ColorResolver,
} from "@/lib/appearance/theme-engine";

import fs from "node:fs";

let failures = 0;
const check = (ok: boolean, name: string) => {
  console.log((ok ? "PASS " : "FAIL ") + name);
  if (!ok) failures++;
};

// Không có canvas ngoài trình duyệt nên chỉ đọc được mã hex; các bảng màu dùng để thử đều là hex.
const hexOnly: ColorResolver = (value) => normalizeHex(value);

// 0. Bảng giá trị mặc định trong engine phải khớp :root và .dark của app/globals.css (chép tay nên dễ lệch)
{
  const css = fs.readFileSync(
    new URL("../app/globals.css", import.meta.url),
    "utf8",
  );
  const read = (selector: string): Record<string, string> => {
    const block =
      css.match(new RegExp(`\\n${selector}\\s*\\{([^}]+)\\}`))?.[1] ?? "";
    return Object.fromEntries(
      [...block.matchAll(/--([a-z0-9-]+):\s*([^;]+);/g)].map((m) => [
        m[1],
        m[2].trim(),
      ]),
    );
  };
  for (const [mode, selector] of [
    ["light", ":root"],
    ["dark", "\\.dark"],
  ] as const) {
    const fromCss = read(selector);
    const mismatch = Object.entries(fromCss).filter(
      ([k, v]) => GLOBAL_THEME_DEFAULTS[mode][k] !== v,
    );
    if (mismatch.length) console.log("  lệch:", mode, JSON.stringify(mismatch));
    check(
      Object.keys(fromCss).length > 20 && mismatch.length === 0,
      `mặc định ${mode} khớp globals.css`,
    );
  }
}

// 1. Mọi bảng màu, mọi chế độ có đủ thành phần và không còn biến phông
{
  const required = [
    "background",
    "foreground",
    "primary",
    "primary-foreground",
    "sidebar",
    "sidebar-foreground",
    "border",
    "chart-1",
    "radius",
    "background-image",
    "sidebar-bg-image",
  ];
  let ok = true;
  for (const palette of PALETTES) {
    for (const mode of ["light", "dark"] as const) {
      const vars = buildThemeVars(
        { ...DEFAULT_APPEARANCE, preset: palette.value },
        mode,
        hexOnly,
      );
      if (
        required.some((k) => !(k in vars)) ||
        Object.keys(vars).some((k) => k.startsWith("font-"))
      ) {
        ok = false;
        console.log("  thiếu/thừa ở", palette.value, mode);
      }
    }
  }
  check(ok, "mọi bảng màu đủ thành phần, không có font-*");
}

// 2. Màu chủ đạo: chữ trên nút, chữ trên màu nhấn, chữ trên thanh menu đều đọc được
{
  let ok = true;
  for (const swatch of BRAND_SWATCHES) {
    for (const mode of ["light", "dark"] as const) {
      const state: AppearanceState = {
        ...DEFAULT_APPEARANCE,
        brand: swatch.value,
        sidebarStyle: "brand",
        pageBackground: "brand",
      };
      const v = buildThemeVars(state, mode, hexOnly);
      const bg = normalizeHex(v.background) as string;
      const problems: string[] = [];
      if (contrastRatio(v.primary, v["primary-foreground"]) < 4.5)
        problems.push("chữ trên màu chủ đạo");
      if (
        contrastRatio(
          normalizeHex(v["accent-foreground"]) as string,
          normalizeHex(v.accent) as string,
        ) < 4.4
      )
        problems.push("chữ trên màu nhấn");
      if (mode === "dark" && contrastRatio(v.primary, bg) < 2.9)
        problems.push("màu chủ đạo chìm trên nền tối");
      const stops = [...v["sidebar-bg-image"].matchAll(/#[0-9a-f]{6}/gi)].map(
        (m) => m[0],
      );
      if (stops.length !== 4) problems.push("gradient thanh menu");
      if (stops.some((s) => contrastRatio(s, "#ffffff") < 4))
        problems.push("chữ trắng trên thanh menu");
      if (
        !/^linear-gradient\(180deg, #[0-9a-f]{6} 0%, #[0-9a-f]{6} 45%, #[0-9a-f]{6} 100%\)$/.test(
          v["background-image"],
        )
      )
        problems.push("nền chuyển sắc");
      if (problems.length) {
        ok = false;
        console.log(`  ${swatch.name}/${mode}: ${problems.join(", ")}`);
      }
    }
  }
  check(ok, "12 màu chủ đạo x 2 chế độ: đủ tương phản");
}

// 3. Ghi đè đi kèm và không rò giữa hai chế độ
{
  const state: AppearanceState = {
    ...DEFAULT_APPEARANCE,
    overrides: {
      light: {
        foreground: "#101010",
        card: "#fafafa",
        sidebar: "#112233",
        background: "#fff7ed",
        primary: "#ffee00",
      },
      dark: {},
    },
  };
  const light = buildThemeVars(state, "light", hexOnly);
  check(
    light["card-foreground"] === "#101010" &&
      light["popover-foreground"] === "#101010",
    "chỉnh chữ chính kéo theo chữ thẻ và hộp thoại",
  );
  check(light.popover === "#fafafa", "chỉnh màu thẻ kéo theo hộp thoại");
  check(
    light["sidebar-bg-image"] === "none" &&
      light["background-image"] === "none",
    "chỉnh màu nền đặc thì bỏ lớp chuyển sắc",
  );
  check(
    light["primary-foreground"] === "#111111" && light.ring === "#ffee00",
    "chỉnh màu chủ đạo kéo theo chữ và viền focus",
  );
  const dark = buildThemeVars(state, "dark", hexOnly);
  check(dark.primary !== "#ffee00", "chỉnh ở chế độ sáng không rò sang tối");
}

// 4. Dữ liệu người dùng dán vào được ghi thành thẻ <style> nên phải bị chặn
{
  const bad = [
    "red;}body{display:none",
    "url(http://x)",
    "a}b",
    "</style><script>",
    "expression(1)",
    "x\\y",
    "/*c*/",
    "@import 'x'",
    "a".repeat(500),
  ];
  check(
    bad.every((v) => !isSafeThemeVar("primary", v)),
    "từ chối giá trị có thể thoát khỏi khai báo hoặc gọi ra ngoài",
  );
  check(
    !isSafeThemeVar("pri mary", "red") &&
      !isSafeThemeVar("a}b", "red") &&
      !isSafeThemeVar("", "red"),
    "từ chối tên biến lạ",
  );
  const good = [
    "#fff",
    "oklch(0.5 0.2 250 / 10%)",
    "rgba(255,255,255,0.18)",
    "linear-gradient(180deg, #fff 0%, #000 100%)",
    "0.5rem",
    "hsl(0 0% 100%)",
  ];
  check(
    good.every((v) => isSafeThemeVar("x", v)),
    "nhận giá trị màu, độ dài, gradient hợp lệ",
  );
  check(
    sanitizeImportedTheme({ light: { primary: "url(x)" }, dark: {} }) === null,
    "CSS nhập vào toàn giá trị xấu thì bị bỏ hẳn",
  );
  const imported = sanitizeImportedTheme({
    light: { primary: "#fff", "bad}": "1", background: "url(x)" },
    dark: { primary: "#000" },
  });
  check(
    imported !== null && Object.keys(imported.light).join() === "primary",
    "CSS nhập vào chỉ giữ biến an toàn",
  );
  const css = buildThemeCss(
    {
      ...DEFAULT_APPEARANCE,
      imported: { light: { primary: "#abc" }, dark: {} },
    },
    hexOnly,
  );
  check(
    css.startsWith("html:root{") &&
      css.includes("\nhtml:root.dark{") &&
      !css.includes("<"),
    "CSS sinh ra có hai khối html:root và html:root.dark",
  );
}

// 5. Dữ liệu đã lưu bị hỏng thì về mặc định, dữ liệu tốt được chuẩn hóa
{
  const broken = [
    null,
    undefined,
    5,
    "x",
    [],
    { preset: 5 },
    {
      preset: "nope",
      brand: "zz",
      radius: "9px",
      sidebarStyle: "x",
      overrides: { light: { primary: "red", evil: "#fff" }, dark: 5 },
    },
  ];
  check(
    broken.every((raw) => {
      const s = sanitizeAppearance(raw);
      return (
        s.preset === "modern-minimal" &&
        s.brand === null &&
        s.radius === null &&
        s.sidebarStyle === "palette" &&
        s.pageBackground === "palette" &&
        Object.keys(s.overrides.light).length === 0
      );
    }),
    "dữ liệu lưu hỏng về mặc định",
  );
  const s = sanitizeAppearance({
    preset: "violet-bloom",
    brand: "#ABC",
    radius: "0.5rem",
    sidebarStyle: "neutral",
    pageBackground: "flat",
    overrides: { light: { background: "#FFF", evil: "#fff", primary: "red" } },
  });
  check(
    s.preset === "violet-bloom" &&
      s.brand === "#aabbcc" &&
      s.radius === "0.5rem" &&
      s.sidebarStyle === "neutral" &&
      s.pageBackground === "flat" &&
      JSON.stringify(s.overrides.light) === '{"background":"#ffffff"}',
    "dữ liệu lưu tốt được giữ và chuẩn hóa",
  );
}

// 6. var() và trộn màu
{
  const vars = buildThemeVars(
    { ...DEFAULT_APPEARANCE, sidebarStyle: "neutral" },
    "light",
    hexOnly,
  );
  check(vars.sidebar === "var(--card)", "thanh menu trung tính dùng màu thẻ");
  check(
    resolveTokenHex(vars, "sidebar", hexOnly) === "#fdfdfd",
    "đọc được màu qua var(--card)",
  );
  check(mixHex("#000000", "#ffffff", 0.5) === "#808080", "trộn hai màu");
}

console.log(failures === 0 ? "\nTẤT CẢ ĐẠT" : `\n${failures} KIỂM TRA HỎNG`);
process.exit(failures === 0 ? 0 : 1);
