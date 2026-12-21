"use client";

import { Button } from "@/components/ui/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { useAppearance } from "@/contexts/appearance-context";
import { useLocale } from "@/contexts/locale-context";
import { TOKEN_GROUPS, type ThemeMode } from "@/lib/appearance/theme-engine";
import { ChevronDown } from "lucide-react";
import * as React from "react";
import { ColorField, ResetColorButton } from "./color-field";
import { ModeToggle, SettingGroup } from "./setting-primitives";

export function AdvancedColorSection({
  mode,
  onModeChange,
}: {
  mode: ThemeMode;
  onModeChange: (mode: ThemeMode) => void;
}) {
  const { state, setOverride, clearOverrides, resolveHex } = useAppearance();
  const { t } = useLocale();
  const [open, setOpen] = React.useState(false);
  const overrides = state.overrides[mode];
  const overrideCount =
    Object.keys(state.overrides.light).length +
    Object.keys(state.overrides.dark).length;

  return (
    <Collapsible open={open} onOpenChange={setOpen}>
      <SettingGroup
        title={t("Tinh chỉnh chi tiết từng màu")}
        description={t(
          "Chỉnh riêng từng thành phần: nền, chữ, viền, nút, thanh menu, biểu đồ. Mỗi chế độ sáng và tối có bộ màu riêng.",
        )}
        headerClassName={open ? undefined : "mb-0"}
        action={
          <CollapsibleTrigger asChild>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="shrink-0"
            >
              {open ? t("Thu gọn") : t("Mở ra")}
              <ChevronDown
                className={`size-3.5 transition-transform ${open ? "rotate-180" : ""}`}
              />
            </Button>
          </CollapsibleTrigger>
        }
      >
        <CollapsibleContent className="space-y-5">
          <div className="bg-muted flex flex-wrap items-center justify-between gap-2 rounded-lg px-3 py-2">
            <p className="text-muted-foreground text-xs">
              {t("Đang chỉnh màu cho chế độ")}{" "}
              <strong className="text-foreground">
                {mode === "dark" ? t("Tối") : t("Sáng")}
              </strong>
              {t(". Khung xem trước cũng hiện chế độ này.")}
            </p>
            <ModeToggle mode={mode} onModeChange={onModeChange} />
          </div>

          {TOKEN_GROUPS.map((group) => (
            <div key={group.title}>
              <div className="mb-1 text-sm font-medium break-words">{t(group.title)}</div>
              <div className="divide-y">
                {group.tokens.map(({ token, label }) => {
                  const overridden = Boolean(overrides[token]);
                  return (
                    <div
                      key={token}
                      className="flex items-center justify-between gap-3 py-2"
                    >
                      <span className="min-w-0 text-sm leading-snug break-words">{t(label)}</span>
                      <div className="flex shrink-0 items-center gap-1">
                        <ColorField
                          label={`${t(label)} (${mode === "dark" ? t("tối") : t("sáng")})`}
                          value={resolveHex(mode, token)}
                          onChange={(hex) => setOverride(mode, token, hex)}
                        />
                        <span className="flex size-8 shrink-0 items-center justify-center">
                          {overridden ? (
                            <ResetColorButton
                              label={t("Bỏ chỉnh: {label}", { label: t(label) })}
                              onClick={() => setOverride(mode, token, null)}
                            />
                          ) : null}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}

          {overrideCount > 0 ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={clearOverrides}
            >
              {t("Bỏ mọi màu đã chỉnh tay")} ({overrideCount})
            </Button>
          ) : null}
        </CollapsibleContent>
      </SettingGroup>
    </Collapsible>
  );
}
