"use client";



import { asText } from "@/lib/i18n/translate";
import { useLocale } from "@/contexts/locale-context";
import Link from "next/link";
import { ReportShell } from "@/features/analytics/components/kit/analytics-page";
import { CallHeatmap } from "@/features/analytics/components/kit/call-heatmap";
import { DataTable } from "@/features/analytics/components/kit/data-table";
import {
  MetricTile,
  TileGrid,
} from "@/features/analytics/components/kit/metric-tile";
import { Panel, Section } from "@/features/analytics/components/kit/panel";
import {
  Fact,
  SegmentedBar,
} from "@/features/analytics/components/kit/segmented-bar";
import {
  singleMode,
  stackedMode,
  TrendChart,
} from "@/features/analytics/components/kit/trend-chart";
import {
  formatDateTime,
  formatHours,
  formatMinutes,
  formatNumber,
  formatPercent,
  formatSeconds,
  formatSecondsShort,
} from "@/features/analytics/lib/format";
import { SCORECARD_HINTS } from "@/features/analytics/lib/labels";
import { statusOf, targetText } from "@/features/analytics/lib/targets";
import type { AnalyticsRange, CallsReport } from "@/services/analytics/service";

function CallbackPanel({ report }: { report: CallsReport }) {
  const { tx: i18n } = useLocale();
  const { callbacks } = report;
  return (
    <Panel
      title={i18n("Gọi lại cuộc gọi nhỡ")}
      description={i18n("Cuộc gọi nhỡ đã có cuộc gọi đi hoặc cuộc gọi đến được nghe từ cùng số (so 9 số cuối).")}
    >
      {callbacks.missed === 0 ? (
        <p className="text-muted-foreground py-8 text-center text-sm">
          {i18n("Không có cuộc gọi nhỡ trong kỳ.")}
        </p>
      ) : (
        <div className="space-y-4">
          <SegmentedBar
            segments={[
              { key: "back", label: "Đã gọi lại", value: callbacks.called_back, color: "var(--viz-3)" },
              { key: "wait", label: "Chưa gọi lại", value: callbacks.outstanding, color: "var(--viz-2)" },
            ]}
          />
          <dl className="space-y-1.5 border-t pt-3">
            <Fact label={i18n("Tỷ lệ gọi lại")} value={formatPercent(callbacks.callback_rate, 0)} emphasis />
            <Fact label={i18n("Gọi lại trong 1 giờ")} value={formatPercent(callbacks.within_hour_rate, 0)} />
            <Fact label={i18n("Thời gian gọi lại (trung vị)")} value={formatMinutes(callbacks.median_callback_minutes)} />
          </dl>
          {callbacks.truncated && (
            <p className="text-muted-foreground text-xs">
              {i18n("Chỉ xét 2.000 cuộc nhỡ mới nhất trong kỳ.")}
            </p>
          )}
        </div>
      )}
    </Panel>
  );
}

function WaitingPanel({ report }: { report: CallsReport }) {
  const { tx: i18n } = useLocale();
  const { waiting, outstanding } = report.callbacks;
  return (
    <Panel
      title={i18n("Khách đang chờ được gọi lại")}
      description={
        outstanding > waiting.length
          ? i18n("Hiển thị {length} trong {v1} số, lâu nhất trước.", { length: asText(waiting.length), v1: asText(formatNumber(outstanding)) })
          : i18n("Số nhỡ chưa có cuộc gọi lại nào, lâu nhất trước.")
      }
      className="lg:col-span-2"
    >
      <DataTable
        rows={waiting}
        rowKey={(row) => `${row.phone_number}-${row.missed_at}`}
        emptyText={i18n("Không còn khách nào chờ gọi lại.")}
        columns={[
          {
            key: "who",
            label: "Khách",
            render: (row) => (
              <div className="min-w-0">
                {row.customer_id ? (
                  <Link
                    href={`/customers/${row.customer_id}`}
                    className="font-medium hover:underline"
                  >
                    {row.customer_name ?? row.phone_number}
                  </Link>
                ) : (
                  <span className="font-medium">{i18n("Chưa có hồ sơ")}</span>
                )}
                <p className="text-muted-foreground text-xs tabular-nums">{row.phone_number}</p>
              </div>
            ),
          },
          { key: "hotline", label: "Đầu số", render: (row) => row.hotline ?? "—" },
          { key: "at", label: "Nhỡ lúc", render: (row) => formatDateTime(row.missed_at), sortValue: (row) => row.missed_at },
          {
            key: "waiting",
            label: "Đã chờ",
            align: "right",
            sortValue: (row) => row.waiting_hours,
            render: (row) => formatHours(row.waiting_hours),
          },
        ]}
      />
    </Panel>
  );
}

function CallsBody({ report }: { report: CallsReport }) {
  const { tx: i18n } = useLocale();
  const { kpis, daily } = report;
  const mode = singleMode(daily.length);
  const inboundMode = stackedMode(daily.length);

  return (
    <>
      <Section title={i18n("Chỉ số trong kỳ")}>
        <TileGrid>
          <MetricTile
            label={i18n("Cuộc gọi đến")}
            hint={SCORECARD_HINTS.calls_inbound}
            metric={kpis.inbound}
            spark={daily.map((day) => day.inbound)}
            sparkColor="var(--viz-1)"
          />
          <MetricTile
            label={i18n("Tỷ lệ nghe máy")}
            hint={SCORECARD_HINTS.answer_rate}
            metric={kpis.answer_rate}
            unit="%"
            status={statusOf("answer_rate", kpis.answer_rate.value)}
            target={targetText("answer_rate")}
            footnote={i18n("Trên {v0} cuộc gọi đến", { v0: asText(formatNumber(kpis.inbound.value)) })}
          />
          <MetricTile
            label={i18n("Cuộc gọi nhỡ")}
            hint={SCORECARD_HINTS.calls_missed}
            metric={kpis.missed}
            spark={daily.map((day) => day.missed)}
            sparkColor="var(--viz-2)"
            attention={(kpis.missed.value ?? 0) > 0 && report.callbacks.outstanding > 0}
          />
          <MetricTile
            label={i18n("Cuộc gọi đi")}
            hint={i18n("Cuộc gọi đi trong kỳ, kể cả cuộc không nối được máy.")}
            metric={kpis.outbound}
            spark={daily.map((day) => day.outbound)}
            sparkColor="var(--viz-1)"
          />
          <MetricTile
            label={i18n("Nối máy cuộc gọi đi")}
            hint={i18n("Cuộc gọi đi có người nghe máy trên tổng cuộc gọi đi.")}
            metric={kpis.connect_rate}
            unit="%"
            footnote={i18n("{v0} cuộc có người nghe", { v0: asText(formatNumber(kpis.outbound_connected)) })}
          />
          <MetricTile
            label={i18n("Tổng thời lượng đàm thoại")}
            hint={i18n("Chỉ tính thời gian đàm thoại của cuộc gọi đã được nghe, không tính thời gian đổ chuông.")}
            metric={kpis.total_talk_seconds}
            unit="sec"
          />
          <MetricTile
            label={i18n("Đàm thoại TB mỗi cuộc")}
            hint={SCORECARD_HINTS.avg_talk_seconds}
            metric={kpis.avg_talk_seconds}
            unit="sec"
          />
          <MetricTile
            label={i18n("Chờ nghe máy TB")}
            hint={i18n("Từ lúc cuộc gọi đến vang chuông đến lúc có người nghe, trung bình các cuộc đã nghe.")}
            metric={kpis.ring_avg_seconds}
            unit="sec"
            footnote={i18n("P90 {v0}: 9/10 cuộc được nghe nhanh hơn mức này", { v0: asText(formatSeconds(kpis.ring_p90_seconds.value)) })}
          />
        </TileGrid>
      </Section>

      <Section title={i18n("Gọi lại khách")}>
        <div className="grid gap-4 lg:grid-cols-3">
          <CallbackPanel report={report} />
          <WaitingPanel report={report} />
        </div>
      </Section>

      <Section title={i18n("Xu hướng theo ngày")}>
        <div className="grid gap-4 lg:grid-cols-2">
          <TrendChart
            title={i18n("Cuộc gọi đến")}
            description={i18n("Đã nghe và nhỡ, cộng lại là tổng cuộc gọi đến")}
            data={daily}
            series={[
              { key: "answered", label: "Đã nghe", color: "var(--viz-3)", stackId: "inbound", type: inboundMode },
              { key: "missed", label: "Nhỡ", color: "var(--viz-2)", stackId: "inbound", type: inboundMode },
            ]}
          />
          <TrendChart
            title={i18n("Cuộc gọi đi")}
            data={daily}
            series={[{ key: "outbound", label: "Cuộc gọi đi", color: "var(--viz-1)", type: mode }]}
          />
        </div>
        <TrendChart
          title={i18n("Thời lượng đàm thoại mỗi ngày")}
          description={i18n("Tổng số phút đàm thoại của các cuộc gọi đã nghe")}
          data={daily}
          height={200}
          formatValue={(value) => i18n("{value} phút", { value: asText(formatNumber(value, 1)) })}
          series={[{ key: "talk_minutes", label: "Phút đàm thoại", color: "var(--viz-1)", type: "area" }]}
        />
      </Section>

      <Section title={i18n("Phân bổ lưu lượng")}>
        <CallHeatmap cells={report.heatmap} />
        <div className="grid gap-4 lg:grid-cols-3">
          <Panel
            title={i18n("Theo đầu số")}
            description={i18n("Cuộc gọi đến chia theo đầu số hotline")}
          >
            <DataTable
              rows={report.by_hotline}
              rowKey={(row) => row.hotline}
              emptyText={i18n("Chưa có cuộc gọi đến.")}
              columns={[
                { key: "hotline", label: "Đầu số", sortValue: (row) => row.hotline, render: (row) => <span className="font-medium">{row.hotline}</span> },
                { key: "total", label: "Gọi đến", align: "right", sortValue: (row) => row.total, render: (row) => formatNumber(row.total) },
                { key: "answered", label: "Đã nghe", align: "right", sortValue: (row) => row.answered, render: (row) => formatNumber(row.answered) },
                { key: "missed", label: "Nhỡ", align: "right", sortValue: (row) => row.missed, render: (row) => formatNumber(row.missed) },
                { key: "rate", label: "Tỷ lệ nghe", align: "right", sortValue: (row) => row.answer_rate, render: (row) => formatPercent(row.answer_rate, 0) },
              ]}
            />
          </Panel>
          <Panel
            title={i18n("Theo nhân viên")}
            description={
              report.scope === "self"
                ? i18n("Cuộc gọi của riêng bạn")
                : i18n("Cuộc gọi đã nghe và cuộc gọi đi của từng người")
            }
            className="lg:col-span-2"
          >
            <DataTable
              rows={report.by_agent}
              rowKey={(row) => row.user_id}
              initialSort={{ key: "talk", direction: "desc" }}
              emptyText={i18n("Chưa có cuộc gọi gắn với nhân viên.")}
              columns={[
                { key: "name", label: "Nhân viên", sortValue: (row) => row.name, render: (row) => <span className="font-medium">{row.name ?? i18n("Không xác định")}</span> },
                { key: "answered", label: "Đã nghe", align: "right", sortValue: (row) => row.answered, render: (row) => formatNumber(row.answered) },
                { key: "outbound", label: "Gọi đi", align: "right", sortValue: (row) => row.outbound, render: (row) => formatNumber(row.outbound) },
                { key: "talk", label: "Đàm thoại", align: "right", sortValue: (row) => row.talk_seconds, render: (row) => formatSecondsShort(row.talk_seconds) },
                { key: "avg", label: "TB/cuộc", align: "right", sortValue: (row) => row.avg_talk_seconds, render: (row) => formatSecondsShort(row.avg_talk_seconds) },
              ]}
            />
          </Panel>
        </div>
      </Section>

      <Section
        title={i18n("Số lạ gọi đến")}
        description={i18n("Cuộc gọi đến từ số chưa có hồ sơ khách: cơ hội để thu thập khách mới.")}
      >
        <Panel
          title={i18n("{v0} cuộc gọi từ số chưa có hồ sơ", { v0: asText(formatNumber(report.unknown_callers.calls)) })}
          description={i18n("Các số gọi nhiều nhất")}
        >
          <DataTable
            rows={report.unknown_callers.top}
            rowKey={(row) => row.phone_number}
            emptyText={i18n("Mọi cuộc gọi đến đều đã gắn với hồ sơ khách.")}
            columns={[
              { key: "phone", label: "Số điện thoại", render: (row) => <span className="font-medium tabular-nums">{row.phone_number}</span> },
              { key: "calls", label: "Số cuộc", align: "right", sortValue: (row) => row.calls, render: (row) => formatNumber(row.calls) },
              { key: "answered", label: "Đã nghe", align: "right", sortValue: (row) => row.answered, render: (row) => formatNumber(row.answered) },
            ]}
          />
        </Panel>
      </Section>
    </>
  );
}

export function CallsReportView({ range }: { range: AnalyticsRange }) {
  return (
    <ReportShell kind="calls" range={range}>
      {(report) => <CallsBody report={report} />}
    </ReportShell>
  );
}
