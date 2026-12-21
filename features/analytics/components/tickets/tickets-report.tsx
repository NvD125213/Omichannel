"use client";



import { asText } from "@/lib/i18n/translate";
import { useLocale } from "@/contexts/locale-context";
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
  const { tx: i18n } = useLocale();
  return (
    <Panel title={title} description={description}>
      {items.length === 0 ? (
        <p className="text-muted-foreground py-6 text-center text-sm">{i18n("Chưa có dữ liệu.")}</p>
      ) : (
        <RankedBars items={items} color={color} />
      )}
    </Panel>
  );
}

function PriorityPanel({ rows }: { rows: KeyCount[] }) {
  const { tx: i18n } = useLocale();
  // Mức ưu tiên có thứ tự nên đi theo thang thứ tự, thấp -> nghiêm trọng
  const items: RankedItem[] = PRIORITY_ORDER.map((key, index) => ({
    key,
    label: plainLabel(TICKET_PRIORITY, key),
    value: rows.find((row) => row.key === key)?.count ?? 0,
    color: `var(--viz-ord-${index + 1})`,
  })).filter((item) => item.value > 0);
  return (
    <DistributionPanel title={i18n("Theo mức ưu tiên")} description={i18n("Đậm dần theo mức khẩn")} items={items} />
  );
}

function TicketsBody({ report }: { report: TicketsReport }) {
  const { tx: i18n } = useLocale();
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
      <Section title={i18n("Chỉ số trong kỳ")}>
        <TileGrid>
          <MetricTile
            label={i18n("Ticket mới")}
            hint={SCORECARD_HINTS.tickets_created}
            metric={kpis.created}
            spark={daily.map((day) => day.created)}
            sparkColor="var(--viz-1)"
          />
          <MetricTile
            label={i18n("Ticket đã xử lý")}
            hint={SCORECARD_HINTS.tickets_resolved}
            metric={kpis.resolved}
            spark={daily.map((day) => day.resolved)}
            sparkColor="var(--viz-3)"
          />
          <MetricTile
            label={i18n("Tuân thủ SLA")}
            hint={SCORECARD_HINTS.sla_compliance}
            metric={kpis.sla_compliance}
            unit="%"
            status={statusOf("sla_compliance", kpis.sla_compliance.value)}
            target={targetText("sla_compliance")}
            footnote={i18n("{v0} trễ trên {v1} ticket có SLA", { v0: asText(formatNumber(kpis.sla_breached)), v1: asText(formatNumber(kpis.sla_tracked)) })}
          />
          <MetricTile
            label={i18n("Thời gian xử lý TB")}
            hint={SCORECARD_HINTS.resolution_avg_min}
            metric={kpis.resolution_avg_min}
            unit="min"
            footnote={i18n("Trung vị {v0} · P90 {v1}", { v0: asText(formatMinutes(kpis.resolution_p50_min.value)), v1: asText(formatMinutes(kpis.resolution_p90_min.value)) })}
          />
          <MetricTile
            label={i18n("Phản hồi đầu TB")}
            hint={i18n("Từ lúc tạo ticket đến lần phản hồi đầu tiên, trung bình các ticket đã được phản hồi.")}
            metric={kpis.response_avg_min}
            unit="min"
            footnote={i18n("P90 {v0}: 9/10 ticket nhanh hơn mức này", { v0: asText(formatMinutes(kpis.response_p90_min.value)) })}
          />
          <MetricTile
            label={i18n("Đạt hạn phản hồi đầu")}
            hint={i18n("Ticket có hạn phản hồi đầu được phản hồi đúng hạn.")}
            metric={kpis.response_compliance}
            unit="%"
          />
          <MetricTile
            label={i18n("Đạt hạn xử lý")}
            hint={i18n("Ticket có hạn xử lý được giải quyết đúng hạn (hoặc còn trong hạn).")}
            metric={kpis.resolution_compliance}
            unit="%"
          />
          <MetricTile
            label={i18n("Tỷ lệ mở lại")}
            hint={i18n("Ticket bị mở lại trong kỳ trên số ticket đã xử lý trong kỳ.")}
            metric={kpis.reopen_rate}
            unit="%"
            footnote={i18n("{v0} ticket được mở lại", { v0: asText(formatNumber(kpis.reopened.value)) })}
          />
        </TileGrid>
      </Section>

      <Section title={i18n("Xu hướng theo ngày")}>
        <div className="grid gap-4 lg:grid-cols-2">
          <TrendChart
            title={i18n("Ticket mới và đã xử lý")}
            data={daily}
            series={[
              { key: "created", label: "Ticket mới", color: "var(--viz-1)", type: mode },
              { key: "resolved", label: "Đã xử lý", color: "var(--viz-3)", type: mode },
            ]}
          />
          <TrendChart
            title={i18n("Tồn đọng cuối ngày")}
            description={i18n("Tồn đầu kỳ cộng ticket mới trừ ticket đã xử lý, tích lũy theo ngày")}
            data={daily}
            series={[{ key: "backlog", label: "Tồn đọng", color: "var(--viz-1)", type: "area" }]}
          />
        </div>
      </Section>

      <Section
        title={i18n("Tồn đọng hiện tại")}
        description={i18n("Ảnh chụp lúc xem, không phụ thuộc khoảng ngày đã chọn.")}
      >
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
          <StatTile label={i18n("Đang mở")} value={formatNumber(backlog.open)} hideDelta />
          <StatTile
            label={i18n("Quá hạn xử lý")}
            value={formatNumber(backlog.overdue)}
            hideDelta
            attention={backlog.overdue > 0}
          />
          <StatTile
            label={i18n("Chưa giao")}
            hint={i18n("Ticket đang mở nhưng chưa có người phụ trách.")}
            value={formatNumber(backlog.unassigned)}
            hideDelta
            attention={backlog.unassigned > 0}
          />
          <StatTile
            label={i18n("Đã trễ SLA")}
            value={formatNumber(backlog.breached)}
            hideDelta
            attention={backlog.breached > 0}
          />
          <StatTile
            label={i18n("Sắp trễ SLA")}
            hint={i18n("Còn trong hạn nhưng đã vào khoảng cảnh báo trước hạn.")}
            value={formatNumber(backlog.at_risk)}
            hideDelta
            attention={backlog.at_risk > 0}
          />
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          <Panel
            title={i18n("Tuổi của ticket tồn đọng")}
            description={i18n("Tính từ lúc tạo. Ticket càng cũ càng cần ưu tiên.")}
          >
            {backlog.open === 0 ? (
              <p className="text-muted-foreground py-10 text-center text-sm">
                {i18n("Không còn ticket tồn đọng.")}
              </p>
            ) : (
              <RankedBars items={aging} />
            )}
          </Panel>
          <Panel
            title={i18n("Ticket đang mở theo người xử lý")}
            description={i18n("Số ticket chưa giải quyết đang giao cho từng người")}
          >
            {report.workload.length === 0 ? (
              <p className="text-muted-foreground py-10 text-center text-sm">{i18n("Chưa có ticket đang mở.")}</p>
            ) : (
              <RankedBars
                items={report.workload.map((row) => ({
                  key: row.user_id ?? "none",
                  label: row.name ?? "Chưa giao",
                  value: row.open,
                  note: row.overdue > 0 ? i18n("{n} quá hạn", { n: asText(row.overdue) }) : undefined,
                }))}
              />
            )}
          </Panel>
        </div>
      </Section>

      <Section title={i18n("Cơ cấu ticket tạo trong kỳ")}>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          <DistributionPanel
            title={i18n("Theo trạng thái hiện tại")}
            items={toItems(report.by_status, (key) => plainLabel(TICKET_STATUS, key))}
          />
          <PriorityPanel rows={report.by_priority} />
          <DistributionPanel
            title={i18n("Theo nguồn tạo")}
            description={i18n("Ticket tạo từ cuộc trò chuyện, từ cuộc gọi hay nhập tay")}
            items={toItems(report.by_source, (key) => plainLabel(TICKET_SOURCE, key))}
          />
          <DistributionPanel
            title={i18n("Theo kênh trò chuyện")}
            description={i18n("Chỉ ticket tạo từ trò chuyện")}
            items={toItems(report.by_channel, channelLabel)}
          />
          <DistributionPanel title={i18n("Theo mẫu ticket")} items={toItems(report.by_template, (key) => key)} />
          <DistributionPanel title={i18n("Theo thẻ")} items={toItems(report.by_tag, (key) => key)} />
        </div>
      </Section>

      <Section title={i18n("Nút thắt quy trình và khách nổi bật")}>
        <div className="grid gap-4 lg:grid-cols-2">
          <Panel
            title={i18n("Chỗ nghẽn của quy trình")}
            description={i18n("Ticket đang dừng ở từng bước của luồng xử lý")}
          >
            <DataTable
              rows={report.flow_wip}
              rowKey={(row) => `${row.flow}-${row.step}`}
              emptyText={i18n("Chưa có ticket nào đang chạy theo luồng.")}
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
            title={i18n("Khách có nhiều ticket nhất")}
            description={i18n("Trong các ticket tạo trong kỳ")}
          >
            {report.top_customers.length === 0 ? (
              <p className="text-muted-foreground py-6 text-center text-sm">{i18n("Chưa có dữ liệu.")}</p>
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
