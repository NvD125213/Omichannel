"use client";

import { useEffect, useState } from "react";
import { openSealed } from "@/lib/zalo-private-crypto";
import type { PrivateMessageRow } from "@/services/zalo-private";

/** Nội dung một dòng sau khi giải mã (do cầu nối tạo từ sự kiện Zalo). */
export interface OpenedPayload {
  msg_id?: string;
  cli_msg_id?: string | null;
  ts?: number;
  content?: unknown;
  msg_type?: string;
  from_uid?: string;
  from_name?: string | null;
  is_self?: boolean;
  thread_name?: string | null;
  thread_avatar?: string | null;
  quote?: { msg?: string; fromD?: string } | null;
  mentions?: { uid: string; pos: number; len: number }[] | null;
  type?: string;
  act?: string;
  data?: Record<string, any>;
}

// Bản mã không đổi theo id dòng nên giải một lần cho cả phiên
const cache = new Map<string, Promise<OpenedPayload | null>>();

export function openRow(
  row: PrivateMessageRow,
  secret: Uint8Array,
): Promise<OpenedPayload | null> {
  let pending = cache.get(row.id);
  if (!pending) {
    pending = openSealed(row.sealed, secret)
      .then((text) => JSON.parse(text) as OpenedPayload)
      .catch(() => null);
    cache.set(row.id, pending);
  }
  return pending;
}

export function clearOpened() {
  cache.clear();
}

/** Giải các dòng đang hiện; dòng chưa giải xong không có trong kết quả. */
export function useOpened(
  rows: (PrivateMessageRow | null | undefined)[],
  secret: Uint8Array | null,
) {
  const [opened, setOpened] = useState<Record<string, OpenedPayload | null>>(
    {},
  );
  const ids = rows.map((r) => r?.id ?? "").join(",");
  useEffect(() => {
    if (!secret) return;
    let alive = true;
    const list = rows.filter((r): r is PrivateMessageRow => !!r);
    Promise.all(
      list.map(async (row) => [row.id, await openRow(row, secret)] as const),
    ).then((pairs) => {
      if (!alive) return;
      setOpened((prev) => {
        const next = { ...prev };
        pairs.forEach(([id, value]) => (next[id] = value));
        return next;
      });
    });
    return () => {
      alive = false;
    };
    // `ids` đại diện cho danh sách dòng
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ids, secret]);
  return opened;
}

const MEDIA_LABEL: Record<string, string> = {
  "chat.photo": "Hình ảnh",
  "chat.sticker": "Sticker",
  "chat.voice": "Tin thoại",
  "chat.video.msg": "Video",
  "chat.gif": "Ảnh động",
  "share.file": "Tệp",
  "chat.location.new": "Vị trí",
  "chat.recommended": "Liên kết",
  "chat.doodle": "Hình vẽ",
};

export interface MessageView {
  text: string;
  imageUrl: string | null;
  linkUrl: string | null;
}

export function messageView(
  payload: OpenedPayload | null | undefined,
): MessageView {
  if (!payload) return { text: "", imageUrl: null, linkUrl: null };
  const content = payload.content;
  if (typeof content === "string")
    return { text: content, imageUrl: null, linkUrl: null };
  const data = (
    content && typeof content === "object" ? content : {}
  ) as Record<string, unknown>;
  const href =
    typeof data.href === "string" && data.href.startsWith("http")
      ? data.href
      : null;
  const thumb =
    typeof data.thumb === "string" && data.thumb.startsWith("http")
      ? data.thumb
      : null;
  const title = typeof data.title === "string" ? data.title.trim() : "";
  const label =
    MEDIA_LABEL[payload.msg_type ?? ""] ?? payload.msg_type ?? "Tin Zalo";
  if (payload.msg_type === "chat.photo" || payload.msg_type === "chat.gif") {
    return { text: title, imageUrl: thumb ?? href, linkUrl: href };
  }
  return {
    text: title ? `[${label}] ${title}` : `[${label}]`,
    imageUrl: null,
    linkUrl: href,
  };
}

export function groupEventText(
  payload: OpenedPayload | null | undefined,
): string {
  if (!payload) return "";
  const data = payload.data ?? {};
  const members: { id?: string; dName?: string }[] = Array.isArray(
    data.updateMembers,
  )
    ? data.updateMembers
    : [];
  let names =
    members
      .slice(0, 5)
      .map((m) => m.dName ?? m.id)
      .join(", ") || "Một thành viên";
  if (members.length > 5) names += ` và ${members.length - 5} người khác`;
  const self =
    members.length === 1 &&
    String(members[0].id) === String(data.sourceId ?? "");
  switch (payload.type ?? payload.act) {
    case "join":
      return self || !data.sourceId
        ? `${names} đã vào nhóm`
        : `${names} được thêm vào nhóm`;
    case "leave":
      return `${names} đã rời nhóm`;
    case "remove_member":
      return `${names} bị mời ra khỏi nhóm`;
    case "block_member":
      return `${names} bị chặn khỏi nhóm`;
    case "add_admin":
      return `${names} được đặt làm phó nhóm`;
    case "remove_admin":
      return `${names} không còn là phó nhóm`;
    case "update":
      return data.groupName
        ? `Nhóm đổi tên thành ${data.groupName}`
        : "Nhóm cập nhật thông tin";
    case "update_avatar":
      return "Nhóm đổi ảnh đại diện";
    case "new_link":
      return "Nhóm có link mời mới";
    case "join_request":
      return "Có yêu cầu vào nhóm đang chờ duyệt";
    default:
      return "Hoạt động trong nhóm";
  }
}
