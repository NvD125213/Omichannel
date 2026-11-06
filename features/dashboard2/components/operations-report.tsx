"use client";

import { Download } from "lucide-react";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  useExportOperationsReport,
  useOperationsReport,
} from "@/hooks/ticket/ticket-reports/use-ticket-report";
import type {
  OperationsReportDay,
  OperationsReportParams,
} from "@/services/ticket/ticket-reports/services";

// Token --chart-1, --chart-2 ở dark mode không đạt độ tương phản trên nền tối
const FIRST_SERIES = { light: "#f54a00", dark: "#3b82f6" };
const SECOND_SERIES = { light: "#009689", dark: "#0d9488" };

const ticketChartConfig = {
  tickets_created: { label: "Ticket tạo", theme: FIRST_SERIES },
  tickets_closed: { label: "Ticket đóng", theme: SECOND_SERIES },
} satisfies ChartConfig;

const callChartConfig = {
  calls_inbound: { label: "Cuộc gọi đến", theme: FIRST_SERIES },
  calls_missed: { label: "Cuộc gọi nhỡ", theme: SECOND_SERIES },
} satisfies ChartConfig;

function formatDuration(seconds: number | null) {
  if (seconds === null) return "—";
  const total = Math.round(seconds);
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const rest = total % 60;
  if (hours) return `${hours} giờ ${minutes} phút`;
  if (minutes) return `${minutes} phút ${rest} giây`;
  return `${rest} giây`;
}

function formatMinutes(minutes: number | null) {
  return minutes === null ? "—" : formatDuration(minutes * 60);
}

function StatTile({ label, value }: { label: string; value: string | number }) {
  return (
    <Card className="gap-1 py-4">
      <CardHeader className="px-4">
        <CardTitle className="text-muted-foreground text-sm font-normal">
          {label}
        </CardTitle>
      </CardHeader>
      <CardContent className="px-4 text-2xl font-semibold tabular-nums">
        {value}
      </CardContent>
    </Card>
  );
}

function DailyChart({
  title,
  config,
  data,
}: {
  title: string;
  config: ChartConfig;
  data: OperationsReportDay[];
}) {
  const keys = Object.keys(config);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <ChartContainer config={config} className="h-64 w-full">
          <BarChart data={data} barGap={2}>
            <CartesianGrid vertical={false} strokeOpacity={0.4} />
            <XAxis
              dataKey="date"
              tickLine={false}
              axisLine={false}
              minTickGap={24}
              tickFormatter={(value: string) =>
                value.slice(8) + "/" + value.slice(5, 7)
              }
            />
            <YAxis
              allowDecimals={false}
              tickLine={false}
              axisLine={false}
              width={32}
            />
            <ChartTooltip content={<ChartTooltipContent />} />
            <ChartLegend content={<ChartLegendContent />} />
            {keys.map((key) => (
              <Bar
                key={key}
                dataKey={key}
                fill={`var(--color-${key})`}
                radius={[4, 4, 0, 0]}
                maxBarSize={20}
              />
            ))}
          </BarChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}

export function OperationsReportSection({
  since,
  until,
}: OperationsReportParams) {
  const { data, isLoading } = useOperationsReport({ since, until }, true);
  const exportReport = useExportOperationsReport();

  if (isLoading) return <Skeleton className="h-72 w-full" />;
  if (!data || data.status_code >= 400) {
    return (
      <p className="text-muted-foreground text-sm">
        {data?.message ?? "Không tải được báo cáo vận hành."}
      </p>
    );
  }

  const report = data.data;
  const { tickets, calls } = report;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-muted-foreground text-sm">
          {report.scope === "self"
            ? "Số liệu của riêng bạn."
            : "Số liệu toàn bộ tenant."}
        </p>
        <Button
          size="sm"
          variant="outline"
          disabled={exportReport.isPending}
          onClick={() => exportReport.mutate({ since, until })}
        >
          <Download className="size-4" />
          {exportReport.isPending ? "Đang xuất..." : "Xuất Excel"}
        </Button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile label="Ticket tạo mới" value={tickets.created} />
        <StatTile label="Ticket đã đóng" value={tickets.closed} />
        <StatTile label="Ticket trễ SLA" value={tickets.sla_breached} />
        <StatTile
          label="Tỷ lệ đạt SLA"
          value={
            tickets.sla_compliance_rate === null
              ? "—"
              : `${tickets.sla_compliance_rate}%`
          }
        />
        <StatTile
          label="Xử lý trung bình"
          value={formatMinutes(tickets.avg_resolution_minutes)}
        />
        <StatTile label="Cuộc gọi đến" value={calls.inbound} />
        <StatTile label="Cuộc gọi nhỡ" value={calls.missed} />
        <StatTile
          label="Thời lượng trung bình"
          value={formatDuration(calls.avg_duration_seconds)}
        />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <DailyChart
          title="Ticket theo ngày"
          config={ticketChartConfig}
          data={report.daily}
        />
        <DailyChart
          title="Cuộc gọi theo ngày"
          config={callChartConfig}
          data={report.daily}
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Hiệu suất theo nhân viên</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          {report.agents.length === 0 ? (
            <p className="text-muted-foreground text-sm">
              Chưa có dữ liệu trong khoảng này.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nhân viên</TableHead>
                  <TableHead className="text-right">Được giao</TableHead>
                  <TableHead className="text-right">Đã đóng</TableHead>
                  <TableHead className="text-right">Trễ SLA</TableHead>
                  <TableHead className="text-right">Xử lý TB</TableHead>
                  <TableHead className="text-right">Gọi đã nghe</TableHead>
                  <TableHead className="text-right">Gọi nhỡ</TableHead>
                  <TableHead className="text-right">Thời lượng</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {report.agents.map((agent) => (
                  <TableRow key={agent.user_id}>
                    <TableCell>{agent.name ?? "Không xác định"}</TableCell>
                    <TableCell className="text-right tabular-nums">
                      {agent.tickets_assigned}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {agent.tickets_closed}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {agent.tickets_breached}
                    </TableCell>
                    <TableCell className="text-right">
                      {formatMinutes(agent.avg_resolution_minutes)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {agent.calls_answered}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {agent.calls_missed}
                    </TableCell>
                    <TableCell className="text-right">
                      {formatDuration(agent.call_duration_seconds)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
