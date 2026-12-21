"use client";



import { tr } from "@/lib/i18n/translate";
import { useLocale } from "@/contexts/locale-context";
import { ReportShell } from "@/features/analytics/components/kit/analytics-page";
import { DataTable } from "@/features/analytics/components/kit/data-table";
import { TileGrid } from "@/features/analytics/components/kit/metric-tile";
import { Panel, Section } from "@/features/analytics/components/kit/panel";
import { RankedBars } from "@/features/analytics/components/kit/ranked-bars";
import { StatTile } from "@/features/analytics/components/kit/stat-tile";
import { valueNode } from "@/features/analytics/components/kit/value";
import {
  formatMinutesShort,
  formatNumber,
  formatSeconds,
  formatSecondsShort,
} from "@/features/analytics/lib/format";
import type { AgentScore, AgentsReport, AnalyticsRange } from "@/services/analytics/service";

function name(agent: AgentScore) {
  return agent.name ?? tr("Không xác định");
}

function AgentsBody({ report }: { report: AgentsReport }) {
  const { tx: i18n } = useLocale();
  const { agents, totals } = report;
  const self = report.scope === "self";
  const byResolved = [...agents].sort((a, b) => b.tickets.resolved - a.tickets.resolved);
  const byTalk = [...agents].sort((a, b) => b.calls.talk_seconds - a.calls.talk_seconds);

  return (
    <>
      <Section
        title={self ? i18n("Tóm tắt của bạn") : i18n("Tổng cộng")}
        description={i18n("Cộng số liệu của các nhân viên đang hoạt động trong kỳ đã chọn.")}
      >
        <TileGrid>
          {!self && <StatTile label={i18n("Nhân viên")} value={formatNumber(totals.agents)} hideDelta />}
          <StatTile label={i18n("Ticket đã xử lý")} value={formatNumber(totals.tickets_resolved)} hideDelta />
          <StatTile
            label={i18n("Ticket đang mở")}
            value={formatNumber(totals.tickets_open)}
            hideDelta
            footnote="Hiện tại, không theo kỳ"
          />
          <StatTile label={i18n("Cuộc gọi đã nghe")} value={formatNumber(totals.calls_answered)} hideDelta />
          <StatTile label={i18n("Thời lượng đàm thoại")} value={valueNode(totals.talk_seconds, "sec")} hideDelta />
          <StatTile label={i18n("Tin nhắn đã gửi")} value={formatNumber(totals.messages_sent)} hideDelta />
        </TileGrid>
      </Section>

      {!self && agents.length > 1 && (
        <div className="grid gap-4 lg:grid-cols-2">
          <Panel title={i18n("Ticket đã xử lý")} description={i18n("Theo từng nhân viên trong kỳ")}>
            <RankedBars
              items={byResolved.map((agent) => ({
                key: agent.user_id,
                label: name(agent),
                value: agent.tickets.resolved,
              }))}
            />
          </Panel>
          <Panel title={i18n("Thời lượng đàm thoại")} description={i18n("Tổng thời gian nói chuyện của cuộc gọi đã nghe")}>
            <RankedBars
              items={byTalk.map((agent) => ({
                key: agent.user_id,
                label: name(agent),
                value: agent.calls.talk_seconds,
                display: formatSeconds(agent.calls.talk_seconds),
              }))}
            />
          </Panel>
        </div>
      )}

      <Section
        title={i18n("Bảng điểm chi tiết")}
        description={i18n("Bấm vào tên cột để sắp xếp. Tin nhắn và hội thoại đo từ thao tác trên OmniHub, không phải toàn bộ lịch sử trò chuyện.")}
      >
        <Panel bodyClassName="p-0 sm:p-2">
          <DataTable
            rows={agents}
            rowKey={(agent) => agent.user_id}
            initialSort={{ key: "resolved", direction: "desc" }}
            emptyText={i18n("Chưa có nhân viên nào đang hoạt động.")}
            columns={[
              {
                key: "name",
                label: "Nhân viên",
                sortValue: (agent) => agent.name,
                render: (agent) => <span className="font-medium">{name(agent)}</span>,
                className: "min-w-28 sm:min-w-36",
                sticky: true,
              },
              { key: "assigned", group: "Ticket", label: "Giao", align: "right", sortValue: (agent) => agent.tickets.assigned, render: (agent) => formatNumber(agent.tickets.assigned) },
              { key: "resolved", group: "Ticket", label: "Đã xử lý", align: "right", sortValue: (agent) => agent.tickets.resolved, render: (agent) => formatNumber(agent.tickets.resolved) },
              { key: "breached", group: "Ticket", label: "Trễ SLA", align: "right", sortValue: (agent) => agent.tickets.breached, render: (agent) => formatNumber(agent.tickets.breached) },
              { key: "open", group: "Ticket", label: "Đang mở", align: "right", sortValue: (agent) => agent.tickets.open, render: (agent) => formatNumber(agent.tickets.open) },
              { key: "overdue", group: "Ticket", label: "Quá hạn", align: "right", sortValue: (agent) => agent.tickets.overdue, render: (agent) => formatNumber(agent.tickets.overdue) },
              { key: "resolution", group: "Ticket", label: "Xử lý TB", align: "right", sortValue: (agent) => agent.tickets.avg_resolution_min, render: (agent) => formatMinutesShort(agent.tickets.avg_resolution_min) },
              { key: "response", group: "Ticket", label: "Phản hồi đầu TB", align: "right", sortValue: (agent) => agent.tickets.avg_response_min, render: (agent) => formatMinutesShort(agent.tickets.avg_response_min) },
              { key: "answered", group: "Cuộc gọi", label: "Đã nghe", align: "right", sortValue: (agent) => agent.calls.answered, render: (agent) => formatNumber(agent.calls.answered) },
              { key: "outbound", group: "Cuộc gọi", label: "Gọi đi", align: "right", sortValue: (agent) => agent.calls.outbound, render: (agent) => formatNumber(agent.calls.outbound) },
              { key: "talk", group: "Cuộc gọi", label: "Đàm thoại", align: "right", sortValue: (agent) => agent.calls.talk_seconds, render: (agent) => formatSecondsShort(agent.calls.talk_seconds) },
              { key: "messages", group: "Trò chuyện", label: "Tin nhắn", align: "right", sortValue: (agent) => agent.chat.messages_sent, render: (agent) => formatNumber(agent.chat.messages_sent) },
              { key: "conversations", group: "Trò chuyện", label: "Hội thoại xong", align: "right", sortValue: (agent) => agent.chat.resolved_conversations, render: (agent) => formatNumber(agent.chat.resolved_conversations) },
              {
                key: "csat",
                group: "CSAT",
                label: "Điểm (lượt)",
                align: "right",
                sortValue: (agent) => agent.csat.avg_score,
                render: (agent) =>
                  agent.csat.avg_score === null ? (
                    "—"
                  ) : (
                    <span>
                      {formatNumber(agent.csat.avg_score, 2)}
                      <span className="text-muted-foreground text-xs"> ({formatNumber(agent.csat.responses)})</span>
                    </span>
                  ),
              },
              { key: "days", group: "Hoạt động", label: "Ngày làm việc", align: "right", sortValue: (agent) => agent.activity.active_days, render: (agent) => formatNumber(agent.activity.active_days) },
              { key: "notes", group: "Hoạt động", label: "Ghi chú", align: "right", sortValue: (agent) => agent.activity.notes, render: (agent) => formatNumber(agent.activity.notes) },
              { key: "comments", group: "Hoạt động", label: "Bình luận", align: "right", sortValue: (agent) => agent.activity.comments, render: (agent) => formatNumber(agent.activity.comments) },
            ]}
          />
        </Panel>
      </Section>
    </>
  );
}

export function AgentsReportView({ range }: { range: AnalyticsRange }) {
  return (
    <ReportShell kind="agents" range={range}>
      {(report) => <AgentsBody report={report} />}
    </ReportShell>
  );
}
