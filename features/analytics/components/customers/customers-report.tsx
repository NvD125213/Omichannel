"use client";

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
  const known = care.health.ok + care.health.attention + care.health.risk;
  return (
    <Section title="Chăm sóc khách hàng hiện tại">
      <TileGrid>
        <StatTile
          label="Khách rủi ro"
          hint="Khách đang khớp ít nhất một quy tắc mức rủi ro của doanh nghiệp. Bấm vào trang Chăm sóc để xem lý do từng khách."
          value={formatNumber(care.health.risk)}
          hideDelta
          footnote={
            care.risk_rate === null
              ? "Chưa tính tình trạng"
              : `${formatPercent(care.risk_rate, 0)} trên ${formatNumber(known)} khách đã tính`
          }
        />
        <StatTile
          label="Khách cần chú ý"
          value={formatNumber(care.health.attention)}
          hideDelta
        />
        <StatTile
          label="Quá hạn chăm sóc"
          hint="Khách đã qua hạn liên hệ lại theo quy tắc chăm sóc."
          value={formatNumber(care.care_overdue)}
          hideDelta
          footnote={`${formatNumber(care.without_group)} khách chưa có nhóm phụ trách`}
        />
        <StatTile
          label="Không trao đổi quá 30 ngày"
          value={formatNumber(care.silent.d30)}
          hideDelta
          footnote={`${formatNumber(care.silent.d60)} quá 60 ngày, ${formatNumber(care.silent.d90)} quá 90 ngày`}
        />
      </TileGrid>
      <p className="text-muted-foreground mt-2 text-xs">
        Tính theo công ty và khách lẻ, không đếm riêng đầu mối. Ảnh chụp lúc xem,
        không phụ thuộc khoảng ngày đã chọn.{" "}
        <Link href="/customer-care?view=issues" className="text-primary hover:underline">
          Xem danh sách khách cần chú ý
        </Link>
      </p>
    </Section>
  );
}

function CustomersBody({ report }: { report: CustomersReport }) {
  const { kpis, quality, growth } = report;
  const mode = singleMode(growth.length);
  const reachable = kpis.total ? (kpis.chat_reachable / kpis.total) * 100 : null;

  return (
    <>
      <Section title="Chỉ số trong kỳ">
        <TileGrid>
          <MetricTile
            label="Khách hàng mới"
            hint={SCORECARD_HINTS.customers_new}
            metric={kpis.new}
            spark={growth.map((day) => day.new)}
            sparkColor="var(--viz-1)"
          />
          <MetricTile
            label="Khách có tương tác"
            hint={SCORECARD_HINTS.customers_active}
            metric={kpis.active}
          />
          <MetricTile
            label="Khách quay lại"
            hint="Khách có từ 2 ticket hoặc cuộc gọi trở lên trong kỳ."
            metric={kpis.repeat}
          />
          <MetricTile
            label="Lead thu được"
            hint="Thông tin liên hệ khách để lại qua bot, form hoặc live chat trong kỳ."
            metric={kpis.leads}
          />
          <MetricTile
            label="Chuyển đổi lead"
            hint="Lead đã được chuyển thành hồ sơ khách trên lead thu được trong kỳ."
            metric={kpis.lead_conversion}
            unit="%"
          />
          <StatTile
            label="Khách từ AI chatbot"
            hint="Khách được tạo trong kỳ từ lead mà AI agent thu được."
            value={formatNumber(kpis.ai_converted)}
            hideDelta
          />
          <StatTile
            label="Tổng số khách hàng"
            value={formatNumber(kpis.total)}
            hideDelta
            footnote={`${formatNumber(kpis.with_open_tickets)} khách đang có ticket mở`}
          />
          <StatTile
            label="Nhắn được qua chat"
            hint="Khách đã liên kết với một cuộc trò chuyện nên có thể nhắn trực tiếp."
            value={formatPercent(reachable, 0)}
            hideDelta
            footnote={`${formatNumber(kpis.chat_reachable)} trên ${formatNumber(kpis.total)} khách`}
          />
        </TileGrid>
      </Section>

      <div className="grid gap-4 lg:grid-cols-2">
        <TrendChart
          title="Khách hàng mới theo ngày"
          data={growth}
          series={[{ key: "new", label: "Khách mới", color: "var(--viz-1)", type: mode }]}
        />
        <TrendChart
          title="Tổng số khách hàng"
          description="Tích lũy theo ngày"
          data={growth}
          series={[{ key: "total", label: "Tổng khách", color: "var(--viz-1)", type: "area" }]}
        />
      </div>

      <CareSnapshot care={report.care} />

      <Section title="Nguồn và phân loại">
        <div className="grid gap-4 lg:grid-cols-3">
          <Panel title="Nguồn khách mới" description="Khách tạo trong kỳ theo cách vào hệ thống">
            {report.new_by_source.length === 0 ? (
              <p className="text-muted-foreground py-6 text-center text-sm">Chưa có khách mới.</p>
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
          <Panel title="Phân loại theo thẻ" description="Số khách đang gắn từng thẻ">
            {report.by_tag.length === 0 ? (
              <p className="text-muted-foreground py-6 text-center text-sm">Chưa gắn thẻ nào.</p>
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
            title="Chất lượng dữ liệu"
            description="Hồ sơ đủ thông tin thì mới gọi, nhắn và nhận diện được khách."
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
                  label="Hồ sơ trùng số điện thoại"
                  value={
                    quality.duplicate_groups
                      ? `${formatNumber(quality.duplicate_customers)} hồ sơ / ${formatNumber(quality.duplicate_groups)} nhóm`
                      : "Không có"
                  }
                  emphasis={quality.duplicate_groups > 0}
                />
              </dl>
              {quality.duplicate_groups > 0 && (
                <p className="text-muted-foreground text-xs leading-relaxed">
                  Các hồ sơ cùng 9 số cuối nên được gộp để lịch sử ticket và cuộc gọi nằm cùng một chỗ.
                </p>
              )}
            </div>
          </Panel>
        </div>
      </Section>

      <Section title="Khách tương tác nhiều nhất">
        <Panel
          title="Top khách hàng trong kỳ"
          description="Xếp theo tổng số ticket, cuộc gọi và ghi chú"
        >
          <DataTable
            rows={report.top_customers}
            rowKey={(row) => row.customer_id}
            emptyText="Chưa có khách nào tương tác trong kỳ."
            columns={[
              {
                key: "name",
                label: "Khách hàng",
                render: (row) => (
                  <div className="min-w-0">
                    <Link href={`/customers/${row.customer_id}`} className="font-medium hover:underline">
                      {row.name ?? "Chưa đặt tên"}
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
