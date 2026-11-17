"use client";



import { asText } from "@/lib/i18n/translate";
import { useLocale } from "@/contexts/locale-context";
import { useId } from "react";

const WIDTH = 100;
const HEIGHT = 32;
const PAD = 3;
const MAX_POINTS = 24;

/** Gộp chuỗi dài còn tối đa MAX_POINTS điểm để đường không rối. Số đếm cộng dồn, tỷ lệ lấy trung bình. */
function shrink(values: number[], reduce: "sum" | "mean"): number[] {
  if (values.length <= MAX_POINTS) return values;
  const size = Math.ceil(values.length / MAX_POINTS);
  const out: number[] = [];
  for (let start = 0; start < values.length; start += size) {
    const chunk = values.slice(start, start + size);
    const total = chunk.reduce((sum, value) => sum + value, 0);
    out.push(reduce === "sum" ? total : total / chunk.length);
  }
  return out;
}

/**
 * Đường xu hướng nhỏ trong thẻ chỉ số: nét 2px, chấm cuối 8px có viền nền, vùng tô 10%.
 * Không có trục hay số vì giá trị chính đã nằm trên thẻ; mô tả bằng chữ cho trình đọc màn hình.
 */
export function Sparkline({
  values,
  color = "var(--viz-1)",
  reduce = "sum",
  label,
}: {
  values: number[];
  color?: string;
  reduce?: "sum" | "mean";
  label: string;
}) {
  const { tx: i18n } = useLocale();
  const gradientId = useId();
  const points = shrink(values, reduce);
  if (points.length < 2) return null;

  const max = Math.max(...points);
  const min = Math.min(...points);
  const span = max - min || 1;
  const flat = max === min;
  const x = (index: number) => (index / (points.length - 1)) * WIDTH;
  const y = (value: number) =>
    flat ? HEIGHT / 2 : HEIGHT - PAD - ((value - min) / span) * (HEIGHT - PAD * 2);

  const line = points
    .map((value, index) => `${index === 0 ? "M" : "L"}${x(index).toFixed(2)},${y(value).toFixed(2)}`)
    .join(" ");
  const area = `${line} L${WIDTH},${HEIGHT} L0,${HEIGHT} Z`;
  const last = points[points.length - 1];

  return (
    <div
      className="h-8 w-full px-1.5"
      role="img"
      aria-label={i18n("{label}: từ {v1} đến {last}", { label: asText(label), v1: asText(points[0]), last: asText(last) })}
    >
      <div className="relative size-full">
        <svg
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          preserveAspectRatio="none"
          className="size-full overflow-visible"
          aria-hidden
        >
          <defs>
            <linearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity={0.14} />
              <stop offset="100%" stopColor={color} stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <path d={area} fill={`url(#${gradientId})`} />
          <path
            d={line}
            fill="none"
            stroke={color}
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        <span
          className="border-card absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2"
          style={{
            left: "100%",
            top: `${(y(last) / HEIGHT) * 100}%`,
            backgroundColor: color,
          }}
          aria-hidden
        />
      </div>
    </div>
  );
}
