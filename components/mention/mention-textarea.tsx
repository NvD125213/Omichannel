"use client";

import { useQuery } from "@tanstack/react-query";
import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { Textarea } from "@/components/ui/textarea";
import { useLocale } from "@/contexts/locale-context";
import apiClient from "@/lib/api-client";
import { cn } from "@/lib/utils";

/**
 * @nhắc tên.
 *
 * Ô nhập chỉ chứa chữ "@Tên". Một sổ đăng ký (`useMentionRegistry`) nhớ tên nào ứng với ai; lúc gửi, `encode` đổi
 * thành mã `@[Tên](user:<id>)` (đồng nghiệp) hoặc `@[Tên](zalo:<uid>)` (thành viên nhóm Zalo) để máy chủ biết báo
 * cho ai. Khi sửa nội dung cũ, `decode` làm ngược lại. `MentionText` hiện mã thành nhãn "@Tên".
 */

export type MentionScheme = "user" | "zalo";

export interface MentionCandidate {
  id: string;
  name: string;
  subtitle?: string | null;
  avatar?: string | null;
}

const TOKEN_RE = /@\[([^\]\n]{1,100})\]\((user|zalo):([0-9a-fA-F-]{1,36})\)/g;

const escapeRe = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Bỏ dấu để tìm "lan anh" ra "Lan Anh", "Lân Ánh". */
export const fold = (value: string) =>
  value.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase();

export interface MentionRegistry {
  register: (name: string, id: string, scheme: MentionScheme) => void;
  /** "@Tên" của người đã chọn → mã nhắc tên. Gọi ngay trước khi gửi. */
  encode: (text: string) => string;
  /** Mã nhắc tên → "@Tên" để hiện trong ô sửa; đồng thời ghi người đó vào sổ. */
  decode: (text: string) => string;
  reset: () => void;
}

export function useMentionRegistry(): MentionRegistry {
  const map = useRef(new Map<string, { id: string; scheme: MentionScheme }>());
  return useMemo<MentionRegistry>(
    () => ({
      register: (name, id, scheme) => {
        map.current.set(name, { id, scheme });
      },
      encode: (text) => {
        // Tên dài trước để "@Lan Anh" không bị bắt thành "@Lan"
        const names = [...map.current.keys()].sort((a, b) => b.length - a.length);
        let out = text;
        for (const name of names) {
          const entry = map.current.get(name)!;
          const re = new RegExp(`@${escapeRe(name)}(?![\\p{L}\\p{N}_\\]])`, "gu");
          out = out.replace(re, `@[${name}](${entry.scheme}:${entry.id})`);
        }
        return out;
      },
      decode: (text) =>
        text.replace(TOKEN_RE, (_m, name: string, scheme: MentionScheme, id: string) => {
          map.current.set(name, { id, scheme });
          return `@${name}`;
        }),
      reset: () => map.current.clear(),
    }),
    [],
  );
}

/** Đổi mã thành chữ "@Tên" (xem trước, thông báo). */
export const mentionPlainText = (text: string) => text.replace(TOKEN_RE, (_m, name: string) => `@${name}`);

/** Hiện nội dung có mã nhắc tên: mã thành nhãn "@Tên", phần còn lại giữ nguyên. */
export function MentionText({ text, className }: { text: string; className?: string }) {
  const parts: ReactNode[] = [];
  let last = 0;
  for (const match of text.matchAll(TOKEN_RE)) {
    const index = match.index ?? 0;
    if (index > last) parts.push(text.slice(last, index));
    parts.push(
      <span
        key={`${index}-${match[3]}`}
        className={cn(
          "rounded px-0.5 font-medium",
          match[2] === "user" ? "bg-blue-500/10 text-blue-700 dark:text-blue-300" : "bg-sky-500/10 text-sky-700 dark:text-sky-300",
          className,
        )}
      >
        @{match[1]}
      </span>,
    );
    last = index + match[0].length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return <>{parts}</>;
}

/** Đồng nghiệp để gợi ý: tìm ở máy chủ theo chữ đang gõ. */
export function useStaffCandidates(query: string | null, enabled = true): MentionCandidate[] {
  const term = (query ?? "").trim();
  const { data } = useQuery({
    queryKey: ["mentionable-users", term],
    enabled: enabled && query !== null,
    staleTime: 60_000,
    queryFn: async () => {
      const res = await apiClient.get<{ data: { id: string; name: string; job_title?: string | null }[] }>(
        "/user/mentionable",
        { params: { q: term || undefined } },
      );
      return res.data.data ?? [];
    },
  });
  return useMemo(
    () => (data ?? []).filter((u) => u.name).map((u) => ({ id: u.id, name: u.name, subtitle: u.job_title ?? null })),
    [data],
  );
}

/** Lấy "@chữ" ngay trước con trỏ; null = không đang nhắc tên. */
function activeQuery(value: string, caret: number): { query: string; start: number } | null {
  const before = value.slice(0, caret);
  const match = before.match(/(^|[\s(])@([^\s@]{0,30})$/u);
  if (!match) return null;
  return { query: match[2], start: caret - match[2].length - 1 };
}

export interface MentionTextareaProps extends ComponentProps<typeof Textarea> {
  registry: MentionRegistry;
  scheme: MentionScheme;
  /** Danh sách cố định (thành viên nhóm Zalo); bỏ trống thì tìm đồng nghiệp ở máy chủ */
  candidates?: MentionCandidate[];
  /** Tắt gợi ý (ví dụ khung chat gửi cho khách) */
  disabledMentions?: boolean;
  /** Mở danh sách gợi ý lên trên (ô nhập nằm sát đáy màn hình) */
  placement?: "top" | "bottom";
  /** Lớp của khung bọc (ô nhập nằm trong flex của nơi dùng) */
  wrapperClassName?: string;
}

/**
 * Textarea có gợi ý @tên. Mọi thuộc tính khác chuyển thẳng cho Textarea; khi chọn một người, nội dung được đổi
 * qua sự kiện input gốc nên `onChange` của nơi dùng chạy như khi người dùng tự gõ.
 */
export const MentionTextarea = forwardRef<HTMLTextAreaElement, MentionTextareaProps>(function MentionTextarea(
  { registry, scheme, candidates, disabledMentions, placement = "top", wrapperClassName, onKeyDown, onChange, onSelect, className, ...props },
  ref,
) {
  const { tx: i18n } = useLocale();
  const inner = useRef<HTMLTextAreaElement>(null);
  useImperativeHandle(ref, () => inner.current as HTMLTextAreaElement);
  const [active, setActive] = useState<{ query: string; start: number } | null>(null);
  const [index, setIndex] = useState(0);

  const remote = useStaffCandidates(candidates ? null : (active?.query ?? null), !disabledMentions && !candidates);
  const list = useMemo(() => {
    if (!active || disabledMentions) return [];
    if (!candidates) return remote.slice(0, 8);
    const q = fold(active.query);
    return candidates.filter((c) => fold(c.name).includes(q)).slice(0, 8);
  }, [active, candidates, disabledMentions, remote]);
  const open = !!active && list.length > 0;

  useEffect(() => setIndex(0), [active?.query]);

  const refresh = useCallback(() => {
    const el = inner.current;
    if (!el || disabledMentions) return setActive(null);
    setActive(activeQuery(el.value, el.selectionStart ?? el.value.length));
  }, [disabledMentions]);

  const choose = (candidate: MentionCandidate) => {
    const el = inner.current;
    if (!el || !active) return;
    const label = `@${candidate.name} `;
    const caret = el.selectionStart ?? el.value.length;
    const next = el.value.slice(0, active.start) + label + el.value.slice(caret);
    registry.register(candidate.name, candidate.id, scheme);
    // Đổi giá trị qua setter gốc rồi phát sự kiện input: React gọi onChange của nơi dùng như khi gõ phím
    const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value")?.set;
    setter?.call(el, next);
    el.dispatchEvent(new Event("input", { bubbles: true }));
    const pos = active.start + label.length;
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(pos, pos);
    });
    setActive(null);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (open) {
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        setIndex((i) => (i + (event.key === "ArrowDown" ? 1 : list.length - 1)) % list.length);
        return;
      }
      if ((event.key === "Enter" && !event.shiftKey && !event.ctrlKey && !event.metaKey) || event.key === "Tab") {
        event.preventDefault();
        choose(list[Math.min(index, list.length - 1)]);
        return;
      }
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        setActive(null);
        return;
      }
    }
    onKeyDown?.(event);
  };

  return (
    <div className={cn("relative w-full", wrapperClassName)}>
      <Textarea
        ref={inner}
        {...props}
        className={className}
        onChange={(event) => {
          onChange?.(event);
          requestAnimationFrame(refresh);
        }}
        onSelect={(event) => {
          onSelect?.(event);
          refresh();
        }}
        onBlur={(event) => {
          props.onBlur?.(event);
          // Chờ cú nhấp vào gợi ý xử lý xong rồi mới đóng
          setTimeout(() => setActive(null), 150);
        }}
        onKeyDown={handleKeyDown}
        aria-autocomplete="list"
        aria-expanded={open}
      />
      {open && (
        <ul
          role="listbox"
          aria-label={i18n("Chọn người để nhắc")}
          className={cn(
            "bg-popover text-popover-foreground absolute left-0 z-50 max-h-64 w-72 max-w-full overflow-y-auto rounded-lg border p-1 shadow-lg",
            placement === "top" ? "bottom-full mb-1" : "top-full mt-1",
          )}
        >
          {list.map((candidate, i) => (
            <li key={candidate.id} role="option" aria-selected={i === index}>
              <button
                type="button"
                onMouseDown={(event) => {
                  event.preventDefault();
                  choose(candidate);
                }}
                onMouseEnter={() => setIndex(i)}
                className={cn(
                  "flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm",
                  i === index && "bg-accent text-accent-foreground",
                )}
              >
                <span className="bg-muted flex size-7 shrink-0 items-center justify-center overflow-hidden rounded-full text-[11px] font-medium">
                  {candidate.avatar ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={candidate.avatar} alt="" className="size-full object-cover" />
                  ) : (
                    candidate.name
                      .split(/\s+/)
                      .slice(-2)
                      .map((p) => p[0])
                      .join("")
                      .toUpperCase()
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate">{candidate.name}</span>
                  {candidate.subtitle && (
                    <span className="text-muted-foreground block truncate text-xs">{candidate.subtitle}</span>
                  )}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
});
