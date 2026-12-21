/**
 * Bản nháp tin nhắn theo từng hội thoại.
 *
 * Trước đây ô soạn tin dùng chung một nội dung cho mọi hội thoại: gõ dở cho khách A rồi bấm sang khách B thì
 * câu đó nằm sẵn trong ô của B và có thể bị gửi nhầm. Giờ mỗi hội thoại có nháp riêng, khôi phục khi quay lại.
 *
 * Nháp giữ trong bộ nhớ và sao lưu vào `sessionStorage` (chỉ sống trong tab này, đóng tab là mất) để tải lại
 * trang không mất chữ đang gõ mà cũng không để lại nội dung chat trên máy dùng chung.
 */

const STORAGE_PREFIX = "omni-chat-drafts:v1:";
const MAX_DRAFTS = 30;
const SAVE_DELAY_MS = 400;

interface DraftEntry {
  text: string;
  updatedAt: number;
}

const cache = new Map<string, Map<string, DraftEntry>>();
const saveTimers = new Map<string, ReturnType<typeof setTimeout>>();

const storageKey = (tenantId: string) => `${STORAGE_PREFIX}${tenantId}`;

function load(tenantId: string): Map<string, DraftEntry> {
  const cached = cache.get(tenantId);
  if (cached) return cached;

  const drafts = new Map<string, DraftEntry>();
  try {
    const raw = window.sessionStorage.getItem(storageKey(tenantId));
    if (raw) {
      const parsed = JSON.parse(raw) as Record<string, DraftEntry>;
      for (const [conversationId, entry] of Object.entries(parsed)) {
        if (typeof entry?.text === "string" && entry.text.length > 0) {
          drafts.set(conversationId, {
            text: entry.text,
            updatedAt: Number(entry.updatedAt) || 0,
          });
        }
      }
    }
  } catch {
    // Không đọc được (trình duyệt chặn lưu trữ, dữ liệu hỏng): bắt đầu với danh sách trống
  }
  cache.set(tenantId, drafts);
  return drafts;
}

function scheduleSave(tenantId: string) {
  const pending = saveTimers.get(tenantId);
  if (pending) clearTimeout(pending);

  saveTimers.set(
    tenantId,
    setTimeout(() => {
      saveTimers.delete(tenantId);
      const drafts = load(tenantId);

      // Chỉ giữ các nháp mới nhất để bộ nhớ không phình mãi
      const newest = [...drafts.entries()]
        .sort((a, b) => b[1].updatedAt - a[1].updatedAt)
        .slice(0, MAX_DRAFTS);
      drafts.clear();
      newest.forEach(([conversationId, entry]) =>
        drafts.set(conversationId, entry),
      );

      try {
        if (drafts.size === 0) {
          window.sessionStorage.removeItem(storageKey(tenantId));
        } else {
          window.sessionStorage.setItem(
            storageKey(tenantId),
            JSON.stringify(Object.fromEntries(drafts)),
          );
        }
      } catch {
        // Đầy bộ nhớ hoặc bị chặn: nháp vẫn còn trong bộ nhớ của tab này
      }
    }, SAVE_DELAY_MS),
  );
}

export function getDraft(tenantId: string, conversationId: string): string {
  if (typeof window === "undefined" || !tenantId || !conversationId) return "";
  return load(tenantId).get(conversationId)?.text ?? "";
}

/** Lưu nháp. Nội dung trống (hoặc chỉ khoảng trắng) nghĩa là xóa nháp. */
export function setDraft(
  tenantId: string,
  conversationId: string,
  text: string,
) {
  if (typeof window === "undefined" || !tenantId || !conversationId) return;

  const drafts = load(tenantId);
  if (text.trim().length === 0) {
    if (!drafts.delete(conversationId)) return;
  } else {
    if (drafts.get(conversationId)?.text === text) return;
    drafts.set(conversationId, { text, updatedAt: Date.now() });
  }
  scheduleSave(tenantId);
}

/**
 * Chế độ "ghi chú nội bộ" của ô soạn tin được giữ khi đổi hội thoại (có chủ ý: gửi nhầm thành ghi chú ít hại
 * hơn để lộ ghi chú cho khách), nên nó sống ở đây chứ không nằm trong state của từng ô soạn.
 */
let privateMode = false;
export const getPrivateMode = () => privateMode;
export const setPrivateMode = (value: boolean) => {
  privateMode = value;
};
