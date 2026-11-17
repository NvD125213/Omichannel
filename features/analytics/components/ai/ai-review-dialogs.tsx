"use client";



import { asText } from "@/lib/i18n/translate";
import { useLocale } from "@/contexts/locale-context";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ExternalLink, Pencil, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { formatDateTime, formatNumber, formatPercent } from "@/features/analytics/lib/format";
import { channelLabel } from "@/features/analytics/lib/labels";
import {
  type AiReviewItem,
  saveAiSessionReview,
  undoAiSessionReview,
} from "@/services/analytics/service";
import type {
  TaxonomyKind,
  TaxonomyLabel,
  TaxonomyStatus,
} from "@/services/chatbot-kg-core/interfaces";
import { chatbotKgCoreService } from "@/services/chatbot-kg-core/v1/service";

export const taxonomyKey = (graphId: string) => ["chatbot-kg-core", "taxonomy", graphId] as const;

export const KIND_LABEL: Record<TaxonomyKind, string> = {
  segment: "Phân khúc",
  topic: "Chủ đề",
};

const STATUS_LABEL: Record<TaxonomyStatus, string> = {
  approved: "Đang dùng",
  pending: "AI đề xuất",
  rejected: "Đã từ chối",
};

const NO_SEGMENT = "__none";

function errorMessage(error: unknown, fallback: string) {
  if (error instanceof Error && error.message && !error.message.startsWith("Request failed")) {
    return error.message;
  }
  const detail = (error as { response?: { data?: { detail?: unknown } } })?.response?.data?.detail;
  return typeof detail === "string" ? detail : fallback;
}

function useRefreshReports() {
  const queryClient = useQueryClient();
  return () => {
    void queryClient.invalidateQueries({ queryKey: ["analytics"] });
  };
}

/* ------------------------------------------------------------------ */
/* Thêm, sửa hoặc duyệt một nhãn                                       */
/* ------------------------------------------------------------------ */

export function LabelDialog({
  graphId,
  label,
  kind: initialKind = "topic",
  approve = false,
  onClose,
  onSaved,
}: {
  graphId: string;
  /** Có nhãn thì là sửa; không có thì là thêm mới */
  label?: TaxonomyLabel;
  kind?: TaxonomyKind;
  /** Duyệt nhãn AI đề xuất: lưu đồng thời chuyển sang "Đang dùng" */
  approve?: boolean;
  onClose: () => void;
  onSaved?: (label: TaxonomyLabel) => void;
}) {
  const { tx: i18n } = useLocale();
  const queryClient = useQueryClient();
  const [kind, setKind] = useState<TaxonomyKind>(label?.kind ?? initialKind);
  const [name, setName] = useState(label?.name ?? "");
  const [description, setDescription] = useState(label?.description ?? "");
  const [examples, setExamples] = useState(() => {
    const list = [...(label?.examples ?? [])];
    const sample = label?.proposed_from?.sample;
    if (approve && sample && !list.includes(sample)) list.push(sample);
    return list.join("\n");
  });

  const save = useMutation({
    mutationFn: async () => {
      const body = {
        name: name.trim(),
        description: description.trim() || null,
        examples: examples
          .split("\n")
          .map((line) => line.trim())
          .filter(Boolean)
          .slice(0, 10),
      };
      if (label) {
        return chatbotKgCoreService.updateTaxonomyLabel(graphId, label.id, {
          ...body,
          ...(approve ? { status: "approved" as const } : {}),
        });
      }
      return chatbotKgCoreService.createTaxonomyLabel(graphId, { ...body, kind, status: "approved" });
    },
    onSuccess: (saved) => {
      toast.success(
        approve
          ? `Đã duyệt nhãn "${saved.name}", AI sẽ dùng nhãn này từ phiên sau`
          : label
            ? "Đã lưu nhãn"
            : `Đã thêm ${KIND_LABEL[saved.kind].toLowerCase()} "${saved.name}"`,
      );
      void queryClient.invalidateQueries({ queryKey: taxonomyKey(graphId) });
      onSaved?.(saved);
      onClose();
    },
    onError: (error) => toast.error(errorMessage(error, "Chưa lưu được nhãn. Bạn thử lại nhé.")),
  });

  const title = approve ? "Duyệt nhãn AI đề xuất" : label ? "Sửa nhãn" : "Thêm nhãn phân loại";
  const renamed = Boolean(label && label.status === "approved" && name.trim() !== label.name);

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>
            {i18n("AI dựa vào tên, mô tả và câu ví dụ để xếp phiên chat vào nhãn. Mô tả càng rõ thì AI càng ít phải hỏi lại.")}
          </DialogDescription>
        </DialogHeader>
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            if (name.trim()) save.mutate();
          }}
        >
          {!label && (
            <div className="space-y-2">
              <Label>{i18n("Loại nhãn")}</Label>
              <Select value={kind} onValueChange={(value) => setKind(value as TaxonomyKind)}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="topic">{i18n("Chủ đề: khách hỏi về việc gì")}</SelectItem>
                  <SelectItem value="segment">{i18n("Phân khúc: khách là ai")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}
          <div className="space-y-2">
            <Label htmlFor="label-name">{i18n("Tên nhãn")}</Label>
            <Input
              id="label-name"
              value={name}
              maxLength={200}
              onChange={(event) => setName(event.target.value)}
              placeholder={kind === "topic" ? i18n("Ví dụ: Tổng đài ảo") : i18n("Ví dụ: Doanh nghiệp SME")}
              autoFocus
            />
            {renamed && (
              <p className="text-muted-foreground text-xs">
                {i18n("Các phiên đã duyệt trước đây vẫn giữ tên cũ trong báo cáo.")}
              </p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="label-description">{i18n("Mô tả")}</Label>
            <Textarea
              id="label-description"
              rows={2}
              maxLength={1000}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder={i18n("Khi nào một phiên thuộc nhãn này")}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="label-examples">{i18n("Câu ví dụ của khách")}</Label>
            <Textarea
              id="label-examples"
              rows={3}
              value={examples}
              onChange={(event) => setExamples(event.target.value)}
              placeholder={i18n("Mỗi dòng một câu, tối đa 10 câu")}
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              {i18n("Hủy")}
            </Button>
            <Button type="submit" disabled={!name.trim() || save.isPending}>
              {save.isPending ? i18n("Đang lưu...") : approve ? i18n("Duyệt và dùng nhãn") : i18n("Lưu")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/* ------------------------------------------------------------------ */
/* Chọn phân loại đúng cho một phiên                                   */
/* ------------------------------------------------------------------ */

export function ReviewSessionDialog({
  graphId,
  item,
  labels,
  onClose,
}: {
  graphId: string;
  item: AiReviewItem;
  labels: TaxonomyLabel[];
  onClose: () => void;
}) {
  const { tx: i18n } = useLocale();
  const refresh = useRefreshReports();
  const approved = useMemo(() => labels.filter((label) => label.status === "approved"), [labels]);
  const segments = approved.filter((label) => label.kind === "segment");
  const topics = approved.filter((label) => label.kind === "topic");
  const approvedNames = new Set(approved.map((label) => label.name));

  const [segment, setSegment] = useState<string>(
    item.segment && approvedNames.has(item.segment) ? item.segment : NO_SEGMENT,
  );
  const [picked, setPicked] = useState<string[]>(
    item.topics.map((row) => row.topic).filter((name) => approvedNames.has(name)),
  );
  const [creating, setCreating] = useState<TaxonomyKind | null>(null);
  const sessionId = item.session_id ?? "";

  const save = useMutation({
    mutationFn: () =>
      saveAiSessionReview(sessionId, {
        segment: segment === NO_SEGMENT ? null : segment,
        topics: picked,
        ai_segment: item.segment,
        ai_topics: item.topics.map((row) => row.topic),
      }),
    onSuccess: () => {
      refresh();
      toast.success(i18n("Đã lưu phân loại, báo cáo dùng phân loại này thay cho AI"), {
        action: {
          label: i18n("Hoàn tác"),
          onClick: () => {
            undoAiSessionReview(sessionId)
              .then(() => {
                refresh();
                toast.success(i18n("Đã hoàn tác, phiên quay lại hàng chờ duyệt"));
              })
              .catch((error) => toast.error(errorMessage(error, "Chưa hoàn tác được.")));
          },
        },
      });
      onClose();
    },
    onError: (error) => toast.error(errorMessage(error, "Chưa lưu được phân loại. Bạn thử lại nhé.")),
  });

  const toggleTopic = (name: string, on: boolean) =>
    setPicked((current) => (on ? [...current, name] : current.filter((topic) => topic !== name)));

  return (
    <>
      <Dialog open={creating === null} onOpenChange={(open) => !open && onClose()}>
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>{i18n("Phân loại phiên chat")}</DialogTitle>
            <DialogDescription>
              {i18n("Chọn phân khúc và chủ đề đúng. Báo cáo AI sẽ dùng lựa chọn của bạn thay cho AI.")}
            </DialogDescription>
          </DialogHeader>

          <div className="bg-muted/40 space-y-2 rounded-lg border p-3 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-medium tabular-nums">
                {i18n("Phiên")} {item.session_id ?? "—"}
                <span className="text-muted-foreground font-normal">
                  {" "}· {item.channel ? channelLabel(item.channel) : "—"} · {formatNumber(item.turns)} {i18n("lượt ·")}{" "}
                  {formatDateTime(item.last_seen)}
                </span>
              </span>
              {item.conversation_id !== null && (
                <Link
                  href={`/chats?conversation_id=${item.conversation_id}`}
                  target="_blank"
                  className="text-primary inline-flex items-center gap-1 text-xs font-medium hover:underline"
                >
                  {i18n("Xem hội thoại")} <ExternalLink className="size-3" aria-hidden />
                </Link>
              )}
            </div>
            <dl className="text-muted-foreground grid grid-cols-[6rem_1fr] gap-x-2 gap-y-1 text-xs">
              <dt>{i18n("AI xếp phân khúc")}</dt>
              <dd className="text-foreground">
                {item.segment ?? i18n("Chưa phân loại")}
                {item.segment_confidence !== null && item.segment && (
                  <span className="text-muted-foreground"> ({formatPercent(item.segment_confidence * 100, 0)} {i18n("tự tin)")}</span>
                )}
              </dd>
              <dt>{i18n("AI xếp chủ đề")}</dt>
              <dd className="text-foreground">
                {item.topics.length === 0
                  ? i18n("Không khớp chủ đề nào")
                  : item.topics
                      .map((row) => `${row.topic} (${formatPercent(row.score * 100, 0)})`)
                      .join(", ")}
              </dd>
            </dl>
          </div>

          <div className="space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label>{i18n("Phân khúc khách")}</Label>
                <Button type="button" variant="ghost" size="sm" className="h-7" onClick={() => setCreating("segment")}>
                  <Plus className="size-3.5" /> {i18n("Thêm phân khúc")}
                </Button>
              </div>
              <Select value={segment} onValueChange={setSegment}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NO_SEGMENT}>{i18n("Không thuộc phân khúc nào")}</SelectItem>
                  {segments.map((label) => (
                    <SelectItem key={label.id} value={label.name}>
                      {label.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label>{i18n("Chủ đề khách hỏi")}</Label>
                <Button type="button" variant="ghost" size="sm" className="h-7" onClick={() => setCreating("topic")}>
                  <Plus className="size-3.5" /> {i18n("Thêm chủ đề")}
                </Button>
              </div>
              {topics.length === 0 ? (
                <p className="text-muted-foreground rounded-lg border border-dashed p-3 text-xs">
                  {i18n("Chưa có chủ đề nào. Bấm “Thêm chủ đề” để tạo.")}
                </p>
              ) : (
                <div className="grid max-h-56 gap-1 overflow-y-auto rounded-lg border p-2 sm:grid-cols-2">
                  {topics.map((label) => {
                    const checked = picked.includes(label.name);
                    const id = `topic-${label.id}`;
                    return (
                      <label
                        key={label.id}
                        htmlFor={id}
                        className="hover:bg-muted/60 flex cursor-pointer items-start gap-2 rounded-md px-2 py-1.5 text-sm"
                      >
                        <Checkbox
                          id={id}
                          checked={checked}
                          onCheckedChange={(value) => toggleTopic(label.name, value === true)}
                          className="mt-0.5"
                        />
                        <span className="min-w-0">
                          <span className="block truncate">{label.name}</span>
                          {label.description && (
                            <span className="text-muted-foreground line-clamp-1 text-xs">{label.description}</span>
                          )}
                        </span>
                      </label>
                    );
                  })}
                </div>
              )}
              {picked.length === 0 && (
                <p className="text-muted-foreground text-xs">
                  {i18n("Không chọn chủ đề nào nghĩa là phiên này không thuộc chủ đề nào (ví dụ khách chỉ chào hỏi).")}
                </p>
              )}
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              {i18n("Hủy")}
            </Button>
            <Button type="button" disabled={!sessionId || save.isPending} onClick={() => save.mutate()}>
              {save.isPending ? i18n("Đang lưu...") : i18n("Lưu phân loại")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {creating && (
        <LabelDialog
          graphId={graphId}
          kind={creating}
          onClose={() => setCreating(null)}
          onSaved={(saved) => {
            if (saved.kind === "segment") setSegment(saved.name);
            else setPicked((current) => (current.includes(saved.name) ? current : [...current, saved.name]));
          }}
        />
      )}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Quản lý toàn bộ bộ nhãn                                             */
/* ------------------------------------------------------------------ */

function LabelRow({
  label,
  graphId,
  onEdit,
  onApprove,
}: {
  label: TaxonomyLabel;
  graphId: string;
  onEdit: () => void;
  onApprove: () => void;
}) {
  const { tx: i18n } = useLocale();
  const queryClient = useQueryClient();
  const [confirming, setConfirming] = useState(false);
  const remove = useMutation({
    mutationFn: () => chatbotKgCoreService.deleteTaxonomyLabel(graphId, label.id),
    onSuccess: () => {
      toast.success(i18n("Đã xóa nhãn \"{name}\"", { name: asText(label.name) }));
      void queryClient.invalidateQueries({ queryKey: taxonomyKey(graphId) });
    },
    onError: (error) => toast.error(errorMessage(error, "Chưa xóa được nhãn.")),
  });

  return (
    <li className="flex items-start gap-3 py-2.5">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-medium">{label.name}</span>
          {label.status !== "approved" && (
            <Badge variant={label.status === "pending" ? "secondary" : "outline"} className="text-[11px]">
              {i18n(STATUS_LABEL[label.status])}
            </Badge>
          )}
        </div>
        {label.description && <p className="text-muted-foreground text-xs">{label.description}</p>}
        <p className="text-muted-foreground text-xs">
          {formatNumber(label.hits)} {i18n("phiên ·")} {label.examples.length} {i18n("câu ví dụ")}
          {label.source === "llm" ? i18n(" · AI đề xuất") : ""}
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-1">
        {label.status !== "approved" && (
          <Button type="button" size="sm" variant="outline" className="h-7" onClick={onApprove}>
            {i18n("Duyệt")}
          </Button>
        )}
        <Button type="button" size="icon" variant="ghost" className="size-7" onClick={onEdit} aria-label={i18n("Sửa nhãn")}>
          <Pencil className="size-3.5" />
        </Button>
        {confirming ? (
          <Button
            type="button"
            size="sm"
            variant="destructive"
            className="h-7"
            disabled={remove.isPending}
            onClick={() => remove.mutate()}
            onBlur={() => setConfirming(false)}
            autoFocus
          >
            {i18n("Xóa?")}
          </Button>
        ) : (
          <Button
            type="button"
            size="icon"
            variant="ghost"
            className="text-muted-foreground size-7"
            onClick={() => setConfirming(true)}
            aria-label={i18n("Xóa nhãn")}
          >
            <Trash2 className="size-3.5" />
          </Button>
        )}
      </div>
    </li>
  );
}

export function TaxonomyDialog({
  graphId,
  labels,
  onClose,
}: {
  graphId: string;
  labels: TaxonomyLabel[];
  onClose: () => void;
}) {
  const { tx: i18n } = useLocale();
  const [tab, setTab] = useState<TaxonomyKind>("topic");
  const [editing, setEditing] = useState<{ label?: TaxonomyLabel; approve?: boolean; kind?: TaxonomyKind } | null>(
    null,
  );
  const order: Record<TaxonomyStatus, number> = { pending: 0, approved: 1, rejected: 2 };

  return (
    <>
      <Dialog open={editing === null} onOpenChange={(open) => !open && onClose()}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{i18n("Bộ nhãn phân loại của AI")}</DialogTitle>
            <DialogDescription>
              {i18n("AI xếp mỗi phiên chat vào một phân khúc khách và các chủ đề trong bộ nhãn này. Khi gặp phiên không khớp, AI đề xuất nhãn mới để bạn duyệt.")}
            </DialogDescription>
          </DialogHeader>
          <Tabs value={tab} onValueChange={(value) => setTab(value as TaxonomyKind)}>
            <div className="flex items-center justify-between gap-2">
              <TabsList>
                {(["topic", "segment"] as const).map((kind) => (
                  <TabsTrigger key={kind} value={kind}>
                    {i18n(KIND_LABEL[kind])} ({labels.filter((label) => label.kind === kind && label.status !== "rejected").length})
                  </TabsTrigger>
                ))}
              </TabsList>
              <Button type="button" size="sm" onClick={() => setEditing({ kind: tab })}>
                <Plus className="size-3.5" /> {i18n("Thêm")} {KIND_LABEL[tab].toLowerCase()}
              </Button>
            </div>
            {(["topic", "segment"] as const).map((kind) => {
              const rows = labels
                .filter((label) => label.kind === kind)
                .sort((a, b) => order[a.status] - order[b.status] || a.name.localeCompare(b.name, "vi"));
              return (
                <TabsContent key={kind} value={kind}>
                  {rows.length === 0 ? (
                    <p className="text-muted-foreground py-8 text-center text-sm">{i18n("Chưa có nhãn nào.")}</p>
                  ) : (
                    <ul className="max-h-[55vh] divide-y overflow-y-auto pr-1">
                      {rows.map((label) => (
                        <LabelRow
                          key={label.id}
                          label={i18n(label)}
                          graphId={graphId}
                          onEdit={() => setEditing({ label })}
                          onApprove={() => setEditing({ label, approve: true })}
                        />
                      ))}
                    </ul>
                  )}
                </TabsContent>
              );
            })}
          </Tabs>
        </DialogContent>
      </Dialog>
      {editing && (
        <LabelDialog
          graphId={graphId}
          label={i18n(editing.label)}
          kind={editing.kind}
          approve={editing.approve}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  );
}
