import { SocketProvider } from "@/contexts/socket-context";
import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import NextToploader from "nextjs-toploader";
import "./globals.css";
import { appFontVariableClassNames } from "./fonts";
import { AUTH_NAV_RECOVERY_INLINE_SCRIPT } from "@/constants/auth-navigation";
import { AppearanceProvider } from "@/contexts/appearance-context";
import { LocaleProvider } from "@/contexts/locale-context";
import { LOCALE_STORAGE_KEY } from "@/lib/i18n/translate";
import {
  FONT_SIZE_OPTIONS,
  FONT_SIZE_STORAGE_KEY,
  FONT_STORAGE_KEY,
  FONT_VALUES,
  LEGACY_FONT_ALIASES,
  LEGACY_FONT_STORAGE_KEY,
} from "@/config/app-fonts";
import { FontProvider } from "@/contexts/font-context";
import { AuthProvider } from "@/contexts/auth-context";
import { CGVCallSDKProvider } from "@/components/cgv-call-sdk-provider";
import { QueryProvider } from "@/components/query-provider";
import { ThemeProvider } from "@/components/theme-provider";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// Bàn phím ảo trên điện thoại làm co vùng nội dung (thay vì đè lên) để ô nhập tin nhắn không bị bàn phím che
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  interactiveWidget: "resizes-content",
};

export const metadata: Metadata = {
  title: "Hệ thống OMNI HUB",
  description: "Bảng quản trị hệ thống đa kênh OMNI HUB của CGV Telecom",
  icons: {
    icon: [{ url: "/icon.png", type: "image/png", sizes: "32x32" }],
    apple: [{ url: "/apple-icon.png", type: "image/png", sizes: "180x180" }],
  },
};

/**
 * Áp phông và cỡ chữ đã lưu trước khi trang vẽ (logic đọc giống contexts/font-context.tsx).
 * Khóa cũ `app-font` được đọc khi chưa có khóa mới, vì "inter" ngày trước là Noto Sans.
 */
const FONT_BOOT_SCRIPT = `(function(){try{
var d=document.documentElement,ls=localStorage,fonts=${JSON.stringify(FONT_VALUES)},legacy=${JSON.stringify(LEGACY_FONT_ALIASES)},sizes=${JSON.stringify(
  Object.fromEntries(FONT_SIZE_OPTIONS.map((o) => [o.value, o.percent])),
)};
var f=ls.getItem(${JSON.stringify(FONT_STORAGE_KEY)});
if(!f||fonts.indexOf(f)<0){var o=ls.getItem(${JSON.stringify(LEGACY_FONT_STORAGE_KEY)});f=o&&Object.prototype.hasOwnProperty.call(legacy,o)?legacy[o]:null}
if(f&&fonts.indexOf(f)>=0){for(var i=0;i<fonts.length;i++)d.classList.remove("font-"+fonts[i]);d.classList.add("font-"+f)}
var s=ls.getItem(${JSON.stringify(FONT_SIZE_STORAGE_KEY)});
if(s&&Object.prototype.hasOwnProperty.call(sizes,s)&&sizes[s]!==100)d.style.fontSize=sizes[s]+"%"
}catch(e){}})();`;

/** Gắn lang trước khi vẽ, cùng khóa với contexts/locale-context.tsx. */
const LOCALE_BOOT_SCRIPT = `(function(){try{var l=localStorage.getItem(${JSON.stringify(LOCALE_STORAGE_KEY)});if(l==="en"||l==="vi")document.documentElement.lang=l}catch(e){}})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi" className="font-noto-sans" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: AUTH_NAV_RECOVERY_INLINE_SCRIPT,
          }}
        />
        <script
          dangerouslySetInnerHTML={{ __html: FONT_BOOT_SCRIPT }}
        />
        <script
          dangerouslySetInnerHTML={{ __html: LOCALE_BOOT_SCRIPT }}
        />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} ${appFontVariableClassNames} antialiased`}
      >
        <LocaleProvider>
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <TooltipProvider delayDuration={0}>
            <FontProvider>
              <AppearanceProvider>
                <NextToploader
                  color="var(--primary)"
                  showSpinner={false}
                  showForHashAnchor={false}
                />
                <QueryProvider>
                  <AuthProvider>
                    <SocketProvider>
                      {/* Mount 1 lần ở root — không unmount khi chuyển
                          (dashboard) ↔ (chatbot), tránh destroy/recreate
                          SDK làm vỡ widget. Provider trong 2 layout con
                          tự pass-through nhờ guard context. */}
                      <CGVCallSDKProvider>
                        {children}
                        <Toaster richColors />
                      </CGVCallSDKProvider>
                    </SocketProvider>
                  </AuthProvider>
                </QueryProvider>
              </AppearanceProvider>
            </FontProvider>
          </TooltipProvider>
        </ThemeProvider>
        </LocaleProvider>
      </body>
    </html>
  );
}
