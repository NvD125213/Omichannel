"use client";

import { ReportShell } from "@/features/analytics/components/kit/analytics-page";
import { DataTable } from "@/features/analytics/components/kit/data-table";
import {
  MetricTile,
  TileGrid,
} from "@/features/analytics/components/kit/metric-tile";
import { Panel, Section } from "@/features/analytics/components/kit/panel";
import {
  RankedBars,
  type RankedItem,
} from "@/features/analytics/components/kit/ranked-bars";
import { StatTile } from "@/features/analytics/components/kit/stat-tile";
import {
  singleMode,
  TrendChart,
} from "@/features/analytics/components/kit/trend-chart";
import { formatMinutes, formatNumber } from "@/features/analytics/lib/format";
import {
  channelLabel,
  plainLabel,
  SCORECARD_HINTS,
  TICKET_PRIORITY,
  TICKET_SOURCE,
  TICKET_STATUS,
} from "@/features/analytics/lib/labels";
import { statusOf, targetText } from "@/features/analytics/lib/targets";
import type {
  AnalyticsRange,
  KeyCount,
  TicketsReport,
} from "@/services/analytics/service";

const PRIORITY_ORDER = ["low", "medium", "high", "urgent", "critical"];

function toItems(rows: KeyCount[], labels: (key: string) => string): RankedItem[] {
  return rows.map((row) => ({ key: row.key, label: labels(row.key), value: row.count }));
}

function DistributionPanel({
  title,
  description,
  items,
  color,
}: {
  title: string;
  description?: string;
  items: RankedItem[];
  color?: string;
}) {
  return (
    <Panel title={title} description={description}>
      {items.length === 0 ? (
        <p className="text-muted-foreground py-6 text-center text-sm">Chưa có dữ liệu.</p>
      ) : (
        <RankedBars items={items} color={color} />
      )}
    </Panel>
  );
}

function PriorityPanel({ rows }: { rows: KeyCount[] }) {
  // Mức ưu tiên có thứ tự nên đi theo thang thứ tự, thấp -> nghiêm trọng
  const items: RankedItem[] = PRIORITY_ORDER.map((key, index) => ({
    key,
    label: plainLabel(TICKET_PRIORITY, key),
    value: rows.find((row) => row.key === key)?.count ?? 0,
    color: `var(--viz-ord-${index + 1})`,
  })).filter((item) => item.value > 0);
  return (
    <DistributionPanel title="Theo mức ưu tiên" description="Đậm dần theo mức khẩn" items={items} />
  );
}

function TicketsBody({ report }: { report: TicketsReport }) {
  const { kpis, backlog, daily } = report;
  const mode = singleMode(daily.length);
  const aging: RankedItem[] = backlog.aging.map((bucket, index) => ({
    key: bucket.label,
    label: bucket.label,
    value: bucket.count,
    color: `var(--viz-ord-${index + 1})`,
  }));

  return (
    <>
      <Section title="Chỉ số trong kỳ">
        <TileGrid>
          <MetricTile
            label="Ticket mới"
            hint={SCORECARD_HINTS.tickets_created}
            metric={kpis.created}
            spark={daily.map((day) => day.created)}
            sparkColor="var(--viz-1)"
          />
          <MetricTile
            label="Ticket đã xử lý"
            hint={SCORECARD_HINTS.tickets_resolved}
            metric={kpis.resolved}
            spark={daily.map((day) => day.resolved)}
            sparkColor="var(--viz-3)"
          />
          <MetricTile
            label="Tuân thủ SLA"
            hint={SCORECARD_HINTS.sla_compliance}
            metric={kpis.sla_compliance}
            unit="%"
            status={statusOf("sla_compliance", kpis.sla_compliance.value)}
            target={targetText("sla_compliance")}
            footnote={`${formatNumber(kpis.sla_breached)} trễ trên ${formatNumber(kpis.sla_tracked)} ticket có SLA`}
          />
          <MetricTile
            label="Thời gian xử lý TB"
            hint={SCORECARD_HINTS.resolution_avg_min}
            metric={kpis.resolution_avg_min}
            unit="min"
            footnote={`Trung vị ${formatMinutes(kpis.resolution_p50_min.value)} · P90 ${formatMinutes(kpis.resolution_p90_min.value)}`}
          />
          <MetricTile
            label="Phản hồi đầu TB"
            hint="Từ lúc tạo ticket đến lần phản hồi đầu tiên, trung bình các ticket đã được phản hồi."
            metric={kpis.response_avg_min}
            unit="min"
            footnote={`P90 ${formatMinutes(kpis.response_p90_min.value)}: 9/10 ticket nhanh hơn mức này`}
          />
          <MetricTile
            label="Đạt hạn phản hồi đầu"
            hint="Ticket có hạn phản hồi đầu được phản hồi đúng hạn."
            metric={kpis.response_compliance}
            unit="%"
          />
          <MetricTile
            label="Đạt hạn xử lý"
            hint="Ticket có hạn xử lý được giải quyết đúng hạn (hoặc còn trong hạn)."
            metric={kpis.resolution_compliance}
            unit="%"
          />
          <MetricTile
            label="Tỷ lệ mở lại"
            hint="Ticket bị mở lại trong kỳ trên số ticket đã xử lý trong kỳ."
            metric={kpis.reopen_rate}
            unit="%"
            footnote={`${formatNumber(kpis.reopened.value)} ticket được mở lại`}
          />
        </TileGrid>
      </Section>

      <Section title="Xu hướng theo ngày">
        <div className="grid gap-4 lg:grid-cols-2">
          <TrendChart
            title="Ticket mới và đã xử lý"
            data={daily}
            series={[
              { key: "created", label: "Ticket mới", color: "var(--viz-1)", type: mode },
              { key: "resolved", label: "Đã xử lý", color: "var(--viz-3)", type: mode },
            ]}
          />
          <TrendChart
            title="Tồn đọng cuối ngày"
            description="Tồn đầu kỳ cộng ticket mới trừ ticket đã xử lý, tích lũy theo ngày"
            data={daily}
            series={[{ key: "backlog", label: "Tồn đọng", color: "var(--viz-1)", type: "area" }]}
          />
        </div>
      </Section>

      <Section
        title="Tồn đọng hiện tại"
        description="Ảnh chụp lúc xem, không phụ thuộc khoảng ngày đã chọn."
      >
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
          <StatTile label="Đang mở" value={formatNumber(backlog.open)} hideDelta />
          <StatTile
            label="Quá hạn xử lý"
            value={formatNumber(backlog.overdue)}
            hideDelta
            attention={backlog.overdue > 0}
          />
          <StatTile
            label="Chưa giao"
            hint="Ticket đang mở nhưng chưa có người phụ trách."
            value={formatNumber(backlog.unassigned)}
            hideDelta
            attention={backlog.unassigned > 0}
          />
          <StatTile
            label="Đã trễ SLA"
            value={formatNumber(backlog.breached)}
            hideDelta
            attention={backlog.breached > 0}
          />
          <StatTile
            label="Sắp trễ SLA"
            hint="Còn trong hạn nhưng đã vào khoảng cảnh báo trước hạn."
            value={formatNumber(backlog.at_risk)}
            hideDelta
            attention={backlog.at_risk > 0}
          />
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          <Panel
            title="Tuổi của ticket tồn đọng"
            description="Tính từ lúc tạo. Ticket càng cũ càng cần ưu tiên."
          >
            {backlog.open === 0 ? (
              <p className="text-muted-foreground py-10 text-center text-sm">
                Không còn ticket tồn đọng.
              </p>
            ) : (
              <RankedBars items={aging} />
            )}
          </Panel>
          <Panel
            title="Ticket đang mở theo người xử lý"
            description="Số ticket chưa giải quyết đang giao cho từng người"
          >
            {report.workload.length === 0 ? (
              <p className="text-muted-foreground py-10 text-center text-sm">Chưa có ticket đang mở.</p>
            ) : (
              <RankedBars
                items={report.workload.map((row) => ({
                  key: row.user_id ?? "none",
                  label: row.name ?? "Chưa giao",
                  value: row.open,
                  note: row.overdue > 0 ? `${row.overdue} quá hạn` : undefined,
                }))}
              />
            )}
          </Panel>
        </div>
      </Section>

      <Section title="Cơ cấu ticket tạo trong kỳ">
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          <DistributionPanel
            title="Theo trạng thái hiện tại"
            items={toItems(report.by_status, (key) => plainLabel(TICKET_STATUS, key))}
          />
          <PriorityPanel rows={report.by_priority} />
          <DistributionPanel
            title="Theo nguồn tạo"
            description="Ticket tạo từ cuộc trò chuyện, từ cuộc gọi hay nhập tay"
            items={toItems(report.by_source, (key) => plainLabel(TICKET_SOURCE, key))}
          />
          <DistributionPanel
            title="Theo kênh trò chuyện"
            description="Chỉ ticket tạo từ trò chuyện"
            items={toItems(report.by_channel, channelLabel)}
          />
          <DistributionPanel title="Theo mẫu ticket" items={toItems(report.by_template, (key) => key)} />
          <DistributionPanel title="Theo thẻ" items={toItems(report.by_tag, (key) => key)} />
        </div>
      </Section>

      <Section title="Nút thắt quy trình và khách nổi bật">
        <div className="grid gap-4 lg:grid-cols-2">
          <Panel
            title="Chỗ nghẽn của quy trình"
            description="Ticket đang dừng ở từng bước của luồng xử lý"
          >
            <DataTable
              rows={report.flow_wip}
              rowKey={(row) => `${row.flow}-${row.step}`}
              emptyText="Chưa có ticket nào đang chạy theo luồng."
              columns={[
                {
                  key: "step",
                  label: "Bước",
                  render: (row) => (
                    <div className="min-w-0">
                      <p className="truncate font-medium">{row.step}</p>
                      <p className="text-muted-foreground truncate text-xs">{row.flow}</p>
                    </div>
                  ),
                },
                { key: "count", label: "Ticket", align: "right", sortValue: (row) => row.count, render: (row) => formatNumber(row.count) },
                { key: "overdue", label: "Quá hạn", align: "right", sortValue: (row) => row.overdue, render: (row) => formatNumber(row.overdue) },
              ]}
            />
          </Panel>

          <Panel
            title="Khách có nhiều ticket nhất"
            description="Trong các ticket tạo trong kỳ"
          >
            {report.top_customers.length === 0 ? (
              <p className="text-muted-foreground py-6 text-center text-sm">Chưa có dữ liệu.</p>
            ) : (
              <RankedBars
                items={report.top_customers.map((row) => ({
                  key: row.customer_id,
                  label: row.name ?? "Chưa đặt tên",
                  value: row.tickets,
                  display: `${formatNumber(row.tickets)} ticket`,
                }))}
              />
            )}
          </Panel>
        </div>
      </Section>
    </>
  );
}

export function TicketsReportView({ range }: { range: AnalyticsRange }) {
  return (
    <ReportShell kind="tickets" range={range}>
      {(report) => <TicketsBody report={report} />}
    </ReportShell>
  );
}
