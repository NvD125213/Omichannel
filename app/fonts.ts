import {
  Be_Vietnam_Pro,
  IBM_Plex_Sans,
  Inter,
  Lexend,
  Manrope,
  Montserrat,
  Noto_Sans,
  Nunito,
  Open_Sans,
  Plus_Jakarta_Sans,
  Roboto,
  Source_Sans_3,
} from "next/font/google";

/**
 * Các phông người dùng có thể chọn ở Cài đặt → Giao diện (danh mục: `config/app-fonts.ts`).
 *
 * Phông mặc định (Noto Sans) được nạp trước như mọi trang. Những phông còn lại để `preload: false`:
 * trình duyệt chỉ tải tệp phông khi người dùng thật sự chọn, nên không làm nặng lần mở trang đầu.
 * Phải kèm subset `vietnamese` thì chữ có dấu mới dùng đúng phông đã chọn thay vì rơi sang phông dự phòng.
 * Next yêu cầu tham số của phông là giá trị viết thẳng, nên mảng subsets lặp lại ở từng phông.
 */
const notoSans = Noto_Sans({
  variable: "--font-noto-sans",
  subsets: ["latin", "latin-ext", "vietnamese"],
  weight: ["300", "400", "500", "700"],
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin", "latin-ext", "vietnamese"],
  preload: false,
});

const beVietnamPro = Be_Vietnam_Pro({
  variable: "--font-be-vietnam-pro",
  subsets: ["latin", "latin-ext", "vietnamese"],
  weight: ["300", "400", "500", "600", "700"],
  preload: false,
});

const roboto = Roboto({
  variable: "--font-roboto",
  subsets: ["latin", "latin-ext", "vietnamese"],
  preload: false,
});

const openSans = Open_Sans({
  variable: "--font-open-sans",
  subsets: ["latin", "latin-ext", "vietnamese"],
  preload: false,
});

const sourceSans3 = Source_Sans_3({
  variable: "--font-source-sans-3",
  subsets: ["latin", "latin-ext", "vietnamese"],
  preload: false,
});

const ibmPlexSans = IBM_Plex_Sans({
  variable: "--font-ibm-plex-sans",
  subsets: ["latin", "latin-ext", "vietnamese"],
  preload: false,
});

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin", "latin-ext", "vietnamese"],
  preload: false,
});

const plusJakartaSans = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta-sans",
  subsets: ["latin", "latin-ext", "vietnamese"],
  preload: false,
});

const nunito = Nunito({
  variable: "--font-nunito",
  subsets: ["latin", "latin-ext", "vietnamese"],
  preload: false,
});

const montserrat = Montserrat({
  variable: "--font-montserrat",
  subsets: ["latin", "latin-ext", "vietnamese"],
  preload: false,
});

const lexend = Lexend({
  variable: "--font-lexend",
  subsets: ["latin", "latin-ext", "vietnamese"],
  preload: false,
});

/** Gắn vào <body> để mọi biến `--font-*` có hiệu lực. */
export const appFontVariableClassNames = [
  notoSans,
  inter,
  beVietnamPro,
  roboto,
  openSans,
  sourceSans3,
  ibmPlexSans,
  manrope,
  plusJakartaSans,
  nunito,
  montserrat,
  lexend,
]
  .map((font) => font.variable)
  .join(" ");
