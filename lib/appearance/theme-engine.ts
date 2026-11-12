import { colorThemes, tweakcnThemes } from "@/config/theme-data";
import type { ImportedTheme, ThemePreset } from "@/lib/types";

/**
 * Bộ máy tính giao diện: từ lựa chọn của người dùng (bảng màu, màu chủ đạo, kiểu thanh menu, nền,
 * độ bo góc, màu chỉnh tay) ra danh sách biến CSS cho chế độ sáng và tối.
 *
 * Toàn hàm thuần, không đụng DOM (trừ bộ đọc màu bằng canvas ở cuối tệp), nên dùng được cả ở server
 * để sinh CSS mặc định lúc render lần đầu.
 */

export type ThemeMode = "light" | "dark";

/** Khóa localStorage: trạng thái lựa chọn, và CSS đã tính sẵn để nạp ngay trước khi trang vẽ. */
export const APPEARANCE_STATE_STORAGE_KEY = "app-appearance";
export const APPEARANCE_CSS_STORAGE_KEY = "app-appearance-css";
export const APPEARANCE_STYLE_ELEMENT_ID = "app-appearance-style";

/** Cách tô màu thanh menu: theo bảng màu, theo màu chủ đạo, hoặc trắng/đen trung tính. */
export type SidebarColorStyle = "palette" | "brand" | "neutral";

/** Nền vùng nội dung: theo bảng màu, phẳng (không chuyển sắc), hoặc chuyển sắc theo màu chủ đạo. */
export type PageBackgroundStyle = "palette" | "flat" | "brand";

export interface AppearanceState {
  /** Khóa bảng màu trong PALETTES */
  preset: string;
  /** CSS người dùng dán vào; có giá trị thì thay bảng màu */
  imported: ImportedTheme | null;
  /** Màu chủ đạo (#rrggbb) ghi đè màu chính của bảng màu */
  brand: string | null;
  sidebarStyle: SidebarColorStyle;
  pageBackground: PageBackgroundStyle;
  /** Độ bo góc ghi đè (vd "0.5rem"); null = theo bảng màu */
  radius: string | null;
  /** Màu chỉnh tay từng thành phần, tách riêng cho chế độ sáng và tối */
  overrides: Record<ThemeMode, Record<string, string>>;
}

// ---------------------------------------------------------------------------------------------
// Bảng màu
// ---------------------------------------------------------------------------------------------

export interface Palette {
  value: string;
  name: string;
  preset: ThemePreset;
}

export const DEFAULT_PALETTE_KEY = "modern-minimal";

/**
 * Các bảng màu chọn được. Bộ shadcn khác ngoài "default" tham chiếu biến `--color-*` của Tailwind
 * (chỉ tồn tại khi có class dùng tới), nên bỏ ra: màu sắc đa dạng đã có ở mục "Màu chủ đạo".
 */
export const PALETTES: Palette[] = [
  ...tweakcnThemes.map((t) => ({
    value: t.value,
    name: t.name,
    preset: t.preset,
  })),
  ...colorThemes
    .filter((t) => t.value === "default")
    .map((t) => ({ value: "neutral", name: "Trung tính", preset: t.preset })),
];

export function getPalette(key: string): Palette {
  return (
    PALETTES.find((p) => p.value === key) ??
    PALETTES.find((p) => p.value === DEFAULT_PALETTE_KEY) ??
    PALETTES[0]
  );
}

/** Màu chủ đạo gợi ý (tên, mã). */
export const BRAND_SWATCHES: { name: string; value: string }[] = [
  { name: "Xanh dương", value: "#2563eb" },
  { name: "Xanh da trời", value: "#0ea5e9" },
  { name: "Xanh ngọc", value: "#0d9488" },
  { name: "Xanh lá", value: "#16a34a" },
  { name: "Vàng chanh", value: "#ca8a04" },
  { name: "Cam", value: "#ea580c" },
  { name: "Đỏ", value: "#dc2626" },
  { name: "Hồng", value: "#db2777" },
  { name: "Tím", value: "#7c3aed" },
  { name: "Chàm", value: "#4f46e5" },
  { name: "Nâu", value: "#92400e" },
  { name: "Than chì", value: "#334155" },
];

// ---------------------------------------------------------------------------------------------
// Giá trị mặc định của ứng dụng (phản chiếu :root và .dark trong app/globals.css)
// ---------------------------------------------------------------------------------------------

export const GLOBAL_THEME_DEFAULTS: Record<
  ThemeMode,
  Record<string, string>
> = {
  light: {
    radius: "0.625rem",
    background: "oklch(1 0 0)",
    foreground: "oklch(0.145 0 0)",
    card: "oklch(1 0 0)",
    "card-foreground": "oklch(0.145 0 0)",
    popover: "oklch(1 0 0)",
    "popover-foreground": "oklch(0.145 0 0)",
    primary: "oklch(0.205 0 0)",
    "primary-foreground": "oklch(0.985 0 0)",
    secondary: "oklch(0.97 0 0)",
    "secondary-foreground": "oklch(0.205 0 0)",
    muted: "oklch(0.97 0 0)",
    "muted-foreground": "oklch(0.556 0 0)",
    accent: "oklch(0.97 0 0)",
    "accent-foreground": "oklch(0.205 0 0)",
    destructive: "oklch(0.577 0.245 27.325)",
    border: "oklch(0.922 0 0)",
    input: "oklch(0.922 0 0)",
    ring: "oklch(0.708 0 0)",
    "chart-1": "oklch(0.646 0.222 41.116)",
    "chart-2": "oklch(0.6 0.118 184.704)",
    "chart-3": "oklch(0.398 0.07 227.392)",
    "chart-4": "oklch(0.828 0.189 84.429)",
    "chart-5": "oklch(0.769 0.188 70.08)",
    "badge-notification": "#1cb726",
    sidebar: "oklch(0.985 0 0)",
    "sidebar-foreground": "oklch(0.145 0 0)",
    "sidebar-primary": "oklch(0.205 0 0)",
    "sidebar-primary-foreground": "oklch(0.985 0 0)",
    "sidebar-accent": "oklch(0.97 0 0)",
    "sidebar-accent-foreground": "oklch(0.205 0 0)",
    "sidebar-border": "oklch(0.922 0 0)",
    "sidebar-ring": "oklch(0.708 0 0)",
    "background-image": "none",
    "sidebar-bg-image": "none",
  },
  dark: {
    radius: "0.625rem",
    background: "oklch(0.145 0 0)",
    foreground: "oklch(0.985 0 0)",
    card: "oklch(0.205 0 0)",
    "card-foreground": "oklch(0.985 0 0)",
    popover: "oklch(0.205 0 0)",
    "popover-foreground": "oklch(0.985 0 0)",
    primary: "oklch(0.922 0 0)",
    "primary-foreground": "oklch(0.205 0 0)",
    secondary: "oklch(0.269 0 0)",
    "secondary-foreground": "oklch(0.985 0 0)",
    muted: "oklch(0.269 0 0)",
    "muted-foreground": "oklch(0.708 0 0)",
    accent: "oklch(0.269 0 0)",
    "accent-foreground": "oklch(0.985 0 0)",
    destructive: "oklch(0.704 0.191 22.216)",
    border: "oklch(1 0 0 / 10%)",
    input: "oklch(1 0 0 / 15%)",
    ring: "oklch(0.556 0 0)",
    "chart-1": "oklch(0.488 0.243 264.376)",
    "chart-2": "oklch(0.696 0.17 162.48)",
    "chart-3": "oklch(0.769 0.188 70.08)",
    "chart-4": "oklch(0.627 0.265 303.9)",
    "chart-5": "oklch(0.645 0.246 16.439)",
    "badge-notification": "#b71c1c",
    sidebar: "oklch(0.205 0 0)",
    "sidebar-foreground": "oklch(0.985 0 0)",
    "sidebar-primary": "oklch(0.488 0.243 264.376)",
    "sidebar-primary-foreground": "oklch(0.985 0 0)",
    "sidebar-accent": "oklch(0.269 0 0)",
    "sidebar-accent-foreground": "oklch(0.985 0 0)",
    "sidebar-border": "oklch(1 0 0 / 10%)",
    "sidebar-ring": "oklch(0.556 0 0)",
    "background-image": "none",
    "sidebar-bg-image": "none",
  },
};

export const DEFAULT_APPEARANCE: AppearanceState = {
  preset: DEFAULT_PALETTE_KEY,
  imported: null,
  brand: null,
  sidebarStyle: "palette",
  pageBackground: "palette",
  radius: null,
  overrides: { light: {}, dark: {} },
};

// ---------------------------------------------------------------------------------------------
// Kiểm tra dữ liệu: CSS do người dùng dán vào sẽ được ghi thành thẻ <style>, nên phải chặt
// ---------------------------------------------------------------------------------------------

const VAR_NAME = /^[a-z0-9][a-z0-9-]{0,63}$/i;

/** Tên biến hợp lệ và giá trị không chứa thứ có thể thoát khỏi khai báo hoặc gọi ra ngoài. */
export function isSafeThemeVar(name: string, value: unknown): value is string {
  if (!VAR_NAME.test(name)) return false;
  if (typeof value !== "string") return false;
  const v = value.trim();
  if (!v || v.length > 400) return false;
  if (/[{}<>\\;@]/.test(v)) return false;
  if (/url\s*\(|expression\s*\(|javascript:|\/\*/i.test(v)) return false;
  return true;
}

function sanitizeVarMap(input: unknown): Record<string, string> {
  const out: Record<string, string> = {};
  if (typeof input !== "object" || input === null) return out;
  for (const [name, value] of Object.entries(input)) {
    if (isSafeThemeVar(name, value)) out[name] = value.trim();
  }
  return out;
}

export function sanitizeImportedTheme(input: unknown): ImportedTheme | null {
  if (typeof input !== "object" || input === null) return null;
  const { light, dark } = input as Record<string, unknown>;
  const result = { light: sanitizeVarMap(light), dark: sanitizeVarMap(dark) };
  if (
    Object.keys(result.light).length === 0 &&
    Object.keys(result.dark).length === 0
  ) {
    return null;
  }
  return result;
}

// ---------------------------------------------------------------------------------------------
// Màu: chuyển đổi và độ tương phản
// ---------------------------------------------------------------------------------------------

type RGB = [number, number, number];

/** "#abc" / "#aabbcc" / "aabbcc" -> "#aabbcc" (chữ thường), sai định dạng -> null */
export function normalizeHex(input: string): string | null {
  const m = input.trim().match(/^#?([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (!m) return null;
  let h = m[1].toLowerCase();
  if (h.length === 3) h = h.replace(/./g, (c) => c + c);
  return `#${h}`;
}

function parseHex(hex: string): RGB | null {
  const n = normalizeHex(hex);
  if (!n) return null;
  return [
    parseInt(n.slice(1, 3), 16),
    parseInt(n.slice(3, 5), 16),
    parseInt(n.slice(5, 7), 16),
  ];
}

function rgbToHex([r, g, b]: RGB): string {
  const c = (v: number) =>
    Math.max(0, Math.min(255, Math.round(v)))
      .toString(16)
      .padStart(2, "0");
  return `#${c(r)}${c(g)}${c(b)}`;
}

/** Trộn hai màu: weight = phần của `b` (0 = toàn `a`, 1 = toàn `b`). */
export function mixHex(a: string, b: string, weight: number): string {
  const ca = parseHex(a);
  const cb = parseHex(b);
  if (!ca || !cb) return a;
  return rgbToHex([
    ca[0] + (cb[0] - ca[0]) * weight,
    ca[1] + (cb[1] - ca[1]) * weight,
    ca[2] + (cb[2] - ca[2]) * weight,
  ]);
}

function luminance(hex: string): number {
  const rgb = parseHex(hex);
  if (!rgb) return 0;
  const [r, g, b] = rgb.map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(a: string, b: string): number {
  const la = luminance(a);
  const lb = luminance(b);
  const [hi, lo] = la >= lb ? [la, lb] : [lb, la];
  return (hi + 0.05) / (lo + 0.05);
}

/** Chữ trắng hoặc gần đen, tùy màu nào dễ đọc hơn trên nền `bg`. */
export function readableOn(bg: string): string {
  return contrastRatio(bg, "#ffffff") >= contrastRatio(bg, "#111111")
    ? "#ffffff"
    : "#111111";
}

/** Làm tối/sáng `color` từng bước cho tới khi đủ độ tương phản `min` với `against`. */
function ensureContrast(
  color: string,
  against: string,
  min: number,
  direction: "darken" | "lighten",
): string {
  let current = color;
  const target = direction === "darken" ? "#000000" : "#ffffff";
  for (let i = 0; i < 20 && contrastRatio(current, against) < min; i++) {
    current = mixHex(current, target, 0.08);
  }
  return current;
}

// ---------------------------------------------------------------------------------------------
// Đọc màu CSS bất kỳ (oklch, hsl, rgba...) ra #rrggbb, dùng canvas của trình duyệt
// ---------------------------------------------------------------------------------------------

/** Biến đổi một giá trị CSS thành #rrggbb; `backdrop` là màu nền để pha khi giá trị trong suốt một phần. */
export type ColorResolver = (value: string, backdrop?: string) => string | null;

let probeContext: CanvasRenderingContext2D | null | undefined;

export const cssColorToHex: ColorResolver = (value, backdrop) => {
  const direct = normalizeHex(value);
  if (direct) return direct;
  if (typeof document === "undefined") return null;

  if (probeContext === undefined) {
    probeContext =
      document
        .createElement("canvas")
        .getContext("2d", { willReadFrequently: true }) ?? null;
  }
  const ctx = probeContext;
  if (!ctx) return null;

  // Giá trị sai thì fillStyle giữ nguyên giá trị cũ; thử hai mốc khác nhau để phân biệt với màu hợp lệ
  ctx.fillStyle = "#000001";
  ctx.fillStyle = value;
  const first = ctx.fillStyle;
  ctx.fillStyle = "#000002";
  ctx.fillStyle = value;
  if (first !== ctx.fillStyle) return null;

  ctx.clearRect(0, 0, 1, 1);
  ctx.fillRect(0, 0, 1, 1);
  const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
  if (a === 0) return null;
  const solid = rgbToHex([r, g, b]);
  if (a === 255) return solid;
  // Màu bán trong suốt (viền kiểu rgba trắng 10%): pha lên nền để ra màu thực nhìn thấy
  return backdrop ? mixHex(backdrop, solid, a / 255) : solid;
};

/** Thay `var(--x)` bằng giá trị của x trong `vars` (đệ quy, giới hạn độ sâu). */
export function resolveVarRefs(
  value: string,
  vars: Record<string, string>,
  depth = 0,
): string {
  if (depth > 5) return value;
  return value.replace(
    /var\(\s*--([a-z0-9-]+)\s*(?:,[^)]*)?\)/gi,
    (whole, name: string) => {
      const target = vars[name];
      return target === undefined
        ? whole
        : resolveVarRefs(target, vars, depth + 1);
    },
  );
}

/** Màu thực (#rrggbb) của một thành phần sau khi đã tính mọi ghi đè. */
export function resolveTokenHex(
  vars: Record<string, string>,
  token: string,
  resolver: ColorResolver = cssColorToHex,
): string | null {
  const raw = vars[token];
  if (raw === undefined) return null;
  const backdrop =
    token === "background"
      ? undefined
      : (resolver(resolveVarRefs(vars.background ?? "#ffffff", vars)) ??
        undefined);
  return resolver(resolveVarRefs(raw, vars), backdrop);
}

// ---------------------------------------------------------------------------------------------
// Tính biến CSS
// ---------------------------------------------------------------------------------------------

/** Thành phần cho phép chỉnh tay, theo nhóm (dùng ở mục "Tinh chỉnh chi tiết"). */
export const TOKEN_GROUPS: {
  title: string;
  tokens: { token: string; label: string }[];
}[] = [
  {
    title: "Nền và chữ",
    tokens: [
      { token: "background", label: "Nền trang" },
      { token: "foreground", label: "Chữ chính" },
      { token: "card", label: "Thẻ, bảng và hộp thoại" },
      { token: "muted", label: "Nền phụ" },
      { token: "muted-foreground", label: "Chữ phụ" },
      { token: "border", label: "Đường viền" },
    ],
  },
  {
    title: "Điểm nhấn",
    tokens: [
      { token: "primary", label: "Màu chủ đạo (nút chính)" },
      { token: "primary-foreground", label: "Chữ trên màu chủ đạo" },
      { token: "secondary", label: "Nút phụ" },
      { token: "accent", label: "Màu khi rê chuột, được chọn" },
      { token: "destructive", label: "Cảnh báo, xóa" },
    ],
  },
  {
    title: "Thanh menu",
    tokens: [
      { token: "sidebar", label: "Nền thanh menu" },
      { token: "sidebar-foreground", label: "Chữ thanh menu" },
    ],
  },
  {
    title: "Biểu đồ",
    tokens: [
      { token: "chart-1", label: "Màu biểu đồ 1" },
      { token: "chart-2", label: "Màu biểu đồ 2" },
      { token: "chart-3", label: "Màu biểu đồ 3" },
      { token: "chart-4", label: "Màu biểu đồ 4" },
      { token: "chart-5", label: "Màu biểu đồ 5" },
    ],
  },
];

export const OVERRIDABLE_TOKENS: ReadonlySet<string> = new Set(
  TOKEN_GROUPS.flatMap((g) => g.tokens.map((t) => t.token)),
);

const fallbackBackground = (mode: ThemeMode) =>
  mode === "dark" ? "#171717" : "#ffffff";

function gradient(stops: [string, number][]): string {
  return `linear-gradient(180deg, ${stops.map(([c, p]) => `${c} ${p}%`).join(", ")})`;
}

/** Màu chủ đạo -> bộ màu nhấn (nút, viền focus, nền chọn, biểu đồ). */
function applyBrand(
  vars: Record<string, string>,
  brand: string,
  mode: ThemeMode,
  resolver: ColorResolver,
) {
  const bg =
    resolveTokenHex(vars, "background", resolver) ?? fallbackBackground(mode);
  let primary = brand;
  // Nền tối mà màu chủ đạo quá tối thì chữ và viền chìm mất, nâng sáng tới mức nhìn được
  if (mode === "dark" && contrastRatio(primary, bg) < 3) {
    primary = ensureContrast(primary, bg, 3, "lighten");
  }
  vars.primary = primary;
  vars["primary-foreground"] = readableOn(primary);
  vars.ring = primary;
  const accent = mixHex(bg, primary, mode === "dark" ? 0.24 : 0.12);
  vars.accent = accent;
  vars["accent-foreground"] = ensureContrast(
    primary,
    accent,
    4.5,
    mode === "dark" ? "lighten" : "darken",
  );
  vars["chart-1"] = primary;
}

function applySidebarStyle(
  vars: Record<string, string>,
  style: SidebarColorStyle,
  mode: ThemeMode,
  resolver: ColorResolver,
) {
  if (style === "neutral") {
    vars.sidebar = "var(--card)";
    vars["sidebar-foreground"] = "var(--foreground)";
    vars["sidebar-primary"] = "var(--primary)";
    vars["sidebar-primary-foreground"] = "var(--primary-foreground)";
    vars["sidebar-accent"] = "var(--accent)";
    vars["sidebar-accent-foreground"] = "var(--accent-foreground)";
    vars["sidebar-border"] = "var(--border)";
    vars["sidebar-ring"] = "var(--ring)";
    vars["sidebar-bg-image"] = "none";
    return;
  }
  if (style !== "brand") return;

  const primary = resolveTokenHex(vars, "primary", resolver);
  if (!primary) return;

  if (mode === "light") {
    // Chữ trắng trên nền gradient nên nền phải đủ đậm; dư một chút vì đáy gradient được làm sáng hơn
    const base = ensureContrast(primary, "#ffffff", 5.5, "darken");
    const mid = mixHex(base, "#000000", 0.12);
    vars.sidebar = mid;
    vars["sidebar-bg-image"] = gradient([
      [mixHex(base, "#000000", 0.5), 0],
      [mid, 42],
      [base, 75],
      [mixHex(base, "#ffffff", 0.18), 100],
    ]);
    vars["sidebar-primary"] = mixHex(base, "#ffffff", 0.9);
    vars["sidebar-primary-foreground"] = mixHex(base, "#000000", 0.2);
    vars["sidebar-accent"] = "rgba(255,255,255,0.18)";
    vars["sidebar-border"] = mixHex(base, "#000000", 0.3);
    vars["sidebar-ring"] = mixHex(base, "#ffffff", 0.55);
  } else {
    const mid = mixHex(primary, "#000000", 0.78);
    vars.sidebar = mid;
    vars["sidebar-bg-image"] = gradient([
      [mixHex(primary, "#000000", 0.92), 0],
      [mixHex(primary, "#000000", 0.84), 30],
      [mixHex(primary, "#000000", 0.66), 70],
      [mixHex(primary, "#000000", 0.5), 100],
    ]);
    vars["sidebar-primary"] = primary;
    vars["sidebar-primary-foreground"] = readableOn(primary);
    vars["sidebar-accent"] = "rgba(255,255,255,0.10)";
    vars["sidebar-border"] = mixHex(primary, "#000000", 0.8);
    vars["sidebar-ring"] = primary;
  }
  vars["sidebar-foreground"] = "#ffffff";
  vars["sidebar-accent-foreground"] = "#ffffff";
}

function applyPageBackground(
  vars: Record<string, string>,
  style: PageBackgroundStyle,
  mode: ThemeMode,
  resolver: ColorResolver,
) {
  if (style === "flat") {
    vars["background-image"] = "none";
    return;
  }
  if (style !== "brand") return;
  const primary = resolveTokenHex(vars, "primary", resolver);
  if (!primary) return;
  const bg =
    resolveTokenHex(vars, "background", resolver) ?? fallbackBackground(mode);
  const tint =
    mode === "dark"
      ? ([0.06, 0.14, 0.3] as const)
      : ([0.05, 0.1, 0.18] as const);
  vars["background-image"] = gradient([
    [mixHex(bg, primary, tint[0]), 0],
    [mixHex(bg, primary, tint[1]), 45],
    [mixHex(bg, primary, tint[2]), 100],
  ]);
}

/** Danh sách biến CSS (không có tiền tố `--`) của một chế độ, đã tính hết mọi lựa chọn. */
export function buildThemeVars(
  state: AppearanceState,
  mode: ThemeMode,
  resolver: ColorResolver = cssColorToHex,
): Record<string, string> {
  const source = state.imported
    ? state.imported[mode]
    : getPalette(state.preset).preset.styles[mode];

  const vars: Record<string, string> = { ...GLOBAL_THEME_DEFAULTS[mode] };
  for (const [name, value] of Object.entries(source)) {
    // Phông chữ do mục "Phông chữ" quyết định, không để bảng màu ghi đè
    if (name.startsWith("font-")) continue;
    if (isSafeThemeVar(name, value)) vars[name] = value.trim();
  }

  if (state.brand) applyBrand(vars, state.brand, mode, resolver);
  applySidebarStyle(vars, state.sidebarStyle, mode, resolver);
  applyPageBackground(vars, state.pageBackground, mode, resolver);
  if (state.radius) vars.radius = state.radius;

  const manual = state.overrides[mode];
  for (const [token, value] of Object.entries(manual)) {
    if (OVERRIDABLE_TOKENS.has(token) && normalizeHex(value)) {
      vars[token] = normalizeHex(value) as string;
    }
  }
  // Chỉnh một màu thì các màu đi kèm phải theo, nếu không sẽ lệch nhau (chữ trắng trên nền trắng...)
  if (manual.card && !manual.popover) vars.popover = vars.card;
  if (manual.foreground) {
    vars["card-foreground"] = vars.foreground;
    vars["popover-foreground"] = vars.foreground;
  }
  if (manual.primary && !manual["primary-foreground"]) {
    vars["primary-foreground"] = readableOn(vars.primary);
  }
  if (manual.primary) vars.ring = vars.primary;
  // Màu nền đặc chỉ thấy được khi bỏ lớp chuyển sắc phủ lên trên
  if (manual.sidebar) vars["sidebar-bg-image"] = "none";
  if (manual.background) vars["background-image"] = "none";

  return vars;
}

function declarations(vars: Record<string, string>): string {
  return Object.entries(vars)
    .map(([name, value]) => `--${name}:${value}`)
    .join(";");
}

/**
 * CSS cho cả hai chế độ. Dùng `html:root` để thắng mọi luật mặc định trong globals.css bất kể
 * thứ tự nạp; chuyển sáng/tối chỉ cần đổi class `dark` trên <html>, không cần JS tính lại.
 */
export function buildThemeCss(
  state: AppearanceState,
  resolver: ColorResolver = cssColorToHex,
): string {
  return (
    `html:root{${declarations(buildThemeVars(state, "light", resolver))}}\n` +
    `html:root.dark{${declarations(buildThemeVars(state, "dark", resolver))}}`
  );
}

// ---------------------------------------------------------------------------------------------
// Đọc và kiểm tra dữ liệu đã lưu
// ---------------------------------------------------------------------------------------------

const SIDEBAR_STYLES: SidebarColorStyle[] = ["palette", "brand", "neutral"];
const PAGE_BACKGROUNDS: PageBackgroundStyle[] = ["palette", "flat", "brand"];

function sanitizeOverrides(input: unknown): Record<string, string> {
  const out: Record<string, string> = {};
  if (typeof input !== "object" || input === null) return out;
  for (const [token, value] of Object.entries(input)) {
    const hex = typeof value === "string" ? normalizeHex(value) : null;
    if (OVERRIDABLE_TOKENS.has(token) && hex) out[token] = hex;
  }
  return out;
}

/** Biến dữ liệu bất kỳ (từ localStorage) thành trạng thái hợp lệ; trường sai thì dùng mặc định. */
export function sanitizeAppearance(raw: unknown): AppearanceState {
  if (typeof raw !== "object" || raw === null) return DEFAULT_APPEARANCE;
  const data = raw as Record<string, unknown>;

  const preset =
    typeof data.preset === "string" &&
    PALETTES.some((p) => p.value === data.preset)
      ? data.preset
      : DEFAULT_PALETTE_KEY;
  const brand =
    typeof data.brand === "string" ? normalizeHex(data.brand) : null;
  const radius =
    typeof data.radius === "string" && /^\d*\.?\d+rem$/.test(data.radius)
      ? data.radius
      : null;
  const overrides = (data.overrides ?? {}) as Record<string, unknown>;

  return {
    preset,
    imported: sanitizeImportedTheme(data.imported),
    brand,
    sidebarStyle: SIDEBAR_STYLES.includes(
      data.sidebarStyle as SidebarColorStyle,
    )
      ? (data.sidebarStyle as SidebarColorStyle)
      : "palette",
    pageBackground: PAGE_BACKGROUNDS.includes(
      data.pageBackground as PageBackgroundStyle,
    )
      ? (data.pageBackground as PageBackgroundStyle)
      : "palette",
    radius,
    overrides: {
      light: sanitizeOverrides(overrides.light),
      dark: sanitizeOverrides(overrides.dark),
    },
  };
}
