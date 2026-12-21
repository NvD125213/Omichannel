"use client";



import { asText } from "@/lib/i18n/translate";
import { useLocale } from "@/contexts/locale-context";
import { Brain, Pencil, Trash2, UserRoundPen } from "lucide-react";
import { useState } from "react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { PERMISSIONS } from "@/constants/permission";
import { useAuth } from "@/contexts/auth-context";
import {
  useClearConversationMemory,
  useConversationMemory,
  useUpdateConversationMemory,
} from "@/hooks/customer/use-customer-crm";
import type { ConversationMemory } from "@/services/customer/crm-service";
import { convertDateTime } from "@/utils/convert-time";

/**
 * Các mục bot ghi nhớ về khách (khớp `MEMORY_SLOTS` ở backend).
 * `long`: giá trị thường dài hơn bề rộng cột khách hàng nên ô sửa tự giãn dòng thay vì cắt chữ.
 */
const SLOTS = [
  { key: "name", label: "Tên", long: false },
  { key: "company", label: "Công ty", long: true },
  { key: "phone", label: "SĐT", long: false },
  { key: "email", label: "Email", long: false },
  { key: "need", label: "Nhu cầu", long: true },
  { key: "quantity", label: "Quy mô", long: true },
  { key: "budget", label: "Ngân sách", long: true },
  { key: "timeline", label: "Thời gian dự kiến", long: true },
  { key: "preferences", label: "Yêu cầu riêng", long: true },
] as const;

function factValue(memory: ConversationMemory, key: string) {
  return memory.facts.find((fact) => fact.key === key)?.value ?? "";
}

function MemoryEditor({
  memory,
  saving,
  onSave,
  onCancel,
}: {
  memory: ConversationMemory;
  saving: boolean;
  onSave: (changes: { facts: Record<string, string | null>; summary?: string | null }) => void;
  onCancel: () => void;
}) {
  const { tx: i18n } = useLocale();
  const [draft, setDraft] = useState<Record<string, string>>(() => ({
    ...Object.fromEntries(SLOTS.map(({ key }) => [key, factValue(memory, key)])),
    summary: memory.summary ?? "",
  }));

  const submit = () => {
    const facts: Record<string, string | null> = {};
    for (const { key } of SLOTS) {
      const next = draft[key].trim();
      if (next !== factValue(memory, key)) facts[key] = next === "" ? null : next;
    }
    const summary = draft.summary.trim();
    const summaryChanged = summary !== (memory.summary ?? "");
    if (Object.keys(facts).length === 0 && !summaryChanged) {
      onCancel();
      return;
    }
    onSave({ facts, ...(summaryChanged ? { summary: summary === "" ? null : summary } : {}) });
  };

  return (
    <form
      className="space-y-2"
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      {SLOTS.map(({ key, label, long }) => (
        <label key={key} className="block space-y-0.5">
          <span className="text-muted-foreground text-[11px]">{i18n(label)}</span>
          {long ? (
            <Textarea
              value={draft[key]}
              rows={1}
              maxLength={240}
              className="min-h-8 resize-none py-1.5 text-sm"
              onChange={(event) => setDraft((current) => ({ ...current, [key]: event.target.value }))}
              onKeyDown={(event) => {
                // Mục này là một dòng dữ liệu: Enter lưu luôn (bỏ qua lúc đang gõ dấu tiếng Việt), Shift+Enter không xuống dòng
                if (event.key === "Enter" && !event.nativeEvent.isComposing) {
                  event.preventDefault();
                  if (!event.shiftKey) event.currentTarget.form?.requestSubmit();
                }
              }}
            />
          ) : (
            <Input
              value={draft[key]}
              maxLength={240}
              className="h-8 text-sm"
              onChange={(event) => setDraft((current) => ({ ...current, [key]: event.target.value }))}
            />
          )}
        </label>
      ))}
      <label className="block space-y-0.5">
        <span className="text-muted-foreground text-[11px]">{i18n("Tóm tắt các lần trước")}</span>
        <Textarea
          value={draft.summary}
          rows={4}
          maxLength={1000}
          className="resize-none text-sm"
          onChange={(event) => setDraft((current) => ({ ...current, summary: event.target.value }))}
        />
      </label>
      <p className="text-muted-foreground text-[11px]">
        {i18n("Mục bạn sửa sẽ được giữ nguyên, bot không ghi đè lại.")}
      </p>
      <div className="flex justify-end gap-1.5">
        <Button type="button" size="sm" variant="ghost" className="h-8" onClick={onCancel}>
          {i18n("Hủy")}
        </Button>
        <Button type="submit" size="sm" className="h-8" disabled={saving}>
          {saving ? i18n("Đang lưu...") : i18n("Lưu")}
        </Button>
      </div>
    </form>
  );
}

/**
 * Trí nhớ bot đã ghi về khách của hội thoại: thông tin khách tự nói và tóm tắt các lần trước.
 * Bot đọc hồ sơ này để không hỏi lại; nhân viên sửa hoặc xóa khi bot ghi sai.
 */
export function ConversationMemoryCard({
  conversationId,
  tenantId,
}: {
  conversationId: number;
  tenantId?: string;
}) {
  const { tx: i18n } = useLocale();
  const { hasPermission } = useAuth();
  const canEdit = hasPermission(PERMISSIONS.EDIT_CUSTOMER);
  const { data, isLoading } = useConversationMemory(conversationId, tenantId, true);
  const update = useUpdateConversationMemory(conversationId, tenantId);
  const clear = useClearConversationMemory(conversationId, tenantId);
  const [editing, setEditing] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

  if (isLoading) return <Skeleton className="h-20 w-full" />;
  const memory = data?.status_code === 200 ? data.data : null;
  // Lỗi tải trí nhớ không được làm rối cột khách hàng
  if (!memory) return null;

  const isEmpty = memory.facts.length === 0 && !memory.summary;

  return (
    <div className="space-y-2 rounded-md border p-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-muted-foreground flex items-center gap-1.5 text-xs">
          <Brain className="size-3.5" aria-hidden />
          {i18n("Bot đã ghi nhớ")}
        </p>
        {canEdit && !editing && (
          <div className="flex items-center gap-0.5">
            <Button
              type="button"
              size="icon"
              variant="ghost"
              className="size-7"
              aria-label={i18n("Sửa trí nhớ về khách")}
              title={i18n("Sửa")}
              onClick={() => setEditing(true)}
            >
              <Pencil className="size-3.5" />
            </Button>
            {!isEmpty && (
              <Button
                type="button"
                size="icon"
                variant="ghost"
                className="text-destructive hover:text-destructive size-7"
                aria-label={i18n("Xóa trí nhớ về khách")}
                title={i18n("Xóa")}
                onClick={() => setConfirmClear(true)}
              >
                <Trash2 className="size-3.5" />
              </Button>
            )}
          </div>
        )}
      </div>

      {editing ? (
        <MemoryEditor
          memory={memory}
          saving={update.isPending}
          onCancel={() => setEditing(false)}
          onSave={(changes) => update.mutate(changes, { onSuccess: () => setEditing(false) })}
        />
      ) : isEmpty ? (
        <p className="text-muted-foreground text-sm">
          {i18n("Chưa có gì. Thông tin khách tự nói sẽ hiện ở đây sau vài lượt chat.")}
        </p>
      ) : (
        <>
          <dl className="space-y-2.5">
            {SLOTS.filter(({ key }) => factValue(memory, key)).map(({ key, label }) => {
              const staffEdited = memory.facts.find((fact) => fact.key === key)?.by === "staff";
              return (
                <div key={key}>
                  <dt className="text-muted-foreground flex items-center gap-1 text-[11px]">
                    {i18n(label)}
                    {staffEdited && (
                      <span title={i18n("Nhân viên đã sửa")} className="inline-flex">
                        <UserRoundPen className="size-3" aria-label={i18n("Nhân viên đã sửa")} />
                      </span>
                    )}
                  </dt>
                  <dd className="text-sm break-words">{factValue(memory, key)}</dd>
                </div>
              );
            })}
          </dl>
          {memory.summary && (
            <div className="space-y-0.5">
              <p className="text-muted-foreground text-[11px]">{i18n("Tóm tắt các lần trước")}</p>
              <p className="bg-muted/50 rounded-md p-2 text-sm whitespace-pre-line">{memory.summary}</p>
            </div>
          )}
          {memory.updated_at && (
            <p className="text-muted-foreground text-[11px]">
              {i18n("Cập nhật")} {convertDateTime(memory.updated_at, "short").date}
              {memory.conversation_count > 0 ? i18n(" · {conversation_count} hội thoại", { conversation_count: asText(memory.conversation_count) }) : ""}
            </p>
          )}
        </>
      )}

      <ConfirmDialog
        open={confirmClear}
        onOpenChange={setConfirmClear}
        title={i18n("Xóa trí nhớ về khách")}
        description={i18n("Bot sẽ coi khách này như người mới và hỏi lại từ đầu.")}
        confirmText={i18n("Xóa trí nhớ")}
        cancelText={i18n("Hủy")}
        loading={clear.isPending}
        onConfirm={() => clear.mutate(undefined, { onSuccess: () => setConfirmClear(false) })}
      />
    </div>
  );
}
