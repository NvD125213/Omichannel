"use client";



import { asText } from "@/lib/i18n/translate";
import { useLocale } from "@/contexts/locale-context";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ExternalLink, Sparkles, Tags } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PERMISSIONS } from "@/constants/permission";
import { useAuth } from "@/contexts/auth-context";
import { DataTable } from "@/features/analytics/components/kit/data-table";
import { Panel, Section } from "@/features/analytics/components/kit/panel";
import { formatDateTime, formatNumber, formatPercent } from "@/features/analytics/lib/format";
import { channelLabel } from "@/features/analytics/lib/labels";
import type { AiReviewItem, AiReviewQueue } from "@/services/analytics/service";
import type { TaxonomyLabel } from "@/services/chatbot-kg-core/interfaces";
import { chatbotKgCoreService } from "@/services/chatbot-kg-core/v1/service";
import {
  KIND_LABEL,
  LabelDialog,
  ReviewSessionDialog,
  TaxonomyDialog,
  taxonomyKey,
} from "./ai-review-dialogs";

function AiClassification({ row }: { row: AiReviewItem }) {
  const { tx: i18n } = useLocale();
  const segmentFlag = row.reasons.includes("segment");
  const topicFlag = row.reasons.includes("topic");
  return (
    <div className="min-w-0 space-y-0.5 text-xs">
      <p className={segmentFlag ? "text-[var(--viz-status-warning)]" : undefined}>
        <span className="text-muted-foreground">{i18n("Phân khúc:")} </span>
        {row.segment ?? i18n("Chưa phân loại")}
        {row.segment && row.segment_confidence !== null && (
          <span className="text-muted-foreground"> · {formatPercent(row.segment_confidence * 100, 0)}</span>
        )}
      </p>
      <p className={topicFlag ? "text-[var(--viz-status-warning)]" : undefined}>
        <span className="text-muted-foreground">{i18n("Chủ đề:")} </span>
        {row.topics.length === 0 ? i18n("Không khớp chủ đề nào") : row.topics.map((item) => item.topic).join(", ")}
      </p>
    </div>
  );
}

function PendingLabels({
  graphId,
  pending,
  onApprove,
}: {
  graphId: string;
  pending: TaxonomyLabel[];
  onApprove: (label: TaxonomyLabel) => void;
}) {
  const { tx: i18n } = useLocale();
  const queryClient = useQueryClient();
  const reject = useMutation({
    mutationFn: (label: TaxonomyLabel) =>
      chatbotKgCoreService.updateTaxonomyLabel(graphId, label.id, { status: "rejected" }),
    onSuccess: (label) => {
      toast.success(i18n("Đã từ chối nhãn \"{name}\"", { name: asText(label.name) }));
      void queryClient.invalidateQueries({ queryKey: taxonomyKey(graphId) });
    },
    onError: () => toast.error(i18n("Chưa từ chối được nhãn. Bạn thử lại nhé.")),
  });

  if (pending.length === 0) {
    return (
      <p className="text-muted-foreground py-8 text-center text-sm">
        {i18n("Không có nhãn nào chờ duyệt.")}
      </p>
    );
  }
  return (
    <ul className="divide-y">
      {pending.map((label) => (
        <li key={label.id} className="space-y-1.5 py-3 first:pt-0 last:pb-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-medium">{label.name}</span>
            <Badge variant="outline" className="text-[11px]">
              {i18n(KIND_LABEL[label.kind])}
            </Badge>
            {label.hits > 0 && (
              <span className="text-muted-foreground text-xs">{formatNumber(label.hits)} {i18n("phiên")}</span>
            )}
          </div>
          {label.description && <p className="text-muted-foreground text-xs">{label.description}</p>}
          {label.proposed_from?.sample && (
            <p className="border-muted-foreground/30 text-muted-foreground border-l-2 pl-2 text-xs italic">
              “{label.proposed_from.sample}”
            </p>
          )}
          <div className="flex gap-2 pt-0.5">
            <Button type="button" size="sm" className="h-7" onClick={() => onApprove(label)}>
              {i18n("Duyệt")}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              className="h-7"
              disabled={reject.isPending}
              onClick={() => reject.mutate(label)}
            >
              {i18n("Từ chối")}
            </Button>
          </div>
        </li>
      ))}
    </ul>
  );
}

/**
 * Phiên AI chưa chắc về phân khúc/chủ đề và nhãn AI tự đề xuất.
 * Nhân viên quản lý AI chọn phân loại đúng cho từng phiên (báo cáo dùng kết quả này thay cho AI)
 * và duyệt/thêm nhãn để AI phân loại đúng hơn ở các phiên sau.
 */
export function AiReviewSection({
  review,
  graphId,
}: {
  review: AiReviewQueue;
  graphId: string | undefined;
}) {
  const { tx: i18n } = useLocale();
  const { hasPermission } = useAuth();
  const canManage = hasPermission(PERMISSIONS.MANAGE_KG_RESOURCES) && Boolean(graphId);
  const [active, setActive] = useState<AiReviewItem | null>(null);
  const [approving, setApproving] = useState<TaxonomyLabel | null>(null);
  const [managing, setManaging] = useState(false);

  const taxonomy = useQuery({
    queryKey: taxonomyKey(graphId ?? ""),
    queryFn: () => chatbotKgCoreService.listTaxonomy(graphId as string),
    enabled: canManage,
    staleTime: 30_000,
  });
  const labels = taxonomy.data?.items ?? [];
  const pending = labels.filter((label) => label.status === "pending");

  if (review.count === 0 && pending.length === 0 && !canManage) return null;

  const description =
    review.count > 0
      ? `${formatNumber(review.count)} phiên mà AI chưa đủ tự tin về phân khúc hoặc chủ đề.` +
        (canManage ? " Chọn phân loại đúng để báo cáo chính xác." : "")
      : "Không còn phiên nào cần duyệt trong kỳ.";

  return (
    <Section title={i18n("Phiên cần duyệt phân loại")} description={description}>
      <div className={canManage ? "grid gap-4 lg:grid-cols-3" : undefined}>
        <Panel
          className={canManage ? "lg:col-span-2" : undefined}
          title={i18n("Phiên chờ duyệt")}
          description={
            review.reviewed > 0
              ? i18n("Đã duyệt {v0} phiên trong kỳ. Mới nhất ở trên.", { v0: asText(formatNumber(review.reviewed)) })
              : i18n("Mới nhất ở trên.")
          }
          actions={
            canManage ? (
              <Button type="button" size="sm" variant="outline" className="h-7" onClick={() => setManaging(true)}>
                <Tags className="size-3.5" /> {i18n("Bộ nhãn")}
              </Button>
            ) : undefined
          }
        >
          <DataTable
            rows={review.items}
            emptyText={i18n("Không có phiên nào chờ duyệt")}
            rowKey={(row) => row.session_id ?? `${row.channel}-${row.last_seen}`}
            columns={[
              {
                key: "session",
                label: "Phiên",
                render: (row) => (
                  <div className="space-y-0.5">
                    {row.conversation_id !== null ? (
                      <Link
                        href={`/chats?conversation_id=${row.conversation_id}`}
                        target="_blank"
                        className="text-primary inline-flex items-center gap-1 font-medium tabular-nums hover:underline"
                      >
                        #{row.conversation_id} <ExternalLink className="size-3" aria-hidden />
                      </Link>
                    ) : (
                      <span className="font-medium tabular-nums">{row.session_id ?? "—"}</span>
                    )}
                    <p className="text-muted-foreground text-xs">
                      {row.channel ? channelLabel(row.channel) : "—"} · {formatNumber(row.turns)} {i18n("lượt")}
                    </p>
                  </div>
                ),
              },
              { key: "ai", label: "AI phân loại", render: (row) => <AiClassification row={row} /> },
              {
                key: "last",
                label: "Gần nhất",
                align: "right",
                sortValue: (row) => row.last_seen,
                render: (row) => <span className="text-xs">{formatDateTime(row.last_seen)}</span>,
              },
              ...(canManage
                ? [
                    {
                      key: "action",
                      label: "",
                      align: "right" as const,
                      render: (row: AiReviewItem) => (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          className="h-7"
                          disabled={!row.session_id || taxonomy.isLoading}
                          onClick={() => setActive(row)}
                        >
                          {i18n("Phân loại")}
                        </Button>
                      ),
                    },
                  ]
                : []),
            ]}
          />
          {review.count > review.items.length && (
            <p className="text-muted-foreground mt-3 text-xs">
              {i18n("Đang hiện")} {formatNumber(review.items.length)} / {formatNumber(review.count)} {i18n("phiên. Duyệt xong các phiên này thì các phiên còn lại sẽ hiện tiếp.")}
            </p>
          )}
        </Panel>

        {canManage && graphId && (
          <Panel
            title={
              <span className="inline-flex items-center gap-1.5">
                <Sparkles className="size-3.5" style={{ color: "var(--viz-1)" }} aria-hidden />
                {i18n("Nhãn AI đề xuất")}
              </span>
            }
            description={i18n("Khi phiên không khớp nhãn nào, AI đề xuất nhãn mới. Duyệt để AI dùng nhãn này từ các phiên sau.")}
          >
            {taxonomy.isError ? (
              <p className="text-muted-foreground py-8 text-center text-sm">
                {i18n("Chưa đọc được bộ nhãn từ hệ thống AI.")}
              </p>
            ) : taxonomy.isLoading ? (
              <p className="text-muted-foreground py-8 text-center text-sm">{i18n("Đang tải...")}</p>
            ) : (
              <PendingLabels graphId={graphId} pending={pending} onApprove={setApproving} />
            )}
          </Panel>
        )}
      </div>

      {active && graphId && (
        <ReviewSessionDialog graphId={graphId} item={active} labels={labels} onClose={() => setActive(null)} />
      )}
      {approving && graphId && (
        <LabelDialog graphId={graphId} label={approving} approve onClose={() => setApproving(null)} />
      )}
      {managing && graphId && (
        <TaxonomyDialog graphId={graphId} labels={labels} onClose={() => setManaging(false)} />
      )}
    </Section>
  );
}
