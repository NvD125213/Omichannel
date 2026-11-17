"use client";

import { useAppearance } from "@/contexts/appearance-context";
import { useLocale } from "@/contexts/locale-context";
import { OptionCard, SettingGroup } from "./setting-primitives";

const RADIUS_OPTIONS: { value: string | null; label: string }[] = [
  { value: null, label: "Tự động" },
  { value: "0rem", label: "0" },
  { value: "0.3rem", label: "0.3" },
  { value: "0.5rem", label: "0.5" },
  { value: "0.75rem", label: "0.75" },
  { value: "1rem", label: "1" },
  { value: "1.4rem", label: "1.4" },
];

export function ShapeSection() {
  const { state, setRadius } = useAppearance();
  const { t } = useLocale();

  return (
    <SettingGroup
      title={t("Độ bo góc")}
      description={t(
        "Mức bo tròn của nút, ô nhập, thẻ và hộp thoại. Tự động là theo bảng màu đang chọn.",
      )}
    >
      {/* Theo bề rộng của chính khối này: hẹp thì 4 cột để nhãn "Tự động" không bị xuống dòng */}
      <div className="@container">
        <div
          role="group"
          aria-label={t("Độ bo góc")}
          className="grid grid-cols-4 gap-2.5 @lg:grid-cols-7"
        >
          {RADIUS_OPTIONS.map((option) => (
            <OptionCard
              key={option.label}
              selected={state.radius === option.value}
              onSelect={() => setRadius(option.value)}
              className="flex flex-col items-center gap-2 px-1 py-2.5"
            >
              <span
                aria-hidden
                className="border-primary/70 block size-8 border-t-2 border-l-2"
                style={{
                  // Cố định theo giá trị thật; "Tự động" vẽ góc vừa phải
                  borderTopLeftRadius: option.value ?? "0.8rem",
                }}
              />
              <span className="text-center text-xs leading-tight font-medium">{t(option.label)}</span>
            </OptionCard>
          ))}
        </div>
      </div>
    </SettingGroup>
  );
}
