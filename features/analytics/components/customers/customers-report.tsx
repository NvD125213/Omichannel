"use client";



import { asText } from "@/lib/i18n/translate";
import { useLocale } from "@/contexts/locale-context";
import Link from "next/link";
import { ReportShell } from "@/features/analytics/components/kit/analytics-page";
import { DataTable } from "@/features/analytics/components/kit/data-table";
import {
  MetricTile,
  TileGrid,
} from "@/features/analytics/components/kit/metric-tile";
import { Panel, Section } from "@/features/analytics/components/kit/panel";
import { RankedBars } from "@/features/analytics/components/kit/ranked-bars";
import { Fact } from "@/features/analytics/components/kit/segmented-bar";
import { StatTile } from "@/features/analytics/components/kit/stat-tile";
import {
  singleMode,
  TrendChart,
} from "@/features/analytics/components/kit/trend-chart";
import {
  formatDateTime,
  formatNumber,
  formatPercent,
} from "@/features/analytics/lib/format";
import {
  CUSTOMER_SOURCE,
  SCORECARD_HINTS,
  plainLabel,
} from "@/features/analytics/lib/labels";
import type { AnalyticsRange, CustomersReport } from "@/services/analytics/service";

const HEX_COLOR = /^#[0-9a-f]{3,8}$/i;

function CareSnapshot({ care }: { care: CustomersReport["care"] }) {
  const { tx: i18n } = useLocale();
  const known = care.health.ok + care.health.attention + care.health.risk;
  return (
    <Section title={i18n("Chăm sóc khách hàng hiện tại")}>
      <TileGrid>
        <StatTile
          label={i18n("Khách rủi ro")}
          hint={i18n("Khách đang khớp ít nhất một quy tắc mức rủi ro của doanh nghiệp. Bấm vào trang Chăm sóc để xem lý do từng khách.")}
          value={formatNumber(care.health.risk)}
          hideDelta
          footnote={
            care.risk_rate === null
              ? i18n("Chưa tính tình trạng")
              : i18n("{v0} trên {v1} khách đã tính", { v0: asText(formatPercent(care.risk_rate, 0)), v1: asText(formatNumber(known)) })
          }
        />
        <StatTile
          label={i18n("Khách cần chú ý")}
          value={formatNumber(care.health.attention)}
          hideDelta
        />
        <StatTile
          label={i18n("Quá hạn chăm sóc")}
          hint={i18n("Khách đã qua hạn liên hệ lại theo quy tắc chăm sóc.")}
          value={formatNumber(care.care_overdue)}
          hideDelta
          footnote={i18n("{v0} khách chưa có nhóm phụ trách", { v0: asText(formatNumber(care.without_group)) })}
        />
        <StatTile
          label={i18n("Không trao đổi quá 30 ngày")}
          value={formatNumber(care.silent.d30)}
          hideDelta
          footnote={i18n("{v0} quá 60 ngày, {v1} quá 90 ngày", { v0: asText(formatNumber(care.silent.d60)), v1: asText(formatNumber(care.silent.d90)) })}
        />
      </TileGrid>
      <p className="text-muted-foreground mt-2 text-xs">
        {i18n("Tính theo công ty và khách lẻ, không đếm riêng đầu mối. Ảnh chụp lúc xem, không phụ thuộc khoảng ngày đã chọn.")}{" "}
        <Link href="/customer-care?view=issues" className="text-primary hover:underline">
          {i18n("Xem danh sách khách cần chú ý")}
        </Link>
      </p>
    </Section>
  );
}

function CustomersBody({ report }: { report: CustomersReport }) {
  const { tx: i18n } = useLocale();
  const { kpis, quality, growth } = report;
  const mode = singleMode(growth.length);
  const reachable = kpis.total ? (kpis.chat_reachable / kpis.total) * 100 : null;

  return (
    <>
      <Section title={i18n("Chỉ số trong kỳ")}>
        <TileGrid>
          <MetricTile
            label={i18n("Khách hàng mới")}
            hint={SCORECARD_HINTS.customers_new}
            metric={kpis.new}
            spark={growth.map((day) => day.new)}
            sparkColor="var(--viz-1)"
          />
          <MetricTile
            label={i18n("Khách có tương tác")}
            hint={SCORECARD_HINTS.customers_active}
            metric={kpis.active}
          />
          <MetricTile
            label={i18n("Khách quay lại")}
            hint={i18n("Khách có từ 2 ticket hoặc cuộc gọi trở lên trong kỳ.")}
            metric={kpis.repeat}
          />
          <MetricTile
            label={i18n("Lead thu được")}
            hint={i18n("Thông tin liên hệ khách để lại qua bot, form hoặc live chat trong kỳ.")}
            metric={kpis.leads}
          />
          <MetricTile
            label={i18n("Chuyển đổi lead")}
            hint={i18n("Lead đã được chuyển thành hồ sơ khách trên lead thu được trong kỳ.")}
            metric={kpis.lead_conversion}
            unit="%"
          />
          <StatTile
            label={i18n("Khách từ AI chatbot")}
            hint={i18n("Khách được tạo trong kỳ từ lead mà AI agent thu được.")}
            value={formatNumber(kpis.ai_converted)}
            hideDelta
          />
          <StatTile
            label={i18n("Tổng số khách hàng")}
            value={formatNumber(kpis.total)}
            hideDelta
            footnote={i18n("{v0} khách đang có ticket mở", { v0: asText(formatNumber(kpis.with_open_tickets)) })}
          />
          <StatTile
            label={i18n("Nhắn được qua chat")}
            hint={i18n("Khách đã liên kết với một cuộc trò chuyện nên có thể nhắn trực tiếp.")}
            value={formatPercent(reachable, 0)}
            hideDelta
            footnote={i18n("{v0} trên {v1} khách", { v0: asText(formatNumber(kpis.chat_reachable)), v1: asText(formatNumber(kpis.total)) })}
          />
        </TileGrid>
      </Section>

      <div className="grid gap-4 lg:grid-cols-2">
        <TrendChart
          title={i18n("Khách hàng mới theo ngày")}
          data={growth}
          series={[{ key: "new", label: "Khách mới", color: "var(--viz-1)", type: mode }]}
        />
        <TrendChart
          title={i18n("Tổng số khách hàng")}
          description={i18n("Tích lũy theo ngày")}
          data={growth}
          series={[{ key: "total", label: "Tổng khách", color: "var(--viz-1)", type: "area" }]}
        />
      </div>

      <CareSnapshot care={report.care} />

      <Section title={i18n("Nguồn và phân loại")}>
        <div className="grid gap-4 lg:grid-cols-3">
          <Panel title={i18n("Nguồn khách mới")} description={i18n("Khách tạo trong kỳ theo cách vào hệ thống")}>
            {report.new_by_source.length === 0 ? (
              <p className="text-muted-foreground py-6 text-center text-sm">{i18n("Chưa có khách mới.")}</p>
            ) : (
              <RankedBars
                items={report.new_by_source.map((row) => ({
                  key: row.key,
                  label: plainLabel(CUSTOMER_SOURCE, row.key),
                  value: row.count,
                }))}
              />
            )}
          </Panel>
          <Panel title={i18n("Phân loại theo thẻ")} description={i18n("Số khách đang gắn từng thẻ")}>
            {report.by_tag.length === 0 ? (
              <p className="text-muted-foreground py-6 text-center text-sm">{i18n("Chưa gắn thẻ nào.")}</p>
            ) : (
              <RankedBars
                items={report.by_tag.map((row) => ({
                  key: row.key,
                  label: row.key,
                  value: row.count,
                  swatch: row.color && HEX_COLOR.test(row.color) ? row.color : undefined,
                }))}
              />
            )}
          </Panel>
          <Panel
            title={i18n("Chất lượng dữ liệu")}
            description={i18n("Hồ sơ đủ thông tin thì mới gọi, nhắn và nhận diện được khách.")}
          >
            <div className="space-y-4">
              <RankedBars
                max={100}
                formatValue={(value) => formatPercent(value, 0)}
                items={[
                  { key: "phone", label: "Có số điện thoại hợp lệ", value: quality.with_phone_rate ?? 0 },
                  { key: "email", label: "Có email", value: quality.with_email_rate ?? 0 },
                  { key: "chat", label: "Nhắn được qua chat", value: reachable ?? 0 },
                ]}
              />
              <dl className="border-t pt-3">
                <Fact
                  label={i18n("Hồ sơ trùng số điện thoại")}
                  value={
                    quality.duplicate_groups
                      ? i18n("{customers} hồ sơ / {groups} nhóm", { customers: asText(formatNumber(quality.duplicate_customers)), groups: asText(formatNumber(quality.duplicate_groups)) })
                      : i18n("Không có")
                  }
                  emphasis={quality.duplicate_groups > 0}
                />
              </dl>
              {quality.duplicate_groups > 0 && (
                <p className="text-muted-foreground text-xs leading-relaxed">
                  {i18n("Các hồ sơ cùng 9 số cuối nên được gộp để lịch sử ticket và cuộc gọi nằm cùng một chỗ.")}
                </p>
              )}
            </div>
          </Panel>
        </div>
      </Section>

      <Section title={i18n("Khách tương tác nhiều nhất")}>
        <Panel
          title={i18n("Top khách hàng trong kỳ")}
          description={i18n("Xếp theo tổng số ticket, cuộc gọi và ghi chú")}
        >
          <DataTable
            rows={report.top_customers}
            rowKey={(row) => row.customer_id}
            emptyText={i18n("Chưa có khách nào tương tác trong kỳ.")}
            columns={[
              {
                key: "name",
                label: "Khách hàng",
                render: (row) => (
                  <div className="min-w-0">
                    <Link href={`/customers/${row.customer_id}`} className="font-medium hover:underline">
                      {row.name ?? i18n("Chưa đặt tên")}
                    </Link>
                    <p className="text-muted-foreground text-xs tabular-nums">{row.phone ?? "—"}</p>
                  </div>
                ),
              },
              { key: "tickets", label: "Ticket", align: "right", sortValue: (row) => row.tickets, render: (row) => formatNumber(row.tickets) },
              { key: "calls", label: "Cuộc gọi", align: "right", sortValue: (row) => row.calls, render: (row) => formatNumber(row.calls) },
              { key: "notes", label: "Ghi chú", align: "right", sortValue: (row) => row.notes, render: (row) => formatNumber(row.notes) },
              { key: "last", label: "Gần nhất", align: "right", sortValue: (row) => row.last_at, render: (row) => formatDateTime(row.last_at) },
            ]}
          />
        </Panel>
      </Section>
    </>
  );
}

export function CustomersReportView({ range }: { range: AnalyticsRange }) {
  return (
    <ReportShell kind="customers" range={range}>
      {(report) => <CustomersBody report={report} />}
    </ReportShell>
  );
}
