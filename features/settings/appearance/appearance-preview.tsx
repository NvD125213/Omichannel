"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { useLocale } from "@/contexts/locale-context";
import {
  useSidebarConfig,
  type SidebarConfig,
} from "@/contexts/sidebar-context";
import type { ThemeMode } from "@/lib/appearance/theme-engine";
import { cn } from "@/lib/utils";
import { ModeToggle } from "./setting-primitives";
import {
  Bell,
  ChartColumn,
  MessageSquare,
  PanelLeft,
  Phone,
  Search,
  SendHorizontal,
  Settings,
  Ticket,
  Users,
} from "lucide-react";
import type * as React from "react";

const MENU = [
  { icon: MessageSquare, label: "Hội thoại", active: true },
  { icon: Ticket, label: "Ticket" },
  { icon: Users, label: "Khách hàng" },
  { icon: Phone, label: "Cuộc gọi" },
  { icon: ChartColumn, label: "Báo cáo" },
  { icon: Settings, label: "Cài đặt" },
];

/** Danh sách biến CSS -> style inline, để một vùng riêng dùng bộ màu của chế độ khác với trang. */
function scopeStyle(vars: Record<string, string>): React.CSSProperties {
  const style: Record<string, string> = {};
  for (const [name, value] of Object.entries(vars)) style[`--${name}`] = value;
  return style as React.CSSProperties;
}

function PreviewSidebar({ config }: { config: SidebarConfig }) {
  const { t } = useLocale();
  if (config.collapsible === "offcanvas") return null;
  const compact = config.collapsible === "icon";
  const { variant, side } = config;

  // Giống thanh menu thật: luôn sát mép màn hình; "Mặc định" có đường kẻ, "Nổi" bo góc có viền và bóng
  return (
    <div
      className={cn(
        "text-sidebar-foreground border-sidebar-border flex shrink-0 flex-col gap-0.5 p-1.5",
        compact ? "w-10 items-center" : "w-28",
        variant === "sidebar" && (side === "left" ? "border-r" : "border-l"),
        variant === "floating" && "rounded-lg border shadow-sm",
      )}
      style={{
        backgroundColor: "var(--sidebar)",
        backgroundImage: "var(--sidebar-bg-image, none)",
        backgroundSize: "cover",
        backgroundPosition: "center",
      }}
    >
      <div
        className={cn(
          "mb-1 flex items-center gap-1.5 px-1 py-1",
          compact && "justify-center px-0",
        )}
      >
        <span className="bg-sidebar-primary text-sidebar-primary-foreground flex size-5 shrink-0 items-center justify-center rounded-md text-[10px] font-bold">
          O
        </span>
        {compact ? null : (
          <span className="truncate text-xs font-semibold">OMNI HUB</span>
        )}
      </div>
      {MENU.map(({ icon: Icon, label, active }) => (
        <div
          key={label}
          title={compact ? t(label) : undefined}
          className={cn(
            "flex items-center gap-1.5 rounded-md px-1.5 py-1 text-xs",
            compact && "size-7 justify-center px-0",
            active
              ? "bg-sidebar-accent text-sidebar-accent-foreground font-medium"
              : "opacity-80",
          )}
        >
          <Icon className="size-3.5 shrink-0" />
          {compact ? null : <span className="truncate">{t(label)}</span>}
        </div>
      ))}
    </div>
  );
}

function ChartBars() {
  const heights = [45, 70, 55, 90, 62];
  return (
    <div className="flex h-7 items-end gap-1">
      {heights.map((h, i) => (
        <span
          key={i}
          className="w-full rounded-[2px]"
          style={{ height: `${h}%`, background: `var(--chart-${i + 1})` }}
        />
      ))}
    </div>
  );
}

/**
 * Khung xem trước trực tiếp: bản thu nhỏ của màn hình làm việc, dựng bằng chính các thành phần giao
 * diện thật nên mọi lựa chọn (màu, bo góc, phông, cỡ chữ, thanh menu) đều thấy ngay.
 *
 * Vùng bên trong dùng bộ biến riêng của `mode` (không phải của trang), nhờ vậy xem được chế độ sáng
 * khi trang đang tối và ngược lại mà không đổi giao diện thật.
 */
export function AppearancePreview({
  mode,
  onModeChange,
  vars,
}: {
  mode: ThemeMode;
  onModeChange: (mode: ThemeMode) => void;
  vars: Record<string, string>;
}) {
  const { config } = useSidebarConfig();
  const { t } = useLocale();
  const offcanvas = config.collapsible === "offcanvas";
  const sidebar = <PreviewSidebar config={config} />;

  return (
    <section
      aria-label={t("Xem trước giao diện")}
      className="bg-card text-card-foreground rounded-xl border p-3 shadow-xs"
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h4 className="text-sm font-semibold text-balance">
            {t("Xem trước trực tiếp")}
          </h4>
          <p className="text-muted-foreground text-xs text-pretty">
            {t("Mọi thay đổi hiện ngay tại đây")}
          </p>
        </div>
        <ModeToggle mode={mode} onModeChange={onModeChange} />
      </div>

      {/* inert: bản trình diễn, không bấm hay Tab vào được */}
      <div
        inert
        data-testid="appearance-preview-scope"
        className={cn(
          "text-foreground overflow-hidden rounded-lg border",
          mode === "dark" && "dark",
        )}
        style={{
          ...scopeStyle(vars),
          backgroundColor: "var(--background)",
          backgroundImage: "var(--background-image, none)",
          backgroundSize: "cover",
        }}
      >
        <div
          className={cn("flex", config.side === "right" && "flex-row-reverse")}
        >
          {sidebar}
          <div className="flex min-w-0 flex-1 flex-col">
            <div className="flex h-10 items-center gap-2 border-b px-2.5">
              {offcanvas ? (
                <PanelLeft className="text-muted-foreground size-4 shrink-0" />
              ) : null}
              <div className="bg-muted text-muted-foreground flex min-w-0 flex-1 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs">
                <Search className="size-3 shrink-0" />
                <span className="truncate">{t("Tìm mọi thứ...")}</span>
              </div>
              <Bell className="text-muted-foreground size-4 shrink-0" />
              <span className="bg-secondary text-secondary-foreground flex size-6 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold">
                NV
              </span>
            </div>

            <div className="space-y-2.5 p-2.5">
              <div className="flex items-center justify-between gap-2">
                <h5 className="min-w-0 truncate text-sm font-semibold">
                  {t("Hội thoại hôm nay")}
                </h5>
                <Button size="sm" className="h-7 shrink-0 px-2.5 text-xs">
                  {t("Tạo ticket")}
                </Button>
              </div>

              <div className="grid grid-cols-3 gap-1.5">
                {[
                  { label: "Đang mở", value: "128" },
                  { label: "Chờ xử lý", value: "34" },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="bg-card text-card-foreground rounded-lg border p-2"
                  >
                    <div className="text-muted-foreground truncate text-[11px]">
                      {t(stat.label)}
                    </div>
                    <div className="text-base leading-tight font-semibold">
                      {stat.value}
                    </div>
                  </div>
                ))}
                <div className="bg-card text-card-foreground rounded-lg border p-2">
                  <div className="text-muted-foreground mb-1 truncate text-[11px]">
                    {t("Theo giờ")}
                  </div>
                  <ChartBars />
                </div>
              </div>

              <div className="bg-card text-card-foreground space-y-2 rounded-lg border p-2">
                <div className="bg-muted text-foreground max-w-[85%] rounded-2xl rounded-bl-sm px-2.5 py-1.5 text-xs">
                  {t("Gói cước 5G còn ưu đãi không ạ?")}
                </div>
                <div className="bg-primary text-primary-foreground ml-auto max-w-[85%] rounded-2xl rounded-br-sm px-2.5 py-1.5 text-xs">
                  {t("Dạ còn ạ, em gửi anh chi tiết nhé.")}
                </div>
                <div className="flex items-center gap-1.5">
                  <Input
                    readOnly
                    tabIndex={-1}
                    placeholder={t("Nhập tin nhắn...")}
                    className="border-ring ring-ring/50 h-8 text-xs ring-[3px] md:text-xs"
                  />
                  <Button
                    size="icon-sm"
                    className="shrink-0"
                    tabIndex={-1}
                    aria-label={t("Gửi")}
                  >
                    <SendHorizontal className="size-3.5" />
                  </Button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <Badge>{t("Mới")}</Badge>
                <Badge variant="secondary">{t("Đang xử lý")}</Badge>
                <Badge variant="outline">{t("Chờ")}</Badge>
                <Badge variant="destructive">{t("Quá hạn")}</Badge>
              </div>

              <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2 text-xs">
                  <Switch
                    checked
                    tabIndex={-1}
                    aria-label={t("Tự động phân công")}
                  />
                  <span className="min-w-0 leading-snug break-words">
                    {t("Tự động phân công")}
                  </span>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-7 shrink-0 px-2.5 text-xs"
                >
                  {t("Hủy")}
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
