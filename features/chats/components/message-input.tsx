"use client";



import { asText } from "@/lib/i18n/translate";
import { useLocale } from "@/contexts/locale-context";
import {
  File,
  FileArchive,
  FileCode,
  FileSpreadsheet,
  FileText,
  Film,
  Headphones,
  ImageIcon,
  Paperclip,
  Reply,
  Send,
  Smile,
  StickyNote,
  X,
  Sparkles,
  Zap,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AiThinking } from "@/components/ai-thinking";
import { Button } from "@/components/ui/button";
import { useTypewriter } from "@/hooks/use-typewriter";
import { useMatchMedia } from "@/hooks/use-match-media";
import { useConversationAssist } from "@/hooks/chatwoot/use-conversation-assist";
import { MentionTextarea, useMentionRegistry } from "@/components/mention/mention-textarea";
import { publicGroupApi } from "@/services/chatwoot/zalo-personal";
import { useQuery } from "@tanstack/react-query";
import { cn } from "@/lib/utils";
import {
  useCreateTenantConversationMessage,
  useToggleTenantConversationTyping,
} from "@/hooks/chatwoot/use-chatwoot";
import { useCannedResponses } from "@/hooks/chatwoot/use-canned-responses";
import type { CannedResponse } from "@/services/chatwoot/canned-responses";
import EmojiPicker from "emoji-picker-react";
import type { ReplyDraft } from "../utils/types";
import {
  getDraft,
  getPrivateMode,
  setDraft,
  setPrivateMode,
} from "../utils/chat-drafts";

// Dấu / ở đầu từ đang gõ mở danh sách mẫu; "http://" không khớp vì / đứng sau ký tự khác
const CANNED_TRIGGER = /(?:^|\s)\/([^\s/]*)$/;
const MAX_CANNED_MATCHES = 8;

// ─── file type helpers ────────────────────────────────────────────────────────

const IMAGE_EXTS = new Set([
  "png",
  "jpg",
  "jpeg",
  "gif",
  "webp",
  "svg",
  "bmp",
  "ico",
]);
const AUDIO_EXTS = new Set(["mp3", "wav", "ogg", "flac", "aac", "m4a"]);
const VIDEO_EXTS = new Set(["mp4", "webm", "mkv", "mov", "avi", "wmv"]);
const ARCHIVE_EXTS = new Set(["zip", "rar", "7z", "tar", "gz", "bz2"]);
const CODE_EXTS = new Set([
  "js",
  "ts",
  "tsx",
  "jsx",
  "py",
  "rb",
  "go",
  "java",
  "c",
  "cpp",
  "cs",
  "php",
  "html",
  "css",
  "json",
  "yml",
  "yaml",
  "sh",
]);
const SHEET_EXTS = new Set(["xls", "xlsx", "csv", "ods"]);

type FileKind =
  | "image"
  | "audio"
  | "video"
  | "archive"
  | "code"
  | "sheet"
  | "pdf"
  | "generic";

function getExt(file: File): string {
  return (file.name.split(".").pop() ?? "").toLowerCase();
}

function classifyFile(file: File): FileKind {
  if (file.type.startsWith("image/")) return "image";
  if (file.type.startsWith("audio/")) return "audio";
  if (file.type.startsWith("video/")) return "video";
  if (file.type === "application/pdf") return "pdf";
  const ext = getExt(file);
  if (IMAGE_EXTS.has(ext)) return "image";
  if (AUDIO_EXTS.has(ext)) return "audio";
  if (VIDEO_EXTS.has(ext)) return "video";
  if (ARCHIVE_EXTS.has(ext)) return "archive";
  if (CODE_EXTS.has(ext)) return "code";
  if (SHEET_EXTS.has(ext)) return "sheet";
  return "generic";
}

function readableSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

const KIND_ICON: Record<FileKind, React.ElementType> = {
  image: ImageIcon,
  audio: Headphones,
  video: Film,
  archive: FileArchive,
  code: FileCode,
  sheet: FileSpreadsheet,
  pdf: FileText,
  generic: File,
};

const KIND_COLOR: Record<FileKind, string> = {
  image: "text-sky-500 bg-sky-50 dark:bg-sky-950/40",
  audio: "text-purple-500 bg-purple-50 dark:bg-purple-950/40",
  video: "text-pink-500 bg-pink-50 dark:bg-pink-950/40",
  archive: "text-amber-500 bg-amber-50 dark:bg-amber-950/40",
  code: "text-emerald-500 bg-emerald-50 dark:bg-emerald-950/40",
  sheet: "text-green-500 bg-green-50 dark:bg-green-950/40",
  pdf: "text-red-500 bg-red-50 dark:bg-red-950/40",
  generic: "text-muted-foreground bg-muted",
};

// ─── staged file entry ────────────────────────────────────────────────────────

interface StagedFile {
  id: string;
  file: File;
  kind: FileKind;
  previewUrl: string | null; // object URL for images
}

// ─── tệp đính kèm đang chờ gửi, giữ theo từng hội thoại ───────────────────────

const MAX_STAGED_DRAFTS = 6;
/** Khóa `tenantId:conversationId` → tệp đã chọn nhưng chưa gửi. Chỉ ở bộ nhớ, giữ vài hội thoại gần nhất. */
const stagedFileDrafts = new Map<string, StagedFile[]>();

function saveStagedFiles(key: string, files: StagedFile[]) {
  stagedFileDrafts.delete(key); // xóa rồi thêm lại để đưa về cuối (mới nhất)
  if (files.length === 0) return;
  stagedFileDrafts.set(key, files);

  while (stagedFileDrafts.size > MAX_STAGED_DRAFTS) {
    const oldestKey = stagedFileDrafts.keys().next().value as string;
    stagedFileDrafts.get(oldestKey)?.forEach((file) => {
      if (file.previewUrl) URL.revokeObjectURL(file.previewUrl);
    });
    stagedFileDrafts.delete(oldestKey);
  }
}

// ─── component ────────────────────────────────────────────────────────────────

interface MessageInputProps {
  tenantId: string;
  conversationId: string;
  onSendMessage: (content: string) => void;
  /** Tên khách để điền {{ten}} trong tin nhắn nhanh */
  contactName?: string;
  /** Hội thoại là nhóm Zalo cá nhân: gõ @ để nhắc thành viên nhóm (tin gửi đi), đồng nghiệp (ghi chú nội bộ) */
  isZaloGroup?: boolean;
  disabled?: boolean;
  placeholder?: string;
  replyDraft?: ReplyDraft | null;
  onClearReply?: () => void;
  /** Gọi trước khi gửi để hiển thị tin nhắn optimistic */
  onBeforeSend?: (tempId: string, content: string, filesCount: number) => void;
  /** Gọi sau khi API trả về: succeeded=true hoặc false kèm hàm retry */
  onSendResult?: (
    tempId: string,
    succeeded: boolean,
    retry?: () => Promise<void>,
  ) => void;
}

export function MessageInput({
  tenantId,
  conversationId,
  onSendMessage,
  contactName,
  isZaloGroup = false,
  disabled = false,
  placeholder = "Nhập tin nhắn...",
  replyDraft = null,
  onClearReply,
  onBeforeSend,
  onSendResult,
}: MessageInputProps) {
  const { tx: i18n } = useLocale();
  // Màn hình trò chuyện gắn `key` theo hội thoại nên mỗi hội thoại có một ô soạn riêng; nháp và tệp
  // đính kèm được khôi phục từ nơi lưu theo hội thoại, tránh gửi nhầm nội dung gõ dở cho khách khác.
  const draftKey = `${tenantId}:${conversationId}`;
  const [message, setMessage] = useState(() => getDraft(tenantId, conversationId));
  const { type: typeMessage, stop: stopTyping } = useTypewriter(setMessage);
  // Điện thoại / máy cảm ứng: Enter xuống dòng (bàn phím ảo không có Shift), gửi bằng nút Gửi
  const isTouchInput = useMatchMedia("(pointer: coarse)");
  const numericConversationId = Number(conversationId);
  const canSuggest = Number.isInteger(numericConversationId);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const suggestReply = useConversationAssist<{ text: string }>(
    tenantId,
    numericConversationId,
    "suggest_reply",
    (data) => {
      typeMessage(data.text);
      textareaRef.current?.focus();
    },
  );
  const [stagedFiles, setStagedFiles] = useState<StagedFile[]>(
    () => stagedFileDrafts.get(draftKey) ?? [],
  );
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  // Giữ chế độ ghi chú khi đổi hội thoại: gửi nhầm thành ghi chú ít hại hơn lộ ghi chú cho khách
  const [isPrivate, setIsPrivate] = useState(getPrivateMode);
  const mentions = useMentionRegistry();
  // Thành viên nhóm Zalo để gợi ý khi trả lời trong nhóm (trang đầu, trưởng/phó nhóm đứng trước)
  const { data: zaloMembers } = useQuery({
    queryKey: ["zalo-group", "public", tenantId, conversationId, "mention-members"],
    enabled: isZaloGroup && !!tenantId && !!conversationId,
    staleTime: 5 * 60_000,
    queryFn: async () => {
      const res = await publicGroupApi(tenantId, Number(conversationId)).detail(0);
      if (res.status_code >= 400) return [];
      return res.data.members
        .filter((m) => !m.is_me && m.name)
        .map((m) => ({ id: m.id, name: m.name as string, avatar: m.avatar }));
    },
  });
  const [cannedQuery, setCannedQuery] = useState<string | null>(null);
  const [cannedIndex, setCannedIndex] = useState(0);

  const emojiContainerRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isTypingActiveRef = useRef(false);

  const { mutateAsync: createTenantConversationMessageAsync } =
    useCreateTenantConversationMessage();
  const { mutate: toggleTenantConversationTyping } =
    useToggleTenantConversationTyping();

  const { data: cannedResponses } = useCannedResponses(
    tenantId,
    cannedQuery !== null,
  );
  const cannedMatches = useMemo(() => {
    if (cannedQuery === null) return [];
    const keyword = cannedQuery.toLowerCase();
    return (cannedResponses ?? [])
      .filter(
        (item) =>
          item.short_code.toLowerCase().includes(keyword) ||
          item.content.toLowerCase().includes(keyword),
      )
      .slice(0, MAX_CANNED_MATCHES);
  }, [cannedQuery, cannedResponses]);

  const isComposerDisabled = disabled;
  const canSend =
    !isComposerDisabled &&
    (message.trim().length > 0 || stagedFiles.length > 0);

  // Lưu nháp theo hội thoại mỗi khi nội dung / tệp đổi (rời hội thoại rồi quay lại vẫn còn)
  useEffect(() => {
    setDraft(tenantId, conversationId, message);
  }, [tenantId, conversationId, message]);

  useEffect(() => {
    saveStagedFiles(draftKey, stagedFiles);
  }, [draftKey, stagedFiles]);

  const clearTypingTimeout = useCallback(() => {
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = null;
    }
  }, []);

  const emitTypingStatus = useCallback(
    (status: "on" | "off") => {
      if (!tenantId.trim() || !conversationId.trim()) return;
      toggleTenantConversationTyping({
        tenantId,
        conversationId,
        data: { typing_status: status },
      });
    },
    [conversationId, tenantId, toggleTenantConversationTyping],
  );

  const scheduleTypingOff = useCallback(() => {
    clearTypingTimeout();
    typingTimeoutRef.current = setTimeout(() => {
      if (isTypingActiveRef.current) {
        emitTypingStatus("off");
        isTypingActiveRef.current = false;
      }
    }, 10000);
  }, [clearTypingTimeout, emitTypingStatus]);

  useEffect(() => {
    return () => {
      clearTypingTimeout();
      if (isTypingActiveRef.current) {
        emitTypingStatus("off");
        isTypingActiveRef.current = false;
      }
    };
  }, [clearTypingTimeout, emitTypingStatus]);

  // emoji click-outside / escape
  useEffect(() => {
    if (!showEmojiPicker) return;
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (!emojiContainerRef.current?.contains(target))
        setShowEmojiPicker(false);
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setShowEmojiPicker(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [showEmojiPicker]);

  // Build reply attributes (memoised)
  const replyAttributes = useMemo(() => {
    if (!replyDraft) return {};
    const id = Number.parseInt(String(replyDraft.messageId), 10);
    if (!Number.isFinite(id)) return {};
    return { in_reply_to: id, in_reply_to_external_id: null as string | null };
  }, [replyDraft]);

  const afterSend = useCallback(
    (sentContent: string) => {
      onSendMessage(sentContent);
      setMessage("");
      setStagedFiles((prev) => {
        prev.forEach((f) => {
          if (f.previewUrl) URL.revokeObjectURL(f.previewUrl);
        });
        return [];
      });
      onClearReply?.();
      clearTypingTimeout();
      if (isTypingActiveRef.current) {
        emitTypingStatus("off");
        isTypingActiveRef.current = false;
      }
      const textarea = textareaRef.current;
      if (textarea) {
        textarea.style.height = "auto";
      }
    },
    [clearTypingTimeout, emitTypingStatus, onClearReply, onSendMessage],
  );

  const handleSendMessage = useCallback(async () => {
    const trimmedMessage = message.trim();
    if (!canSend || !tenantId.trim() || !conversationId.trim()) return;

    // Chụp snapshot dữ liệu trước khi clear input; "@Tên" đã chọn thành mã nhắc tên
    const capturedContent = mentions.encode(trimmedMessage);
    const capturedFiles = stagedFiles.map((sf) => sf.file);
    const capturedReplyAttrs = { ...replyAttributes };
    const capturedPrivate = isPrivate;
    const tempId = `opt-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

    // Thông báo hiển thị optimistic message ngay lập tức
    onBeforeSend?.(tempId, capturedContent, capturedFiles.length);

    // Xoá input ngay (optimistic clear)
    afterSend(trimmedMessage);

    // Hàm thực hiện request – có thể gọi lại khi retry
    const executeRequest = async () => {
      if (capturedFiles.length > 0) {
        const formData = new FormData();
        formData.append("content", capturedContent);
        formData.append("message_type", "outgoing");
        formData.append("private", String(capturedPrivate));
        formData.append("content_type", "text");
        if ("in_reply_to" in capturedReplyAttrs) {
          formData.append(
            "content_attributes[in_reply_to]",
            String(capturedReplyAttrs.in_reply_to),
          );
          formData.append("content_attributes[in_reply_to_external_id]", "");
        }
        capturedFiles.forEach((file) => formData.append("attachments[]", file));
        await createTenantConversationMessageAsync({
          tenantId,
          conversationId,
          data: formData,
        });
      } else {
        if (!capturedContent) return;
        await createTenantConversationMessageAsync({
          tenantId,
          conversationId,
          data: {
            content: capturedContent,
            message_type: "outgoing",
            private: capturedPrivate,
            content_type: "text",
            content_attributes: capturedReplyAttrs,
          },
        });
      }
    };

    try {
      await executeRequest();
      onSendResult?.(tempId, true);
    } catch {
      // Báo thất bại, truyền hàm retry
      onSendResult?.(tempId, false, async () => {
        try {
          await executeRequest();
          onSendResult?.(tempId, true);
        } catch {
          onSendResult?.(tempId, false);
        }
      });
    }
  }, [
    afterSend,
    canSend,
    conversationId,
    createTenantConversationMessageAsync,
    isPrivate,
    message,
    onBeforeSend,
    onSendResult,
    replyAttributes,
    stagedFiles,
    tenantId,
  ]);

  const updateCannedQuery = (value: string, caret: number) => {
    const match = CANNED_TRIGGER.exec(value.slice(0, caret));
    setCannedQuery(match ? match[1] : null);
    setCannedIndex(0);
  };

  const resizeTextarea = () => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 140)}px`;
    }
  };

  // Có nháp khôi phục thì ô nhập phải cao đúng với nội dung ngay từ đầu
  useEffect(() => {
    if (textareaRef.current && textareaRef.current.value) resizeTextarea();
  }, []);

  const applyCannedResponse = (item: CannedResponse) => {
    const textarea = textareaRef.current;
    const caret = textarea?.selectionStart ?? message.length;
    const start = message.slice(0, caret).lastIndexOf("/");
    const nextCaret =
      start + item.content.replaceAll("{{ten}}", contactName ?? "bạn").length;
    const text = item.content.replaceAll("{{ten}}", contactName ?? "bạn");
    setMessage(message.slice(0, start) + text + message.slice(caret));
    setCannedQuery(null);
    requestAnimationFrame(() => {
      textarea?.focus();
      textarea?.setSelectionRange(nextCaret, nextCaret);
      resizeTextarea();
    });
  };

  const handleCannedKey = (e: React.KeyboardEvent) => {
    const count = cannedMatches.length;
    switch (e.key) {
      case "ArrowDown":
        setCannedIndex((index) => (index + 1) % count);
        break;
      case "ArrowUp":
        setCannedIndex((index) => (index - 1 + count) % count);
        break;
      case "Tab":
      case "Enter":
        if (e.key === "Enter" && e.shiftKey) return false;
        applyCannedResponse(cannedMatches[Math.min(cannedIndex, count - 1)]);
        break;
      case "Escape":
        setCannedQuery(null);
        break;
      default:
        return false;
    }
    e.preventDefault();
    return true;
  };

  const togglePrivate = () => {
    if (!isPrivate && isTypingActiveRef.current) {
      clearTypingTimeout();
      emitTypingStatus("off");
      isTypingActiveRef.current = false;
    }
    const next = !isPrivate;
    setIsPrivate(next);
    setPrivateMode(next);
    textareaRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (cannedMatches.length > 0 && handleCannedKey(e)) return;
    if (e.key === "Enter" && !e.shiftKey && !isTouchInput) {
      e.preventDefault();
      void handleSendMessage();
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const value = e.target.value;
    setMessage(value);
    updateCannedQuery(value, e.target.selectionStart ?? value.length);
    // Ghi chú nội bộ không báo "đang nhập" cho khách
    if (!isComposerDisabled && !isPrivate) {
      if (value.trim().length > 0) {
        if (!isTypingActiveRef.current) {
          emitTypingStatus("on");
          isTypingActiveRef.current = true;
        }
        scheduleTypingOff();
      } else if (isTypingActiveRef.current) {
        clearTypingTimeout();
        emitTypingStatus("off");
        isTypingActiveRef.current = false;
      }
    }
    resizeTextarea();
  };

  const handlePickFile = useCallback(() => {
    if (isComposerDisabled) return;
    fileInputRef.current?.click();
  }, [isComposerDisabled]);

  const handleFileChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const selected = e.target.files ? Array.from(e.target.files) : [];
      e.target.value = "";
      if (selected.length === 0) return;

      const newEntries: StagedFile[] = selected.map((file) => {
        const kind = classifyFile(file);
        const previewUrl = kind === "image" ? URL.createObjectURL(file) : null;
        return {
          id: `${file.name}-${file.lastModified}-${Math.random()}`,
          file,
          kind,
          previewUrl,
        };
      });

      setStagedFiles((prev) => [...prev, ...newEntries]);
    },
    [],
  );

  const removeFile = useCallback((id: string) => {
    setStagedFiles((prev) => {
      const removed = prev.find((f) => f.id === id);
      if (removed?.previewUrl) URL.revokeObjectURL(removed.previewUrl);
      return prev.filter((f) => f.id !== id);
    });
  }, []);

  return (
    <div className="shrink-0 border-t bg-transparent px-3 py-2">
      {/* Reply strip */}
      {replyDraft ? (
        <div className="mb-1.5 flex items-center gap-2 rounded-lg border border-primary/20 bg-primary/5 px-2.5 py-1.5">
          <Reply className="size-3.5 shrink-0 text-primary" />
          <div className="min-w-0 flex-1 truncate">
            <span className="text-xs font-medium text-primary">
              {replyDraft.senderLabel}
            </span>
            <span className="mx-1 text-xs text-muted-foreground">·</span>
            <span className="text-xs text-muted-foreground truncate">
              {replyDraft.preview || "—"}
            </span>
          </div>
          <button
            type="button"
            onClick={() => onClearReply?.()}
            className="ml-1 shrink-0 rounded p-0.5 text-muted-foreground hover:text-foreground transition-colors"
            aria-label={i18n("Hủy trích dẫn")}
          >
            <X className="size-3.5" />
          </button>
        </div>
      ) : null}

      {/* Staged attachments preview */}
      {stagedFiles.length > 0 && (
        <div className="mb-1.5 flex flex-wrap gap-1.5 rounded-lg border border-border/60 bg-muted/30 p-1.5">
          {stagedFiles.map(({ id, file, kind, previewUrl }) => {
            const Icon = KIND_ICON[kind];
            return (
              <div
                key={id}
                className={cn(
                  "group relative flex items-center gap-1.5 rounded-md border border-border/50 bg-background px-2 py-1 text-xs",
                  "max-w-[180px] min-w-0",
                )}
              >
                {/* Thumbnail or icon */}
                {previewUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={previewUrl}
                    alt={file.name}
                    className="size-8 shrink-0 rounded object-cover"
                  />
                ) : (
                  <span
                    className={cn(
                      "flex size-8 shrink-0 items-center justify-center rounded",
                      KIND_COLOR[kind],
                    )}
                  >
                    <Icon className="size-4" />
                  </span>
                )}

                {/* Name + size */}
                <div className="min-w-0 flex-1 overflow-hidden">
                  <p
                    className="truncate font-medium leading-tight text-foreground"
                    title={file.name}
                  >
                    {file.name}
                  </p>
                  <p className="text-[10px] text-muted-foreground">
                    {readableSize(file.size)}
                  </p>
                </div>

                {/* Remove button */}
                <button
                  type="button"
                  onClick={() => removeFile(id)}
                  className="ml-0.5 shrink-0 rounded p-0.5 text-muted-foreground opacity-0 transition-all group-hover:opacity-100 hover:text-destructive"
                  aria-label={i18n("Xóa {name}", { name: asText(file.name) })}
                >
                  <X className="size-3" />
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Private note strip */}
      {isPrivate && (
        <div className="mb-1.5 flex items-center gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-1.5 text-xs font-medium text-amber-700 dark:text-amber-400">
          <StickyNote className="size-3.5 shrink-0" />
          {i18n("Ghi chú nội bộ: khách hàng không nhìn thấy nội dung này")}
        </div>
      )}

      {/* Input row */}
      <div className="relative">
      {cannedQuery !== null && (
        <ul
          role="listbox"
          aria-label={i18n("Tin nhắn nhanh")}
          className="bg-popover absolute right-0 bottom-full left-0 z-50 mb-1.5 max-h-64 overflow-y-auto rounded-lg border p-1 shadow-md"
        >
          {cannedMatches.map((item, index) => (
            <li key={item.id} role="option" aria-selected={index === cannedIndex}>
              <button
                type="button"
                className={cn(
                  "w-full rounded-md px-2 py-1.5 text-left text-sm",
                  index === cannedIndex ? "bg-accent" : "hover:bg-accent/60",
                )}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => applyCannedResponse(item)}
              >
                <span className="font-medium">/{item.short_code}</span>
                <span className="text-muted-foreground ml-2 line-clamp-1 text-xs">
                  {item.content}
                </span>
              </button>
            </li>
          ))}
          {cannedMatches.length === 0 && (
            <li className="text-muted-foreground px-2 py-2 text-sm">
              {i18n("Chưa có tin nhắn nhanh phù hợp.")}
            </li>
          )}
          <li className="border-t pt-1">
            <Link
              href="/settings/canned-response"
              className="text-muted-foreground hover:text-foreground block px-2 py-1 text-xs"
            >
              {i18n("Thiết lập tin nhắn nhanh")}
            </Link>
          </li>
        </ul>
      )}
      <div
        className={cn(
          "flex flex-wrap items-end gap-2 rounded-xl border bg-muted/30 px-3 py-2 transition-colors",
          "focus-within:border-primary/40 focus-within:bg-background",
          isPrivate &&
            "border-amber-500/40 bg-amber-500/5 focus-within:border-amber-500/60 focus-within:bg-amber-500/5",
        )}
      >
        {/* Hidden file input */}
        <input
          ref={fileInputRef}
          type="file"
          className="hidden"
          multiple
          onChange={handleFileChange}
        />

        {/* Attach button */}
        <Button
          type="button"
          variant="ghost"
          size="icon"
          disabled={isComposerDisabled}
          onClick={handlePickFile}
          className="mb-0.5 size-7 shrink-0 text-muted-foreground hover:text-foreground"
          aria-label={i18n("Đính kèm tệp")}
        >
          <Paperclip className="size-4" />
        </Button>

        {/* Private note toggle */}
        <Button
          type="button"
          variant="ghost"
          size="icon"
          disabled={isComposerDisabled}
          onClick={togglePrivate}
          className={cn(
            "mb-0.5 size-7 shrink-0 text-muted-foreground hover:text-foreground",
            isPrivate && "text-amber-600 hover:text-amber-600 dark:text-amber-400",
          )}
          aria-pressed={isPrivate}
          aria-label={i18n("Ghi chú nội bộ")}
          title={i18n("Ghi chú nội bộ")}
        >
          <StickyNote className="size-4" />
        </Button>

        {suggestReply.isPending && (
          <AiThinking
            className="order-first basis-full px-1"
            steps={[
              "Đang đọc hội thoại...",
              "Đang tìm trong kiến thức doanh nghiệp...",
              "Đang soạn câu trả lời...",
            ]}
          />
        )}

        {/* Textarea */}
        <MentionTextarea
          registry={mentions}
          scheme={isPrivate ? "user" : "zalo"}
          candidates={isPrivate ? undefined : (zaloMembers ?? [])}
          disabledMentions={!isPrivate && !isZaloGroup}
          wrapperClassName={cn(suggestReply.isPending && "hidden", "order-first basis-full")}
          ref={textareaRef}
          data-chat-composer=""
          placeholder={
            isPrivate
              ? i18n("Viết ghi chú nội bộ... (gõ @ để nhắc đồng nghiệp)")
              : isTouchInput
                ? i18n(placeholder)
                : i18n("{placeholder} (gõ / để chọn mẫu)", { placeholder: asText(placeholder) })
          }
          value={message}
          onChange={(event) => {
            stopTyping();
            handleChange(event);
          }}
          onKeyDown={(event) => {
            if (event.altKey && event.key.toLowerCase() === "g") {
              event.preventDefault();
              if (canSuggest && !isPrivate) suggestReply.mutate();
              return;
            }
            handleKeyDown(event);
          }}
          disabled={isComposerDisabled}
          rows={1}
          className={cn(suggestReply.isPending && "hidden", "order-first min-h-0 w-full basis-full resize-none border-0 bg-transparent py-1 text-sm shadow-none focus-visible:ring-0 placeholder:text-muted-foreground/60 disabled:cursor-not-allowed")}
        />

        <Button
          type="button"
          variant="ghost"
          size="icon"
          disabled={isComposerDisabled}
          onClick={() => {
            setCannedQuery((current) => (current === null ? "" : null));
            setCannedIndex(0);
          }}
          className="mb-0.5 size-7 shrink-0 text-muted-foreground hover:text-foreground"
          aria-label={i18n("Tin nhắn nhanh")}
          title={i18n("Tin nhắn nhanh (gõ /)")}
        >
          <Zap className="size-4" />
        </Button>

        <span className="ml-auto" />
        {canSuggest && !isPrivate && (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            disabled={isComposerDisabled || suggestReply.isPending}
            onClick={() => suggestReply.mutate()}
            className="mb-0.5 size-7 shrink-0 text-muted-foreground hover:text-foreground"
            aria-label={i18n("Gợi ý trả lời bằng AI")}
            title={i18n("Gợi ý trả lời bằng AI (Alt+G). Bạn xem lại trước khi gửi.")}
          >
            <Sparkles
              className={suggestReply.isPending ? "size-4 animate-pulse" : "size-4"}
            />
          </Button>
        )}

        {/* Emoji picker */}
        <div ref={emojiContainerRef} className="relative shrink-0">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            disabled={isComposerDisabled}
            onClick={() => setShowEmojiPicker((prev) => !prev)}
            className="mb-0.5 size-7 text-muted-foreground hover:text-foreground"
            aria-expanded={showEmojiPicker}
            aria-haspopup="dialog"
            aria-label={i18n("Mở bảng emoji")}
          >
            <Smile className="size-4" />
          </Button>

          {showEmojiPicker && (
            <div className="absolute bottom-9 right-0 z-50">
              <EmojiPicker
                onEmojiClick={(emoji) =>
                  setMessage((prev) => prev + emoji.emoji)
                }
              />
            </div>
          )}
        </div>

        {/* Send button */}
        <Button
          type="button"
          size="icon"
          disabled={!canSend}
          onClick={() => {
            void handleSendMessage();
          }}
          className={cn(
            "mb-0.5 size-7 shrink-0 rounded-lg transition-all",
            canSend ? "opacity-100" : "opacity-40",
          )}
          aria-label={i18n("Gửi (Enter)")}
        >
          <Send className="size-3.5" />
        </Button>
      </div>
      </div>
    </div>
  );
}
