"use client";



import { asText } from "@/lib/i18n/translate";
import { useLocale } from "@/contexts/locale-context";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { AlertList } from "@/features/analytics/components/kit/alert-list";
import { ReportShell } from "@/features/analytics/components/kit/analytics-page";
import { Funnel } from "@/features/analytics/components/kit/funnel";
import { InsightList } from "@/features/analytics/components/kit/insight-list";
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
import { TileGrid } from "@/features/analytics/components/kit/metric-tile";
import { valueNode } from "@/features/analytics/components/kit/value";
import {
  singleMode,
  stackedMode,
  TrendChart,
} from "@/features/analytics/components/kit/trend-chart";
import {
  describeDelta,
  formatByUnit,
  formatCompact,
  formatMinutes,
  formatNumber,
  formatPercent,
} from "@/features/analytics/lib/format";
import {
  GROUP_TITLES,
  SCORECARD_HINTS,
  SCORECARD_LABELS,
} from "@/features/analytics/lib/labels";
import type {
  AnalyticsRange,
  ExecutiveReport,
  ScorecardCard,
  ScorecardGroup,
} from "@/services/analytics/service";

const GROUP_ORDER: ScorecardGroup[] = ["tickets", "calls", "csat", "customers", "ai"];

const SAMPLE_NOUN: Record<string, string> = {
  sla_compliance: "ticket có SLA",
  answer_rate: "cuộc gọi đến",
  avg_score: "đánh giá",
  csat_rate: "đánh giá",
  ai_self_served_rate: "phiên chat",
};

/** Đường xu hướng nhỏ của từng thẻ, lấy từ chuỗi theo ngày. */
function sparkOf(card: ScorecardCard, trend: ExecutiveReport["trend"]) {
  switch (card.key) {
    case "tickets_created":
      return { values: trend.tickets.map((day) => day.created), color: "var(--viz-1)" };
    case "tickets_resolved":
      return { values: trend.tickets.map((day) => day.resolved), color: "var(--viz-3)" };
    case "calls_inbound":
      return { values: trend.calls.map((day) => day.inbound), color: "var(--viz-1)" };
    case "calls_missed":
      return { values: trend.calls.map((day) => day.missed), color: "var(--viz-2)" };
    case "ai_sessions":
      return { values: (trend.ai ?? []).map((day) => day.sessions), color: "var(--viz-1)" };
    case "ai_lead_sessions":
      return { values: (trend.ai ?? []).map((day) => day.leads), color: "var(--viz-3)" };
    default:
      return null;
  }
}

function ScorecardTile({ card, trend }: { card: ScorecardCard; trend: ExecutiveReport["trend"] }) {
  const { tx: i18n } = useLocale();
  const spark = sparkOf(card, trend);
  const isQuota = card.key === "ai_tokens_pct";
  const noun = SAMPLE_NOUN[card.key];

  return (
    <StatTile
      label={i18n(SCORECARD_LABELS[card.key]) ?? card.key}
      hint={i18n(SCORECARD_HINTS[card.key])}
      value={valueNode(card.value, card.unit)}
      delta={isQuota ? null : describeDelta(card, card.unit)}
      hideDelta={isQuota}
      status={card.status}
      statusLabels={isQuota ? { good: "Còn nhiều", warn: "Gần hết", bad: "Đã hết" } : undefined}
      target={
        isQuota
          ? "Cảnh báo từ 80% hạn mức"
          : card.target !== null
            ? i18n("Mục tiêu từ {v0}", { v0: asText(formatByUnit(card.target, card.unit)) })
            : undefined
      }
      footnote={
        noun && card.sample !== null
          ? i18n("Trên {v0} {noun}{v2}", { v0: asText(formatNumber(card.sample)), noun: asText(noun), v2: asText(card.sample < 10 ? ", mẫu còn nhỏ" : "") })
          : undefined
      }
      spark={spark?.values}
      sparkColor={spark?.color}
    />
  );
}

function CallbackPanel({ report }: { report: ExecutiveReport }) {
  const { tx: i18n } = useLocale();
  const { callbacks } = report;
  return (
    <Panel
      title={i18n("Gọi lại cuộc gọi nhỡ")}
      description={i18n("Cuộc gọi nhỡ trong kỳ đã có cuộc gọi đi hoặc cuộc gọi đến được nghe từ cùng số.")}
    >
      {callbacks.missed === 0 ? (
        <p className="text-muted-foreground py-6 text-center text-sm">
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
            <Fact label={i18n("Gọi lại trong 1 giờ")} value={formatPercent(callbacks.within_hour_rate, 0)} />
            <Fact label={i18n("Thời gian gọi lại (trung vị)")} value={formatMinutes(callbacks.median_callback_minutes)} />
          </dl>
        </div>
      )}
    </Panel>
  );
}

function BacklogPanel({ report }: { report: ExecutiveReport }) {
  const { tx: i18n } = useLocale();
  const { backlog } = report;
  const items: RankedItem[] = backlog.aging.map((bucket, index) => ({
    key: bucket.label,
    label: bucket.label,
    value: bucket.count,
    color: `var(--viz-ord-${index + 1})`,
  }));
  return (
    <Panel
      title={i18n("Tồn đọng hiện tại")}
      description={i18n("Ticket chưa giải quyết, chia theo tuổi. Ảnh chụp lúc xem, không phụ thuộc khoảng ngày.")}
    >
      <div className="space-y-4">
        <dl className="grid grid-cols-2 gap-x-6 gap-y-1.5">
          <Fact label={i18n("Đang mở")} value={formatNumber(backlog.open)} emphasis />
          <Fact label={i18n("Quá hạn")} value={formatNumber(backlog.overdue)} emphasis={backlog.overdue > 0} />
          <Fact label={i18n("Chưa giao")} value={formatNumber(backlog.unassigned)} emphasis={backlog.unassigned > 0} />
          <Fact label={i18n("Sắp trễ SLA")} value={formatNumber(backlog.at_risk)} emphasis={backlog.at_risk > 0} />
        </dl>
        {backlog.open === 0 ? (
          <p className="text-muted-foreground border-t pt-4 text-center text-sm">
            {i18n("Không còn ticket tồn đọng.")}
          </p>
        ) : (
          <div className="border-t pt-4">
            <RankedBars items={items} />
          </div>
        )}
      </div>
    </Panel>
  );
}

const STAR_COLORS = [
  "var(--viz-div-1)",
  "var(--viz-div-2)",
  "var(--viz-div-3)",
  "var(--viz-div-4)",
  "var(--viz-div-5)",
];

function CsatPanel({ report }: { report: ExecutiveReport }) {
  const { tx: i18n } = useLocale();
  const { distribution, low_scores: lowScores } = report.csat;
  const total = Object.values(distribution).reduce((sum, count) => sum + count, 0);
  const items: RankedItem[] = [5, 4, 3, 2, 1].map((star) => ({
    key: String(star),
    label: `${star} sao`,
    value: distribution[String(star)] ?? 0,
    color: STAR_COLORS[star - 1],
  }));
  return (
    <Panel
      title={i18n("Phân bố đánh giá CSAT")}
      description={i18n("Theo số sao khách chấm trong kỳ: đỏ là không hài lòng, xanh là hài lòng.")}
    >
      {total === 0 ? (
        <p className="text-muted-foreground py-6 text-center text-sm">
          {i18n("Chưa có đánh giá nào trong kỳ.")}
        </p>
      ) : (
        <div className="space-y-4">
          <RankedBars items={items} max={Math.max(...items.map((item) => item.value), 1)} />
          {lowScores > 0 && (
            <p className="border-t pt-3 text-xs leading-relaxed">
              <span className="font-semibold">{lowScores} {i18n("đánh giá từ 2 sao trở xuống")}</span>{" "}
              <span className="text-muted-foreground">{i18n("nên được liên hệ lại.")}</span>
            </p>
          )}
        </div>
      )}
    </Panel>
  );
}

function AiPanel({ report }: { report: ExecutiveReport }) {
  const { tx: i18n } = useLocale();
  const ai = report.ai;
  if (!ai?.enabled) return null;

  return (
    <Panel
      title={i18n("AI chatbot: từ phiên chat đến khách hàng")}
      description={i18n("Phiên chat của khách thật với bot (đã loại phiên thử nghiệm) và mức dùng token của tháng.")}
      actions={
        <Link
          href="/ai/dashboard"
          className="text-muted-foreground hover:text-foreground focus-visible:ring-ring inline-flex items-center gap-0.5 rounded-sm text-xs outline-none focus-visible:ring-2"
        >
          {i18n("Báo cáo AI")}
          <ArrowUpRight className="size-3.5" aria-hidden />
        </Link>
      }
    >
      {!ai.available || !ai.funnel ? (
        <p className="text-muted-foreground py-6 text-center text-sm">
          {i18n("Chưa đọc được số liệu phiên chat từ hệ thống AI.")}
        </p>
      ) : (
        <div className="grid gap-6 md:grid-cols-2">
          <Funnel
            steps={[
              { key: "sessions", label: "Phiên chat", count: ai.funnel[0]?.count ?? 0, hint: "Phiên khách thật bắt đầu trong kỳ" },
              { key: "engaged", label: "Có trao đổi (từ 2 lượt)", count: ai.funnel[1]?.count ?? 0 },
              { key: "leads", label: "Thu được thông tin liên hệ", count: ai.funnel[2]?.count ?? 0 },
              { key: "customers", label: "Thành khách hàng", count: ai.funnel[3]?.count ?? 0, hint: "Khách tạo từ lead của AI trong kỳ" },
            ]}
          />
          <div className="space-y-4">
            {ai.plan && (
              <Meter
                label={i18n("Token AI trong tháng")}
                used={ai.plan.tokens_used}
                limit={ai.plan.tokens_limit}
                unit="token"
                formatValue={formatCompact}
              />
            )}
            {ai.gaps && (
              <dl className="space-y-1.5 border-t pt-3">
                <Fact label={i18n("Câu bot chưa trả lời được")} value={formatNumber(ai.gaps.open)} emphasis={ai.gaps.open > 0} />
                <Fact label={i18n("Đã bổ sung kiến thức")} value={formatPercent(ai.gaps.closure_rate, 0)} />
              </dl>
            )}
          </div>
        </div>
      )}
    </Panel>
  );
}

function ExecutiveBody({ report }: { report: ExecutiveReport }) {
  const { tx: i18n } = useLocale();
  const { trend } = report;
  const grouped = GROUP_ORDER.map((group) => ({
    group,
    cards: report.scorecard.filter((card) => card.group === group),
  })).filter((entry) => entry.cards.length > 0);

  const ticketMode = singleMode(trend.tickets.length);
  const callMode = stackedMode(trend.calls.length);
  const aiMode = stackedMode(trend.ai?.length ?? 0);
  const aiTrend = trend.ai?.map((day) => ({ ...day, self_served: day.sessions - day.handoff }));

  return (
    <>
      <div className="grid gap-4 xl:grid-cols-5">
        <div className="xl:col-span-3">
          <AlertList alerts={report.alerts} className="h-full" />
        </div>
        <div className="xl:col-span-2">
          <InsightList insights={report.insights} />
        </div>
      </div>

      {grouped.map(({ group, cards }) => (
        <Section key={group} title={GROUP_TITLES[group]}>
          <TileGrid>
            {cards.map((card) => (
              <ScorecardTile key={card.key} card={card} trend={trend} />
            ))}
          </TileGrid>
        </Section>
      ))}

      <Section title={i18n("Xu hướng theo ngày")}>
        <div className="grid gap-4 lg:grid-cols-2">
          <TrendChart
            title={i18n("Ticket mới và đã xử lý")}
            data={trend.tickets}
            series={[
              { key: "created", label: "Ticket mới", color: "var(--viz-1)", type: ticketMode },
              { key: "resolved", label: "Đã xử lý", color: "var(--viz-3)", type: ticketMode },
            ]}
          />
          <TrendChart
            title={i18n("Tồn đọng cuối ngày")}
            description={i18n("Số ticket chưa giải quyết vào cuối mỗi ngày")}
            data={trend.tickets}
            series={[{ key: "backlog", label: "Tồn đọng", color: "var(--viz-1)", type: "area" }]}
          />
          <TrendChart
            title={i18n("Cuộc gọi đến")}
            description={i18n("Đã nghe và nhỡ, cộng lại là tổng cuộc gọi đến")}
            data={trend.calls}
            series={[
              { key: "answered", label: "Đã nghe", color: "var(--viz-3)", stackId: "inbound", type: callMode },
              { key: "missed", label: "Nhỡ", color: "var(--viz-2)", stackId: "inbound", type: callMode },
            ]}
          />
          {aiTrend && (
            <TrendChart
              title={i18n("Phiên chat AI")}
              description={i18n("Bot tự xử lý và phải chuyển nhân viên (gồm cả phiên thử nghiệm)")}
              data={aiTrend}
              series={[
                { key: "self_served", label: "Bot tự xử lý", color: "var(--viz-3)", stackId: "sessions", type: aiMode },
                { key: "handoff", label: "Chuyển nhân viên", color: "var(--viz-2)", stackId: "sessions", type: aiMode },
              ]}
            />
          )}
        </div>
      </Section>

      <Section title={i18n("Tình trạng hiện tại")}>
        <div className="grid gap-4 lg:grid-cols-3">
          <BacklogPanel report={report} />
          <CallbackPanel report={report} />
          <CsatPanel report={report} />
        </div>
        {report.ai?.enabled && <AiPanel report={report} />}
      </Section>
    </>
  );
}

export function ExecutiveOverview({ range }: { range: AnalyticsRange }) {
  return (
    <ReportShell kind="executive" range={range}>
      {(report) => <ExecutiveBody report={report} />}
    </ReportShell>
  );
}
