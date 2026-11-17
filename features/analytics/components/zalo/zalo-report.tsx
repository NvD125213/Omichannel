"use client";



import { asText } from "@/lib/i18n/translate";
import { useLocale } from "@/contexts/locale-context";
import Link from "next/link";
import { ReportShell } from "@/features/analytics/components/kit/analytics-page";
import { DataTable } from "@/features/analytics/components/kit/data-table";
import { MetricTile, TileGrid } from "@/features/analytics/components/kit/metric-tile";
import { Panel, Section } from "@/features/analytics/components/kit/panel";
import { RankedBars } from "@/features/analytics/components/kit/ranked-bars";
import { singleMode, TrendChart } from "@/features/analytics/components/kit/trend-chart";
import { formatNumber, formatPercent } from "@/features/analytics/lib/format";
import type { AnalyticsRange, ZaloReport } from "@/services/analytics/service";

const vnd = (value: number | null | undefined) => `${Math.round(value ?? 0).toLocaleString("vi-VN")}đ`;

function Empty({ children }: { children: string }) {
  return <p className="text-muted-foreground py-8 text-center text-sm">{children}</p>;
}

function ZaloBody({ report }: { report: ZaloReport }) {
  const { tx: i18n } = useLocale();
  const { zbs, zcc, daily } = report;
  const mode = singleMode(daily.length);
  const totalSent = zbs.sent.value ?? 0;

  return (
    <>
      <Section title={i18n("ZBS: tin mẫu Zalo")}>
        <TileGrid>
          <MetricTile
            label={i18n("Tin đã gửi")}
            hint={i18n("Tin Zalo nhận lệnh thành công (gửi lẻ và chiến dịch), theo lúc tạo tin.")}
            metric={zbs.sent}
            spark={daily.map((day) => day.sent)}
            sparkColor="var(--viz-1)"
            footnote={i18n("{v0} khách nhận, {v1} tin qua SĐT đã tới máy", { v0: asText(formatNumber(zbs.recipients.value)), v1: asText(formatNumber(zbs.delivered.value)) })}
          />
          <MetricTile
            label={i18n("Tỷ lệ thành công")}
            hint={i18n("Tin đã gửi trên tổng tin đã gửi và tin lỗi (không tính tin bỏ qua do khách từ chối hoặc giới hạn hậu mãi).")}
            metric={zbs.success_rate}
            unit="%"
            footnote={i18n("{v0} tin lỗi, {v1} tin bỏ qua", { v0: asText(formatNumber(zbs.failed.value)), v1: asText(formatNumber(zbs.skipped.value)) })}
            attention={(zbs.success_rate.value ?? 100) < 90 && totalSent > 0}
          />
          <MetricTile
            label={i18n("Gửi qua chat Zalo")}
            hint={i18n("Phần tin gửi qua chat (UID) khi khách đã nhắn với OA. Qua chat rẻ hơn qua SĐT.")}
            metric={zbs.uid_share}
            unit="%"
            footnote={i18n("Tiền tin qua chat {v0}", { v0: asText(vnd(zbs.spend_uid.value)) })}
          />
          <MetricTile
            label={i18n("Chi phí ZBS")}
            hint={i18n("Tổng giá bán đã trừ ví cho tin ZBS trong kỳ.")}
            metric={zbs.spend}
            format={(value) => vnd(value)}
            spark={daily.map((day) => day.spend)}
            sparkColor="var(--viz-4)"
            footnote={i18n("Trung bình {v0} mỗi tin", { v0: asText(vnd(zbs.cost_per_message.value)) })}
          />
        </TileGrid>
      </Section>

      <Section title={i18n("ZCC: gọi qua Zalo")}>
        <TileGrid>
          <MetricTile
            label={i18n("Yêu cầu cấp quyền gọi")}
            hint={i18n("Yêu cầu gửi tới khách thành công trong kỳ.")}
            metric={zcc.requested}
            spark={daily.map((day) => day.zcc_requested)}
            sparkColor="var(--viz-1)"
            footnote={i18n("{v0} đang chờ, {v1} gửi lỗi", { v0: asText(formatNumber(zcc.waiting.value)), v1: asText(formatNumber(zcc.failed.value)) })}
          />
          <MetricTile
            label={i18n("Tỷ lệ khách đồng ý")}
            hint={i18n("Khách đồng ý trên tổng yêu cầu đã có kết quả (đồng ý, từ chối, hết 24 giờ không phản hồi).")}
            metric={zcc.accept_rate}
            unit="%"
            footnote={i18n("{v0} đồng ý, {v1} từ chối, {v2} không phản hồi", { v0: asText(formatNumber(zcc.accepted.value)), v1: asText(formatNumber(zcc.rejected.value)), v2: asText(formatNumber(zcc.expired.value)) })}
          />
          <MetricTile
            label={i18n("Đã gọi qua Zalo")}
            hint={i18n("Yêu cầu đã đồng ý mà nhân viên đã bấm Gọi qua Zalo.")}
            metric={zcc.called}
          />
          <MetricTile
            label={i18n("Chi phí ZCC")}
            hint={i18n("Tổng giá bán đã trừ ví cho các yêu cầu cấp quyền gọi.")}
            metric={zcc.spend}
            format={(value) => vnd(value)}
          />
        </TileGrid>
      </Section>

      <Section title={i18n("Xu hướng theo ngày")}>
        <div className="grid gap-4 lg:grid-cols-2">
          <TrendChart
            title="Tin ZBS"
            description={i18n("Tin đã gửi và tin lỗi mỗi ngày")}
            data={daily}
            series={[
              { key: "sent", label: "Đã gửi", color: "var(--viz-1)", type: mode },
              { key: "failed", label: "Lỗi", color: "var(--viz-2)", type: "line" },
            ]}
          />
          <TrendChart
            title={i18n("Yêu cầu gọi ZCC")}
            description={i18n("Yêu cầu đã gửi và khách đồng ý mỗi ngày")}
            data={daily}
            series={[
              { key: "zcc_requested", label: "Yêu cầu", color: "var(--viz-1)", type: mode },
              { key: "zcc_accepted", label: "Đồng ý", color: "var(--viz-3)", type: "line" },
            ]}
          />
        </div>
      </Section>

      <Section title={i18n("Nguồn gửi và lý do lỗi")}>
        <div className="grid gap-4 lg:grid-cols-2">
          <Panel title={i18n("Theo nguồn")} description={i18n("Gửi theo số, từ chat, ticket, hồ sơ khách và chiến dịch")}>
            {report.sources.length === 0 ? (
              <Empty>{i18n("Chưa có tin nào trong kỳ.")}</Empty>
            ) : (
              <RankedBars
                items={report.sources.map((item) => ({
                  key: item.source,
                  label: item.label,
                  value: item.sent,
                  note: `${vnd(item.spend)}${item.failed ? i18n(", {n} lỗi", { n: asText(formatNumber(item.failed)) }) : ""}`,
                }))}
              />
            )}
          </Panel>
          <Panel title={i18n("Lý do lỗi hay gặp")} description={i18n("Không tính tin xác thực (đội vận hành tự xử lý)")}>
            {report.failures.length === 0 ? (
              <Empty>{i18n("Không có tin lỗi trong kỳ.")}</Empty>
            ) : (
              <RankedBars
                color="var(--viz-2)"
                items={report.failures.map((item, index) => ({
                  key: `${item.code}-${index}`,
                  label: item.code ? `${item.message} (${item.code})` : item.message,
                  value: item.count,
                }))}
              />
            )}
          </Panel>
        </div>
      </Section>

      <Section title={i18n("Theo mẫu tin")}>
        <Panel title={i18n("Mẫu dùng nhiều nhất")} description={i18n("Tỷ lệ thành công, phần gửi qua chat và chi phí của từng mẫu")}>
          <DataTable
            rows={report.templates}
            rowKey={(row) => row.id}
            initialSort={{ key: "sent", direction: "desc" }}
            emptyText={i18n("Chưa có tin nào trong kỳ.")}
            columns={[
              {
                key: "label",
                label: "Mẫu",
                sortValue: (row) => row.label,
                render: (row) => (
                  <span className="font-medium">
                    {i18n(row.label)}
                    {row.is_promotion && <span className="text-muted-foreground font-normal"> {i18n("· Hậu mãi")}</span>}
                  </span>
                ),
              },
              { key: "sent", label: "Đã gửi", align: "right", sortValue: (row) => row.sent, render: (row) => formatNumber(row.sent) },
              { key: "failed", label: "Lỗi", align: "right", sortValue: (row) => row.failed, render: (row) => formatNumber(row.failed) },
              { key: "success", label: "Thành công", align: "right", sortValue: (row) => row.success_rate, render: (row) => formatPercent(row.success_rate, 1) },
              { key: "uid", label: "Qua chat", align: "right", sortValue: (row) => row.uid_share, render: (row) => formatPercent(row.uid_share, 0) },
              { key: "spend", label: "Chi phí", align: "right", sortValue: (row) => row.spend, render: (row) => vnd(row.spend) },
            ]}
          />
        </Panel>
      </Section>

      <Section title={i18n("Theo nhân viên")}>
        <Panel title={i18n("Tin ZBS và yêu cầu gọi ZCC")} description={i18n("Tin chiến dịch tính cho người chạy chiến dịch")}>
          <DataTable
            rows={report.staff}
            rowKey={(row) => row.user_id}
            initialSort={{ key: "sent", direction: "desc" }}
            emptyText={i18n("Chưa có số liệu trong kỳ.")}
            columns={[
              { key: "name", label: "Nhân viên", sortValue: (row) => row.name, render: (row) => <span className="font-medium">{row.name ?? i18n("Không xác định")}</span> },
              { key: "sent", label: "Tin đã gửi", group: "ZBS", align: "right", sortValue: (row) => row.sent, render: (row) => formatNumber(row.sent) },
              { key: "single", label: "Gửi lẻ", group: "ZBS", align: "right", sortValue: (row) => row.single, render: (row) => formatNumber(row.single) },
              { key: "failed", label: "Lỗi", group: "ZBS", align: "right", sortValue: (row) => row.failed, render: (row) => formatNumber(row.failed) },
              { key: "spend", label: "Chi phí", group: "ZBS", align: "right", sortValue: (row) => row.spend, render: (row) => vnd(row.spend) },
              { key: "zcc", label: "Yêu cầu", group: "ZCC", align: "right", sortValue: (row) => row.zcc_requested, render: (row) => formatNumber(row.zcc_requested) },
              { key: "accept", label: "Đồng ý", group: "ZCC", align: "right", sortValue: (row) => row.zcc_accept_rate, render: (row) => `${formatNumber(row.zcc_accepted)} (${formatPercent(row.zcc_accept_rate, 0)})` },
              { key: "called", label: "Đã gọi", group: "ZCC", align: "right", sortValue: (row) => row.zcc_called, render: (row) => formatNumber(row.zcc_called) },
            ]}
          />
        </Panel>
      </Section>

      <Section title={i18n("Chiến dịch trong kỳ")}>
        <Panel title={i18n("Chiến dịch")} description={i18n("Chiến dịch bắt đầu hoặc kết thúc trong kỳ")}>
          <DataTable
            rows={report.campaigns}
            rowKey={(row) => row.id}
            initialSort={{ key: "sent", direction: "desc" }}
            emptyText={i18n("Không có chiến dịch nào trong kỳ.")}
            columns={[
              {
                key: "name",
                label: "Chiến dịch",
                sortValue: (row) => row.name,
                render: (row) => (
                  <Link href={`/zalo-campaigns?tab=campaigns&id=${row.id}`} className="font-medium hover:underline">
                    {row.name}
                  </Link>
                ),
              },
              { key: "recipients", label: "Người nhận", align: "right", sortValue: (row) => row.recipients, render: (row) => formatNumber(row.recipients) },
              { key: "sent", label: "Đã gửi", align: "right", sortValue: (row) => row.sent, render: (row) => formatNumber(row.sent) },
              { key: "success", label: "Thành công", align: "right", sortValue: (row) => row.success_rate, render: (row) => formatPercent(row.success_rate, 1) },
              { key: "uid", label: "Qua chat", align: "right", sortValue: (row) => row.uid_share, render: (row) => formatPercent(row.uid_share, 0) },
              { key: "spend", label: "Chi phí", align: "right", sortValue: (row) => row.spend, render: (row) => vnd(row.spend) },
            ]}
          />
        </Panel>
      </Section>
    </>
  );
}

export function ZaloReportView({ range }: { range: AnalyticsRange }) {
  return (
    <ReportShell kind="zalo" range={range}>
      {(report) => <ZaloBody report={report} />}
    </ReportShell>
  );
}
