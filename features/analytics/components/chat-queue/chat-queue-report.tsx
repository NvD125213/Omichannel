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
import { RankedBars } from "@/features/analytics/components/kit/ranked-bars";
import {
  singleMode,
  TrendChart,
} from "@/features/analytics/components/kit/trend-chart";
import {
  formatMinutes,
  formatNumber,
  formatPercent,
} from "@/features/analytics/lib/format";
import type {
  AnalyticsRange,
  ChatQueueReport,
} from "@/services/analytics/service";

const REASON_LABEL: Record<string, string> = {
  new_no_bot: "Khách mới, bot không nhận",
  bot_handoff: "Bot chuyển cho nhân viên",
  reopened: "Khách nhắn lại",
  released: "Được trả lại",
  unassigned: "Chưa có người phụ trách",
};

function ChatQueueBody({ report }: { report: ChatQueueReport }) {
  const { tx: i18n } = useLocale();
  const { kpis, daily } = report;
  const mode = singleMode(daily.length);
  const total = kpis.entered.value ?? 0;
  const fairness = report.fairness;
  const waitingNow = report.waiting_now;

  return (
    <>
      <Section title={i18n("Chỉ số trong kỳ")}>
        <TileGrid>
          <MetricTile
            label={i18n("Chat vào hàng chờ")}
            hint={i18n("Hội thoại cần nhân viên xử lý: khách mới bot không nhận, bot chuyển giao, khách nhắn lại, chat được trả.")}
            metric={kpis.entered}
            spark={daily.map((day) => day.entered)}
            sparkColor="var(--viz-1)"
            footnote={
              waitingNow.count > 0
                ? i18n("{v0} đang chờ, lâu nhất {v1}", { v0: asText(formatNumber(waitingNow.count)), v1: asText(formatMinutes(waitingNow.oldest_min)) })
                : i18n("Hiện không có chat nào đang chờ")
            }
            attention={
              waitingNow.count > 0 && (waitingNow.oldest_min ?? 0) >= 5
            }
          />
          <MetricTile
            label={i18n("Chat đã được nhận")}
            hint={i18n("Chat có người nhận (tự bấm Nhận hoặc được giao tự động) trong kỳ.")}
            metric={kpis.claimed}
            spark={daily.map((day) => day.claimed)}
            sparkColor="var(--viz-3)"
          />
          <MetricTile
            label={i18n("Chờ nhận, trung vị")}
            hint={i18n("Từ lúc chat vào hàng chờ đến lúc có người nhận, lấy giá trị giữa. Dùng trung vị vì vài chat chờ rất lâu kéo trung bình lên.")}
            metric={kpis.wait_p50_min}
            format={(value) => formatMinutes(value)}
            footnote={i18n("P90 {v0}: 9/10 chat được nhận nhanh hơn mức này", { v0: asText(formatMinutes(kpis.wait_p90_min.value)) })}
          />
          <MetricTile
            label={i18n("Bỏ cuộc khi còn chờ")}
            hint={i18n("Chat đóng (khách rời đi hoặc đã được giải quyết) trong lúc chưa ai nhận.")}
            metric={kpis.abandoned}
            footnote={i18n("Tỷ lệ {v0} trên số chat vào hàng chờ", { v0: asText(formatPercent(kpis.abandon_rate.value, 1)) })}
            attention={(kpis.abandoned.value ?? 0) > 0}
          />
          <MetricTile
            label={i18n("Giao tự động")}
            hint={i18n("Tỷ lệ chat được hệ thống giao (hàng đợi, ca trực) trên tổng số chat được nhận.")}
            metric={kpis.auto_rate}
            unit="%"
          />
          <MetricTile
            label={i18n("Nhân viên trả chat")}
            hint={i18n("Nhân viên chủ động trả chat về hàng chờ.")}
            metric={kpis.released_staff}
          />
          <MetricTile
            label={i18n("Tự trả vì không phản hồi")}
            hint={i18n("Khách chờ quá thời hạn của kênh mà chưa được trả lời nên chat tự về hàng chờ.")}
            metric={kpis.released_auto}
            attention={(kpis.released_auto.value ?? 0) > 0}
          />
          <MetricTile
            label={i18n("Chat chờ nhưng không ai trực")}
            hint={i18n("Số lần chat vào hàng ở kênh Ca trực mà lúc đó không có ca nào chạy (chat để mọi người tự nhận và quản trị viên được báo).")}
            metric={kpis.no_duty}
            attention={(kpis.no_duty.value ?? 0) > 0}
          />
        </TileGrid>
      </Section>

      <Section title={i18n("Xu hướng theo ngày")}>
        <TrendChart
          title={i18n("Chat vào hàng chờ và chat được nhận")}
          description={i18n("Hai đường lệch nhau lâu nghĩa là chat đang dồn lại")}
          data={daily}
          series={[
            {
              key: "entered",
              label: "Vào hàng chờ",
              color: "var(--viz-1)",
              type: mode,
            },
            {
              key: "claimed",
              label: "Được nhận",
              color: "var(--viz-3)",
              type: "line",
            },
          ]}
        />
      </Section>

      <Section title={i18n("Thời gian chờ và nguồn chat")}>
        <div className="grid gap-4 lg:grid-cols-2">
          <Panel
            title={i18n("Thời gian chờ nhận")}
            description={i18n("Số chat được nhận trong từng khoảng chờ")}
          >
            {report.wait_distribution.every((bucket) => bucket.count === 0) ? (
              <p className="text-muted-foreground py-8 text-center text-sm">
                {i18n("Chưa có chat nào được nhận trong kỳ.")}
              </p>
            ) : (
              <RankedBars
                items={report.wait_distribution.map((bucket) => ({
                  key: bucket.label,
                  label: bucket.label,
                  value: bucket.count,
                }))}
              />
            )}
          </Panel>
          <Panel
            title={i18n("Vì sao chat vào hàng chờ")}
            description={i18n("Tách theo lý do để biết bot, khách mới hay chat bị trả chiếm nhiều")}
          >
            {report.reasons.length === 0 ? (
              <p className="text-muted-foreground py-8 text-center text-sm">
                {i18n("Chưa có chat nào vào hàng chờ trong kỳ.")}
              </p>
            ) : (
              <RankedBars
                items={report.reasons.map((item) => ({
                  key: item.reason,
                  label: REASON_LABEL[item.reason] ?? item.reason,
                  value: item.count,
                  note:
                    total > 0
                      ? formatPercent((item.count / total) * 100, 0)
                      : undefined,
                }))}
              />
            )}
          </Panel>
        </div>
      </Section>

      <Section
        title={i18n("Công bằng giữa nhân viên")}
        description={
          fairness
            ? i18n("Người nhận nhiều nhất {v0} chat, ít nhất {v1} chat (gấp {v2} lần, trên {v3} người).", { v0: asText(formatNumber(fairness.max)), v1: asText(formatNumber(fairness.min)), v2: asText(formatNumber(fairness.ratio, 1)), v3: asText(formatNumber(fairness.agents)) })
            : i18n("Cần ít nhất 2 nhân viên cùng nhận chat trong kỳ mới so sánh được.")
        }
      >
        <Panel
          title={i18n("Theo nhân viên")}
          description={i18n("Chat đã nhận, trả chat và chat bị tự trả vì không phản hồi")}
        >
          <DataTable
            rows={report.agents}
            rowKey={(row) => row.user_id}
            initialSort={{ key: "claims", direction: "desc" }}
            emptyText={i18n("Chưa có nhân viên nào nhận chat trong kỳ.")}
            columns={[
              {
                key: "name",
                label: "Nhân viên",
                sortValue: (row) => row.name,
                render: (row) => (
                  <span className="font-medium">
                    {row.name ?? i18n("Không xác định")}
                  </span>
                ),
              },
              {
                key: "claims",
                label: "Chat nhận",
                align: "right",
                sortValue: (row) => row.claims,
                render: (row) => formatNumber(row.claims),
              },
              {
                key: "auto",
                label: "Giao tự động",
                align: "right",
                sortValue: (row) => row.auto_assigned,
                render: (row) => formatNumber(row.auto_assigned),
              },
              {
                key: "wait",
                label: "Chờ nhận TB",
                align: "right",
                sortValue: (row) => row.wait_avg_min,
                render: (row) => formatMinutes(row.wait_avg_min),
              },
              {
                key: "released",
                label: "Trả chat",
                align: "right",
                sortValue: (row) => row.released,
                render: (row) => formatNumber(row.released),
              },
              {
                key: "noreply",
                label: "Tự trả",
                align: "right",
                sortValue: (row) => row.no_reply_released,
                render: (row) => formatNumber(row.no_reply_released),
              },
            ]}
          />
        </Panel>
      </Section>
    </>
  );
}

export function ChatQueueReportView({ range }: { range: AnalyticsRange }) {
  return (
    <ReportShell kind="chat_queue" range={range}>
      {(report) => <ChatQueueBody report={report} />}
    </ReportShell>
  );
}
