"use client";

import { Info, Network, TriangleAlert } from "lucide-react";
import type { ReactNode } from "react";
import { EmptyData } from "@/components/empty-data";
import { ReportShell } from "@/features/analytics/components/kit/analytics-page";
import {
  MetricTile,
  TileGrid,
} from "@/features/analytics/components/kit/metric-tile";
import { Funnel } from "@/features/analytics/components/kit/funnel";
import { Meter } from "@/features/analytics/components/kit/meter";
import { Panel, Section } from "@/features/analytics/components/kit/panel";
import {
  RankedBars,
  type RankedItem,
} from "@/features/analytics/components/kit/ranked-bars";
import {
  Fact,
  SegmentedBar,
} from "@/features/analytics/components/kit/segmented-bar";
import { StatTile } from "@/features/analytics/components/kit/stat-tile";
import {
  stackedMode,
  TrendChart,
} from "@/features/analytics/components/kit/trend-chart";
import {
  describeDelta,
  formatCompact,
  formatNumber,
  formatPercent,
} from "@/features/analytics/lib/format";
import {
  AI_ASSIST_ACTIONS,
  AI_INTENT,
  LANGUAGES,
  channelLabel,
  plainLabel,
} from "@/features/analytics/lib/labels";
import type {
  AiBlock,
  AiReport,
  AnalyticsRange,
  Metric,
} from "@/services/analytics/service";
import { AiGapsPanel } from "./ai-gaps-panel";
import { AiReviewSection } from "./ai-review-section";

const INTENT_COLORS: Record<string, string> = {
  high: "var(--viz-ord-5)",
  medium: "var(--viz-ord-3)",
  low: "var(--viz-ord-1)",
};

function Notice({ children, tone = "info" }: { children: ReactNode; tone?: "info" | "warning" }) {
  const Icon = tone === "warning" ? TriangleAlert : Info;
  return (
    <div className="bg-muted/40 flex items-start gap-2.5 rounded-lg border px-3 py-2.5 text-xs leading-relaxed">
      <Icon
        className="mt-0.5 size-4 shrink-0"
        style={{ color: tone === "warning" ? "var(--viz-status-warning)" : "var(--viz-1)" }}
        aria-hidden
      />
      <p>{children}</p>
    </div>
  );
}

function SessionsSection({ block, graphId }: { block: AiBlock; graphId: string | undefined }) {
  const { kpis } = block;
  const mode = stackedMode(block.daily.length);
  const daily = block.daily.map((day) => ({ ...day, self_served: day.sessions - day.handoff }));
  const segments = block.segments.map((row) => ({
    key: row.segment,
    label: row.segment === "unclassified" ? "Chưa phân loại" : row.segment,
    value: row.sessions,
  }));
  const intent: RankedItem[] = block.intent.map((row) => ({
    key: row.level,
    label: plainLabel(AI_INTENT, row.level),
    value: row.sessions,
    color: INTENT_COLORS[row.level],
  }));

  return (
    <>
      <Section title="Hiệu quả của bot">
        <TileGrid>
          <MetricTile
            label="Phiên chat"
            hint="Phiên chat khách bắt đầu trong kỳ."
            metric={kpis.sessions}
            spark={block.daily.map((day) => day.sessions)}
            sparkColor="var(--viz-1)"
          />
          <MetricTile
            label="Bot tự xử lý"
            hint="Phiên không phải chuyển cho nhân viên."
            metric={kpis.self_served_rate}
            unit="%"
            footnote={`${formatNumber(kpis.handoff_sessions)} phiên phải chuyển nhân viên`}
          />
          <StatTile
            label="Phiên có trao đổi"
            hint="Phiên có từ 2 lượt trở lên. Phiên chỉ có một lượt thường là khách chào rồi rời đi."
            value={formatNumber(kpis.engaged_sessions)}
            hideDelta
            footnote={`${formatPercent(kpis.sessions.value ? (kpis.engaged_sessions / kpis.sessions.value) * 100 : null, 0)} số phiên`}
          />
          <MetricTile
            label="Thu được lead"
            hint="Phiên bot thu được thông tin liên hệ của khách."
            metric={kpis.lead_sessions}
            spark={block.daily.map((day) => day.leads)}
            sparkColor="var(--viz-3)"
            footnote={`Chiếm ${formatPercent(kpis.lead_rate.value, 1)} số phiên`}
          />
          <MetricTile
            label="Khách tạo từ lead AI"
            hint="Khách được tạo trong kỳ từ lead mà AI agent thu được."
            metric={kpis.converted_customers}
          />
          <MetricTile
            label="Lượt trao đổi TB mỗi phiên"
            metric={kpis.avg_turns}
            format={(value) => formatNumber(value, 1)}
            footnote={`${formatNumber(kpis.turns.value)} lượt trong kỳ`}
          />
          <MetricTile
            label="Tỷ lệ trả lời được"
            hint="Lượt bot trả lời được trên tổng lượt (phần còn lại là lượt bot từ chối vì không có kiến thức)."
            metric={kpis.answered_rate}
            unit="%"
          />
          <MetricTile
            label="Token đã dùng"
            hint="Token mô hình ngôn ngữ (vào và ra) của các phiên trong kỳ. Ít hơn là tốt hơn khi chất lượng không đổi."
            metric={kpis.tokens_total}
            format={formatCompact}
            footnote={`TB ${formatNumber(kpis.tokens_per_session.value)} token mỗi phiên`}
            spark={block.daily.map((day) => day.tokens)}
            sparkColor="var(--viz-1)"
          />
        </TileGrid>
      </Section>

      <div className="grid gap-4 lg:grid-cols-2">
        <TrendChart
          title="Phiên chat theo ngày"
          description="Bot tự xử lý và chuyển nhân viên, cộng lại là tổng phiên"
          data={daily}
          series={[
            { key: "self_served", label: "Bot tự xử lý", color: "var(--viz-3)", stackId: "sessions", type: mode },
            { key: "handoff", label: "Chuyển nhân viên", color: "var(--viz-2)", stackId: "sessions", type: mode },
          ]}
        />
        <TrendChart
          title="Token mỗi ngày"
          data={daily}
          formatValue={(value) => formatNumber(value)}
          series={[{ key: "tokens", label: "Token", color: "var(--viz-1)", type: "area" }]}
        />
      </div>

      <Section title="Khách hỏi gì và quan tâm đến mức nào">
        <div className="grid gap-4 lg:grid-cols-3">
          <Panel
            title="Phễu từ phiên chat đến khách hàng"
            description="Mỗi bước là một phần của bước trước; phần trăm là tỷ lệ so với bước trước"
          >
            <Funnel
              steps={[
                { key: "sessions", label: "Phiên chat", count: block.funnel[0]?.count ?? 0 },
                { key: "engaged", label: "Có trao đổi (từ 2 lượt)", count: block.funnel[1]?.count ?? 0 },
                { key: "leads", label: "Thu được thông tin liên hệ", count: block.funnel[2]?.count ?? 0 },
                { key: "customers", label: "Thành khách hàng", count: block.funnel[3]?.count ?? 0, hint: "Khách tạo từ lead của AI trong kỳ, tính từ dữ liệu OmniHub" },
              ]}
            />
          </Panel>
          <Panel
            title="Chủ đề khách hỏi"
            description="Phiên theo chủ đề do AI phân loại; chủ đề nào hay phải chuyển nhân viên thì cần thêm kiến thức"
            className="lg:col-span-2"
          >
            {block.topics.length === 0 ? (
              <p className="text-muted-foreground py-8 text-center text-sm">
                Chưa phân loại được chủ đề trong kỳ.
              </p>
            ) : (
              <RankedBars
                items={block.topics.map((row) => ({
                  key: row.topic,
                  label: row.topic,
                  value: row.sessions,
                  note:
                    row.handoff_rate !== null && row.handoff_rate > 0
                      ? `${formatPercent(row.handoff_rate, 0)} chuyển nhân viên`
                      : undefined,
                }))}
              />
            )}
          </Panel>
          <Panel
            title="Mức quan tâm mua"
            description="Điểm quan tâm cao nhất AI ghi nhận trong phiên. Mốc chia mức do OmniHub đặt."
          >
            <RankedBars items={intent} max={Math.max(...intent.map((item) => item.value), 1)} />
          </Panel>
          <Panel title="Phân khúc khách" description="Nhóm khách AI nhận diện được">
            {segments.length === 0 ? (
              <p className="text-muted-foreground py-8 text-center text-sm">Chưa có phiên nào.</p>
            ) : (
              <RankedBars items={segments} />
            )}
          </Panel>
          <Panel title="Ngôn ngữ" description="Ngôn ngữ khách dùng để chat">
            {block.languages.length === 0 ? (
              <p className="text-muted-foreground py-8 text-center text-sm">Chưa có phiên nào.</p>
            ) : (
              <RankedBars
                items={block.languages.map((row) => ({
                  key: row.language,
                  label: plainLabel(LANGUAGES, row.language),
                  value: row.sessions,
                }))}
              />
            )}
          </Panel>
        </div>
      </Section>

      <AiReviewSection review={block.review} graphId={graphId} />
    </>
  );
}

function ResourcesSection({ report }: { report: AiReport }) {
  const { plan, knowledge_base: kb, staff_assist: assist, chatwoot_bot: bot } = report;
  const channels = report.channels ?? [];

  return (
    <Section
      title="Hạn mức, tri thức và vận hành"
      description="Tình trạng hiện tại của hạn mức token và kho tri thức, không theo khoảng ngày."
    >
      <div className="grid gap-4 lg:grid-cols-3">
        <Panel title="Hạn mức token trong tháng" description="Hết hạn mức thì bot ngừng trả lời khách">
          {plan ? (
            <div className="space-y-4">
              <Meter
                label="Token đã dùng"
                used={plan.tokens_used}
                limit={plan.tokens_limit}
                unit="token"
                formatValue={formatCompact}
              />
              <dl className="space-y-1.5 border-t pt-3">
                <Fact label="Gói dịch vụ" value={plan.label ?? "Không giới hạn"} />
                {kb?.chat_requests_per_day && (
                  <Fact label="Tin nhắn chat tối đa mỗi ngày" value={formatNumber(kb.chat_requests_per_day)} />
                )}
              </dl>
            </div>
          ) : (
            <p className="text-muted-foreground py-6 text-center text-sm">Chưa có thông tin gói.</p>
          )}
        </Panel>

        <Panel title="Sức khỏe tri thức" description="Tài liệu, FAQ và dung lượng của kho tri thức">
          {kb ? (
            <div className="space-y-4">
              <dl className="space-y-1.5">
                <Fact label="Tài liệu sẵn sàng" value={`${formatNumber(kb.documents.ready)} / ${formatNumber(kb.documents.total)}`} emphasis />
                <Fact label="Đang chờ xử lý" value={formatNumber(kb.documents.pending)} emphasis={kb.documents.pending > 0} />
                <Fact label="Câu hỏi FAQ" value={formatNumber(kb.faqs)} />
                <Fact label="Mâu thuẫn chưa xử lý" value={formatNumber(kb.conflicts_unresolved)} emphasis={kb.conflicts_unresolved > 0} />
                <Fact label="AI agent đang bật" value={`${formatNumber(kb.agents.enabled)} / ${formatNumber(kb.agents.total)}`} />
              </dl>
              <div className="space-y-3 border-t pt-3">
                <Meter label="Số tài liệu" used={kb.documents_quota.used} limit={kb.documents_quota.limit} />
                <Meter
                  label="Dung lượng"
                  used={kb.storage_quota.used}
                  limit={kb.storage_quota.limit}
                  unit="MB"
                />
              </div>
            </div>
          ) : (
            <p className="text-muted-foreground py-6 text-center text-sm">
              Chưa lấy được thông tin kho tri thức.
            </p>
          )}
        </Panel>

        <Panel title="Kênh có phiên chat" description="Phiên thử nghiệm được đánh dấu riêng">
          {channels.length === 0 ? (
            <p className="text-muted-foreground py-6 text-center text-sm">Chưa có phiên nào.</p>
          ) : (
            <RankedBars
              items={channels.map((row) => ({
                key: row.channel,
                label: channelLabel(row.channel),
                value: row.sessions,
                note: row.is_test ? "thử nghiệm" : undefined,
                color: row.is_test ? "var(--muted-foreground)" : undefined,
              }))}
            />
          )}
        </Panel>

        {assist && (
          <Panel
            title="Nhân viên dùng AI hỗ trợ"
            description="Gợi ý trả lời, tóm tắt hội thoại, soạn ticket"
          >
            <div className="space-y-4">
              <div className="flex items-end justify-between gap-3">
                <div>
                  <p className="text-3xl font-semibold tracking-tight">{formatNumber(assist.uses.value)}</p>
                  <p className="text-muted-foreground text-xs">
                    lượt dùng bởi {formatNumber(assist.users)} nhân viên
                  </p>
                </div>
                <DeltaText metric={assist.uses} />
              </div>
              {assist.by_action.length > 0 && (
                <RankedBars
                  items={assist.by_action.map((row) => ({
                    key: row.key,
                    label: plainLabel(AI_ASSIST_ACTIONS, row.key),
                    value: row.count,
                  }))}
                />
              )}
              <dl className="border-t pt-3">
                <Fact
                  label="Câu bot không biết đã thành FAQ"
                  value={formatNumber(assist.gaps_to_faq.value)}
                />
              </dl>
            </div>
          </Panel>
        )}

        {bot && (
          <Panel
            title="Bot trả lời trong hội thoại"
            description="Hội thoại bot tự giải quyết so với số lần bot chuyển cho người, theo số liệu hội thoại"
          >
            {bot.resolutions + bot.handoffs === 0 ? (
              <p className="text-muted-foreground py-6 text-center text-sm">
                Chưa có hội thoại do bot xử lý trong kỳ.
              </p>
            ) : (
              <div className="space-y-4">
                <SegmentedBar
                  segments={[
                    { key: "resolved", label: "Bot tự giải quyết", value: bot.resolutions, color: "var(--viz-3)" },
                    { key: "handoff", label: "Bot chuyển cho người", value: bot.handoffs, color: "var(--viz-2)" },
                  ]}
                />
                <dl className="border-t pt-3">
                  <Fact label="Tỷ lệ bot giữ được hội thoại" value={formatPercent(bot.containment_rate.value, 0)} emphasis />
                </dl>
              </div>
            )}
          </Panel>
        )}
      </div>
    </Section>
  );
}

function DeltaText({ metric }: { metric: Metric }) {
  const delta = describeDelta(metric);
  if (!delta) return null;
  return (
    <span
      className="text-xs font-medium"
      style={{
        color:
          delta.tone === "good"
            ? "var(--viz-good-text)"
            : delta.tone === "bad"
              ? "var(--viz-bad-text)"
              : undefined,
      }}
    >
      {delta.text} so với kỳ trước
    </span>
  );
}

function AiBody({ report, includeTests }: { report: AiReport; includeTests: boolean }) {
  if (!report.enabled) {
    return (
      <EmptyData
        icon={Network}
        title="Chưa có đồ thị tri thức"
        description="Doanh nghiệp chưa được gắn đồ thị tri thức nên chưa có số liệu AI để hiển thị."
        showButton={false}
      />
    );
  }

  const block = includeTests ? report.all : report.customer;
  const tests = report.test_sessions ?? 0;

  return (
    <>
      <div className="space-y-2">
        {report.truncated && (
          <Notice tone="warning">
            Kỳ này có hơn {formatNumber(report.session_cap)} phiên chat nên số liệu chỉ gồm phần đầu danh sách. Hãy thu hẹp khoảng ngày để có số liệu đầy đủ.
          </Notice>
        )}
        {!report.available && (
          <Notice tone="warning">
            Chưa đọc được danh sách phiên chat từ hệ thống AI. Các phần hạn mức và tri thức bên dưới vẫn hiển thị nếu có.
          </Notice>
        )}
        {report.available && tests > 0 && (
          <Notice>
            {includeTests
              ? `Đang gồm cả ${formatNumber(tests)} phiên thử nghiệm của nhân viên (trang quản trị, xem thử agent). Tắt công tắc để chỉ xem khách thật.`
              : `Đang ẩn ${formatNumber(tests)} phiên thử nghiệm của nhân viên (trang quản trị, xem thử agent) để số liệu phản ánh khách thật.`}
          </Notice>
        )}
      </div>

      {block ? (
        <SessionsSection block={block} graphId={report.graph_id} />
      ) : (
        <EmptyData
          icon={TriangleAlert}
          title="Chưa có số liệu phiên chat"
          description="Hệ thống AI chưa phản hồi. Bạn thử lại sau ít phút."
          showButton={false}
        />
      )}

      <ResourcesSection report={report} />
      <AiGapsPanel gaps={report.gaps} graphId={report.graph_id} />
    </>
  );
}

export function AiReportView({
  range,
  includeTests,
}: {
  range: AnalyticsRange;
  includeTests: boolean;
}) {
  return (
    <ReportShell kind="ai" range={range}>
      {(report) => <AiBody report={report} includeTests={includeTests} />}
    </ReportShell>
  );
}
