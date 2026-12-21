"use client";

import { Users } from "lucide-react";
import type { ReactNode } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import type { PrivateMessageRow, PrivateThread } from "@/services/zalo-private";
import { groupEventText, messageView, type OpenedPayload } from "./opened";

export const KEYS = {
  accounts: ["zalo-private", "accounts"] as const,
  threads: ["zalo-private", "threads"] as const,
  messages: (threadId: string) => ["zalo-private", "messages", threadId] as const,
  directory: (channelId: string) => ["zalo-private", "directory", channelId] as const,
  requests: (channelId: string) => ["zalo-private", "requests", channelId] as const,
  profile: (channelId: string, userId: string) => ["zalo-private", "profile", channelId, userId] as const,
};

export const STATUS: Record<string, { label: string; tone: string }> = {
  connected: { label: "Đang kết nối", tone: "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300" },
  reconnecting: { label: "Đang nối lại", tone: "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300" },
  displaced: { label: "Bị ngắt tạm thời", tone: "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300" },
  need_login: { label: "Cần quét lại QR", tone: "border-red-500/40 bg-red-500/10 text-red-700 dark:text-red-300" },
  new: { label: "Chưa đăng nhập", tone: "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300" },
};

export const initials = (name: string | null | undefined) =>
  (name ?? "?")
    .split(/\s+/)
    .filter(Boolean)
    .slice(-2)
    .map((part) => part[0])
    .join("")
    .toUpperCase() || "?";

export function timeLabel(ts: number | null | undefined): string {
  if (!ts) return "";
  const date = new Date(ts);
  const now = new Date();
  if (date.toDateString() === now.toDateString()) {
    return date.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });
  }
  return date.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit" });
}

/** Tên và ảnh theo mã Zalo, lấy từ danh bạ (bạn bè, nhóm) đã tải về trình duyệt. */
export type Directory = Map<string, { name: string | null; avatar: string | null }>;

/** Tên cuộc trò chuyện: danh bạ trước, rồi tới tên đi kèm trong bản mã của tin mới nhất (máy chủ không giữ tên). */
export function threadName(
  thread: PrivateThread,
  last: OpenedPayload | null | undefined,
  directory?: Directory,
): string {
  const known = thread.thread_id ? directory?.get(`${thread.thread_type}:${thread.thread_id}`) : undefined;
  if (known?.name) return known.name;
  if (last?.thread_name) return last.thread_name;
  if (thread.thread_type === "user" && last && !last.is_self && last.from_name) return last.from_name;
  if (thread.thread_type === "group" && last?.data?.groupName) return String(last.data.groupName);
  return thread.thread_type === "group" ? "Nhóm Zalo" : "Người dùng Zalo";
}

export function threadAvatar(
  thread: PrivateThread,
  last: OpenedPayload | null | undefined,
  directory?: Directory,
): string | null {
  const known = thread.thread_id ? directory?.get(`${thread.thread_type}:${thread.thread_id}`) : undefined;
  return known?.avatar ?? last?.thread_avatar ?? null;
}

/** Xem trước tin cuối. Nội dung người dùng gõ không đi qua i18n. */
export function preview(
  row: PrivateMessageRow | null,
  opened: OpenedPayload | null | undefined,
  i18n: (text: string) => ReactNode,
): ReactNode {
  if (!row) return i18n("Chưa có tin nhắn");
  if (row.recalled) return i18n("Tin đã thu hồi");
  if (opened === undefined) return "…";
  if (opened === null) return i18n("Không giải mã được");
  if (row.kind === "group_event") return groupEventText(opened);
  const view = messageView(opened);
  const text = view.text || (view.imageUrl ? "[Hình ảnh]" : "");
  return (
    <>
      {row.direction !== "in" && <>{i18n("Bạn:")} </>}
      {text}
    </>
  );
}

export function PeerAvatar({
  name,
  avatar,
  group,
  className,
}: {
  name: string | null | undefined;
  avatar: string | null | undefined;
  group?: boolean;
  className?: string;
}) {
  return (
    <Avatar className={cn("size-10", className)}>
      {avatar && <AvatarImage src={avatar} alt="" />}
      <AvatarFallback className="text-xs">{group ? <Users className="size-4" /> : initials(name)}</AvatarFallback>
    </Avatar>
  );
}

const fold = (value: string) =>
  value.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase();

/** Tìm không dấu theo tên, hoặc theo số điện thoại nếu có. */
export function matches(term: string, name: string | null | undefined, phone?: string | null): boolean {
  const q = fold(term.trim());
  if (!q) return true;
  if (fold(name ?? "").includes(q)) return true;
  const digits = term.replace(/\D/g, "");
  return digits.length >= 3 && !!phone && phone.replace(/\D/g, "").includes(digits);
}
