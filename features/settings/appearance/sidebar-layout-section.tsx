"use client";

import { useSidebar } from "@/components/ui/sidebar";
import { useLocale } from "@/contexts/locale-context";
import {
  useSidebarConfig,
  type SidebarConfig,
} from "@/contexts/sidebar-context";
import { cn } from "@/lib/utils";
import { OptionCard, SettingGroup, SubLabel } from "./setting-primitives";

const VARIANTS: {
  value: SidebarConfig["variant"];
  label: string;
  hint: string;
}[] = [
  { value: "sidebar", label: "Mặc định", hint: "Có đường kẻ phân cách" },
  { value: "floating", label: "Nổi", hint: "Bo góc, có viền và bóng" },
  { value: "inset", label: "Liền khối", hint: "Không viền, liền với nền" },
];

const COLLAPSIBLES: {
  value: SidebarConfig["collapsible"];
  label: string;
  hint: string;
}[] = [
  { value: "icon", label: "Thu về biểu tượng", hint: "Còn lại cột biểu tượng" },
  { value: "offcanvas", label: "Trượt ra ngoài", hint: "Ẩn hẳn khi thu gọn" },
  { value: "none", label: "Luôn hiện", hint: "Không thu gọn được" },
];

const SIDES: { value: SidebarConfig["side"]; label: string }[] = [
  { value: "left", label: "Bên trái" },
  { value: "right", label: "Bên phải" },
];

/** Sơ đồ nhỏ của bố cục; kích thước và bo góc cố định để không bị đổi theo độ bo góc của giao diện. */
function Diagram({
  variant = "sidebar",
  collapsible = "none",
  side = "left",
}: Partial<SidebarConfig>) {
  const content = (
    <div className="border-muted-foreground/30 bg-background/60 m-1 flex-1 rounded-[3px] border border-dashed" />
  );

  if (collapsible === "offcanvas") {
    return (
      <div className="bg-muted/50 flex h-14 overflow-hidden rounded-md border">
        <div
          className={cn(
            "flex flex-1 items-center",
            side === "right" ? "justify-end pr-3" : "pl-3",
          )}
        >
          <div className="flex flex-col gap-[3px]">
            <div className="bg-foreground/60 h-[2px] w-3.5 rounded" />
            <div className="bg-foreground/60 h-[2px] w-3.5 rounded" />
            <div className="bg-foreground/60 h-[2px] w-3.5 rounded" />
          </div>
        </div>
      </div>
    );
  }

  const rail = (
    <div
      className={cn(
        "bg-foreground/10 flex shrink-0 flex-col gap-1 p-1.5",
        collapsible === "icon" ? "w-6 items-center" : "w-10",
        variant === "floating" &&
          "border-border rounded-[5px] border shadow-sm",
        variant === "sidebar" && (side === "left" ? "border-r" : "border-l"),
      )}
    >
      {collapsible === "icon" ? (
        <>
          <div className="bg-foreground/60 size-2 rounded-[2px]" />
          <div className="bg-foreground/45 size-2 rounded-[2px]" />
          <div className="bg-foreground/30 size-2 rounded-[2px]" />
        </>
      ) : (
        <>
          <div className="bg-foreground/60 h-[3px] w-full rounded" />
          <div className="bg-foreground/45 h-[3px] w-3/4 rounded" />
          <div className="bg-foreground/30 h-[3px] w-2/3 rounded" />
        </>
      )}
    </div>
  );

  return (
    <div className="bg-muted/50 flex h-14 overflow-hidden rounded-md border">
      {side === "left" ? (
        <>
          {rail}
          {content}
        </>
      ) : (
        <>
          {content}
          {rail}
        </>
      )}
    </div>
  );
}

export function SidebarLayoutSection() {
  const { config, updateConfig } = useSidebarConfig();
  const { t } = useLocale();
  const { open, setOpen } = useSidebar();

  return (
    <SettingGroup
      title={t("Thanh menu")}
      description={t(
        "Hình dạng, cách thu gọn và vị trí của thanh menu bên cạnh màn hình làm việc.",
      )}
    >
      <div>
        <SubLabel>{t("Kiểu")}</SubLabel>
        <div
          role="group"
          aria-label={t("Kiểu thanh menu")}
          className="grid grid-cols-3 gap-2.5"
        >
          {VARIANTS.map((item) => (
            <OptionCard
              key={item.value}
              selected={config.variant === item.value}
              onSelect={() => updateConfig({ variant: item.value })}
              className="space-y-2"
            >
              <Diagram variant={item.value} />
              <div>
                <div className="text-xs leading-tight font-medium break-words">{t(item.label)}</div>
                <div className="text-muted-foreground text-[11px] leading-snug break-words">
                  {t(item.hint)}
                </div>
              </div>
            </OptionCard>
          ))}
        </div>
      </div>

      <div>
        <SubLabel>{t("Cách thu gọn")}</SubLabel>
        <div
          role="group"
          aria-label={t("Cách thu gọn thanh menu")}
          className="grid grid-cols-3 gap-2.5"
        >
          {COLLAPSIBLES.map((item) => (
            <OptionCard
              key={item.value}
              selected={config.collapsible === item.value}
              onSelect={() => {
                updateConfig({ collapsible: item.value });
                // Chuyển sang dạng biểu tượng thì thu gọn luôn để thấy ngay kết quả
                if (item.value === "icon" && open) setOpen(false);
              }}
              className="space-y-2"
            >
              <Diagram collapsible={item.value} />
              <div>
                <div className="text-xs leading-tight font-medium break-words">{t(item.label)}</div>
                <div className="text-muted-foreground text-[11px] leading-snug break-words">
                  {t(item.hint)}
                </div>
              </div>
            </OptionCard>
          ))}
        </div>
      </div>

      <div>
        <SubLabel>{t("Vị trí")}</SubLabel>
        <div
          role="group"
          aria-label={t("Vị trí thanh menu")}
          className="grid grid-cols-2 gap-2.5"
        >
          {SIDES.map((item) => (
            <OptionCard
              key={item.value}
              selected={config.side === item.value}
              onSelect={() => updateConfig({ side: item.value })}
              className="space-y-2"
            >
              <Diagram side={item.value} />
              <div className="text-xs leading-tight font-medium break-words">{t(item.label)}</div>
            </OptionCard>
          ))}
        </div>
      </div>
    </SettingGroup>
  );
}
