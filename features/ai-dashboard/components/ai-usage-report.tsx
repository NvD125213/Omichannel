"use client";

import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { PERMISSIONS } from "@/constants/permission";
import { useAuth } from "@/contexts/auth-context";
import { useGetAiUsage } from "@/hooks/chatbot-kg-core/use-chatbot-kg-core";
import {
  Coins,
  Headset,
  MessagesSquare,
  Repeat2,
  UserRoundCheck,
} from "lucide-react";
import { useState } from "react";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { GapToFaqDialog } from "./gap-to-faq-dialog";
import StatiticCard from "./statitic-card";

const RANGE_OPTIONS = [
  { days: 7, label: "7 ngày qua" },
  { days: 30, label: "30 ngày qua" },
  { days: 90, label: "90 ngày qua" },
];

const GAP_REASONS: Record<string, string> = {
  out_of_scope: "Ngoài phạm vi",
  price_missing: "Thiếu bảng giá",
  no_context: "Thiếu tài liệu",
  bot_admitted_unknown: "Bot không biết",
};

const chartConfig = {
  sessions: { label: "Phiên chat", color: "var(--chart-1)" },
} satisfies ChartConfig;

function formatNumber(value: number) {
  return value.toLocaleString("vi-VN");
}

function formatDay(value: string) {
  const [, month, day] = value.split("-");
  return day ? `${day}/${month}` : value;
}

function percent(part: number, total: number) {
  return total ? `${Math.round((part / total) * 100)}%` : "0%";
}

export function AiUsageReport({ graphId }: { graphId: string }) {
  const [days, setDays] = useState(30);
  const { hasPermission } = useAuth();
  const canManage = hasPermission(PERMISSIONS.MANAGE_KG_RESOURCES);
  const [activeGap, setActiveGap] = useState<{
    question_key: string;
    sample_question: string;
  } | null>(null);
  const { overview, timeseries, topics, gaps, isLoading, isError } =
    useGetAiUsage(graphId, days);

  const series = timeseries?.series ?? [];
  const topTopics = topics?.top ?? [];
  const topGaps = gaps?.items ?? [];
  const maxTopic = Math.max(...topTopics.map((item) => item.sessions), 1);
  const sessions = overview?.sessions ?? 0;

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">Sử dụng AI</h2>
        <Select
          value={String(days)}
          onValueChange={(value) => setDays(Number(value))}
        >
          <SelectTrigger className="h-8 w-36" aria-label="Khoảng thời gian">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {RANGE_OPTIONS.map((option) => (
              <SelectItem key={option.days} value={String(option.days)}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <Skeleton className="h-72 rounded-2xl" />
      ) : isError || !overview ? (
        <p className="text-muted-foreground rounded-lg border p-6 text-center text-sm">
          Chưa lấy được số liệu sử dụng từ dịch vụ AI.
        </p>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatiticCard
              title="Phiên chat"
              value={formatNumber(sessions)}
              description={`${formatNumber(overview.turns)} lượt trao đổi`}
              Icon={MessagesSquare}
            />
            <StatiticCard
              title="Chuyển nhân viên"
              value={percent(overview.handoff_sessions, sessions)}
              description={`${formatNumber(overview.handoff_sessions)} phiên`}
              Icon={Headset}
            />
            <StatiticCard
              title="Thu được lead"
              value={formatNumber(overview.lead_sessions)}
              description={`${formatNumber(overview.hot_lead_sessions)} phiên quan tâm cao`}
              Icon={UserRoundCheck}
            />
            <StatiticCard
              title="Token đã dùng"
              value={formatNumber(overview.tokens.llm_total)}
              description={`Trung bình ${formatNumber(overview.avg_turns_per_session)} lượt mỗi phiên`}
              Icon={Coins}
            />
          </div>

          <div className="grid gap-4 xl:grid-cols-3">
            <div className="rounded-lg border p-4 xl:col-span-2">
              <h3 className="mb-3 text-sm font-semibold">Phiên chat theo ngày</h3>
              {series.length === 0 ? (
                <p className="text-muted-foreground py-16 text-center text-sm">
                  Chưa có phiên chat trong khoảng này
                </p>
              ) : (
                <ChartContainer
                  config={chartConfig}
                  className="aspect-auto h-60 w-full"
                  aria-label="Biểu đồ số phiên chat theo ngày"
                >
                  <BarChart data={series} margin={{ left: -16, right: 8 }}>
                    <CartesianGrid vertical={false} strokeOpacity={0.4} />
                    <XAxis
                      dataKey="bucket"
                      tickFormatter={formatDay}
                      tickLine={false}
                      axisLine={false}
                      minTickGap={24}
                    />
                    <YAxis
                      allowDecimals={false}
                      tickLine={false}
                      axisLine={false}
                    />
                    <ChartTooltip
                      content={
                        <ChartTooltipContent
                          labelFormatter={(value) => formatDay(String(value))}
                        />
                      }
                    />
                    <Bar
                      dataKey="sessions"
                      fill="var(--color-sessions)"
                      radius={[4, 4, 0, 0]}
                      maxBarSize={28}
                    />
                  </BarChart>
                </ChartContainer>
              )}
            </div>

            <div className="rounded-lg border p-4">
              <h3 className="mb-3 text-sm font-semibold">Chủ đề khách hỏi</h3>
              {topTopics.length === 0 ? (
                <p className="text-muted-foreground py-16 text-center text-sm">
                  Chưa phân loại được chủ đề
                </p>
              ) : (
                <ul className="space-y-3">
                  {topTopics.map((item) => (
                    <li key={item.topic} className="space-y-1 text-sm">
                      <div className="flex justify-between gap-3">
                        <span className="min-w-0 truncate" title={item.topic}>
                          {item.topic}
                        </span>
                        <span className="text-muted-foreground tabular-nums">
                          {formatNumber(item.sessions)}
                        </span>
                      </div>
                      <div className="bg-muted h-1.5 overflow-hidden rounded-full">
                        <div
                          className="bg-chart-1 h-full rounded-full"
                          style={{
                            width: `${(item.sessions / maxTopic) * 100}%`,
                          }}
                        />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          <div className="rounded-lg border p-4">
            <h3 className="text-sm font-semibold">Câu bot chưa trả lời tốt</h3>
            <p className="text-muted-foreground mb-3 text-xs">
              Bổ sung FAQ hoặc tài liệu cho các câu này để bot trả lời được.
            </p>
            {topGaps.length === 0 ? (
              <p className="text-muted-foreground py-6 text-center text-sm">
                Chưa ghi nhận câu nào trong khoảng này
              </p>
            ) : (
              <ul className="divide-y">
                {topGaps.map((gap) => (
                  <li
                    key={gap.question_key}
                    className="flex items-center gap-3 py-2 text-sm"
                  >
                    <Repeat2 className="text-muted-foreground size-4 shrink-0" />
                    <span className="min-w-0 flex-1 truncate">
                      {gap.sample_question}
                    </span>
                    <span className="text-muted-foreground shrink-0 text-xs">
                      {GAP_REASONS[gap.reason] ?? gap.reason}
                    </span>
                    <span className="w-12 shrink-0 text-right tabular-nums">
                      {formatNumber(gap.count)} lần
                    </span>
                    {canManage && (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="h-7 shrink-0"
                        onClick={() => setActiveGap(gap)}
                      >
                        Thêm FAQ
                      </Button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </>
      )}
      {activeGap && (
        <GapToFaqDialog
          graphId={graphId}
          gap={activeGap}
          onClose={() => setActiveGap(null)}
        />
      )}
    </section>
  );
}
