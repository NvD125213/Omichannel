"use client";



import { asText } from "@/lib/i18n/translate";
import { useLocale } from "@/contexts/locale-context";
import { ExternalLink, ImageIcon } from "lucide-react";
import { Fragment, useState } from "react";
import { cn } from "@/lib/utils";
import type { ZbsPreviewBlock, ZbsTemplate } from "@/services/zalo-zbs/service";

const TOKEN = /<([A-Za-z0-9_]+)>/g;

/** Thay <ten_tham_so> bằng giá trị; ô trống hiện tên tham số trong khung để thấy còn thiếu gì */
function Filled({ text, values }: { text: string; values?: Record<string, string> }) {
  const parts: React.ReactNode[] = [];
  let last = 0;
  for (const match of text.matchAll(TOKEN)) {
    const index = match.index ?? 0;
    if (index > last) parts.push(text.slice(last, index));
    const value = values?.[match[1]]?.trim();
    parts.push(
      value ? (
        <span key={index} className="font-medium text-sky-700 dark:text-sky-300">
          {value}
        </span>
      ) : (
        <span key={index} className="rounded bg-amber-500/15 px-1 font-mono text-[11px] text-amber-700 dark:text-amber-400">
          {match[1]}
        </span>
      ),
    );
    last = index + match[0].length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return <>{parts.map((part, i) => <Fragment key={i}>{part}</Fragment>)}</>;
}

function Block({ block, values }: { block: ZbsPreviewBlock; values?: Record<string, string> }) {
  const { tx: i18n } = useLocale();
  switch (block.kind) {
    case "image":
      return (
        <div className="bg-muted text-muted-foreground flex h-14 items-center justify-center rounded-md">
          <ImageIcon className="size-5" />
        </div>
      );
    case "title":
      return (
        <p className="text-[15px] font-semibold leading-snug">
          <Filled text={block.text} values={values} />
        </p>
      );
    case "otp":
      return (
        <p className="bg-muted rounded-md py-2 text-center font-mono text-xl font-semibold tracking-[0.3em]">
          <Filled text={block.text} values={values} />
        </p>
      );
    case "table":
      return (
        <dl className="space-y-1 text-[13px]">
          {block.rows.map((row, index) => (
            <div key={index} className="flex justify-between gap-3">
              <dt className="text-muted-foreground shrink-0">{row.title}</dt>
              <dd className="min-w-0 text-right break-words">
                <Filled text={row.value} values={values} />
              </dd>
            </div>
          ))}
        </dl>
      );
    case "buttons":
      return (
        <div className="space-y-1.5 pt-1">
          {block.items.map((item, index) => (
            <div key={index} className="bg-muted/70 rounded-md py-1.5 text-center text-[13px] font-medium text-sky-700 dark:text-sky-300">
              {item}
            </div>
          ))}
        </div>
      );
    default:
      return (
        <p className="text-[13px] leading-relaxed whitespace-pre-line">
          <Filled text={block.text} values={values} />
        </p>
      );
  }
}

/**
 * Tin khách sẽ nhận. Có link xem mẫu của Zalo thì nhúng thẳng trang đó (đúng giao diện Zalo hiển thị), kèm tab
 * "Nội dung đã điền" dựng từ bố cục hoặc nội dung hiển thị với giá trị tham số thật.
 */
export function ZbsPreview({
  template,
  values,
  oaName,
  className,
}: {
  template: Pick<ZbsTemplate, "layout" | "params" | "label" | "preview_url">;
  values?: Record<string, string>;
  oaName?: string | null;
  className?: string;
}) {
  const { tx: i18n } = useLocale();
  const blocks = template.layout ?? [];
  const hasContent = blocks.some((block) => block.kind !== "image" && block.kind !== "buttons");
  const zaloUrl = template.preview_url;
  const [tab, setTab] = useState<"zalo" | "filled">(zaloUrl ? "zalo" : "filled");
  const view = zaloUrl ? tab : "filled";
  return (
    <div className={cn("bg-muted/40 rounded-xl border p-3", className)}>
      <div className="text-muted-foreground mb-2 flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <span>{i18n("Khách sẽ nhận")}{oaName ? i18n(" từ {oaName}", { oaName: asText(oaName) }) : ""}</span>
        {zaloUrl && (
          <span className="flex items-center gap-1">
            {(["zalo", "filled"] as const).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key)}
                aria-pressed={view === key}
                className={cn(
                  "rounded-md px-2 py-0.5 font-medium",
                  view === key ? "bg-background text-foreground shadow-sm" : "hover:text-foreground",
                )}
              >
                {key === "zalo" ? i18n("Mẫu trên Zalo") : i18n("Nội dung đã điền")}
              </button>
            ))}
            <a href={zaloUrl} target="_blank" rel="noreferrer" className="text-primary ml-1 inline-flex items-center" title={i18n("Mở mẫu trên Zalo ở tab mới")}>
              <ExternalLink className="size-3.5" />
            </a>
          </span>
        )}
      </div>
      {view === "zalo" && zaloUrl ? (
        <div className="bg-background mx-auto max-w-sm overflow-hidden rounded-xl border shadow-sm">
          <iframe
            src={zaloUrl}
            title={i18n("Mẫu {label} trên Zalo", { label: asText(template.label) })}
            className="block h-[460px] w-full border-0"
            loading="lazy"
            sandbox="allow-scripts allow-same-origin allow-popups"
            referrerPolicy="no-referrer"
          />
        </div>
      ) : (
      <div className="bg-background mx-auto max-w-sm space-y-2.5 rounded-xl border p-3.5 shadow-sm">
        {hasContent ? (
          blocks.map((block, index) => <Block key={index} block={block} values={values} />)
        ) : (
          <>
            <p className="text-[15px] font-semibold">{i18n(template.label)}</p>
            <dl className="space-y-1 text-[13px]">
              {template.params.map((param) => (
                <div key={param.name} className="flex justify-between gap-3">
                  <dt className="text-muted-foreground shrink-0 font-mono text-[11px]">{param.name}</dt>
                  <dd className="min-w-0 text-right break-words">
                    {values?.[param.name]?.trim() || <span className="text-amber-700 dark:text-amber-400">{i18n("chưa điền")}</span>}
                  </dd>
                </div>
              ))}
            </dl>
            {blocks.filter((block) => block.kind === "buttons").map((block, index) => (
              <Block key={index} block={block} values={values} />
            ))}
            {!zaloUrl && (
              <p className="text-muted-foreground border-t pt-2 text-[11px]">
                {i18n("Zalo chưa trả bố cục của mẫu này. Quản trị viên nhập nội dung hiển thị ở Thiết lập, mục ZBS và ZCC để xem đúng câu chữ.")}
              </p>
            )}
          </>
        )}
      </div>
      )}
    </div>
  );
}
