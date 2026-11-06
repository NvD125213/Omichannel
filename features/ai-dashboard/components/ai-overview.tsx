"use client";

import { EmptyData } from "@/components/empty-data";
import { Skeleton } from "@/components/ui/skeleton";
import { useGetGraphSummary } from "@/hooks/chatbot-kg-core/use-chatbot-kg-core";
import { useGraphAccess } from "@/hooks/use-graph-id";
import {
  CheckCircle2,
  Clock,
  FileText,
  Network,
  TriangleAlert,
} from "lucide-react";
import { AiUsageReport } from "./ai-usage-report";
import StatiticCard from "./statitic-card";

function formatCount(value: number | undefined) {
  return typeof value === "number" ? value.toLocaleString("vi-VN") : "Chưa có";
}

export function AiOverview() {
  const { graphId, hasGraphAccess, isAuthPending } = useGraphAccess();
  const { data, isLoading, isError } = useGetGraphSummary(graphId);

  if (isAuthPending || (hasGraphAccess && isLoading)) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((item) => (
          <Skeleton key={item} className="h-36 rounded-2xl" />
        ))}
      </div>
    );
  }

  if (!hasGraphAccess) {
    return (
      <EmptyData
        icon={Network}
        title="Chưa có đồ thị tri thức"
        description="Tài khoản của bạn chưa được gắn đồ thị tri thức nên chưa có số liệu để hiển thị."
        showButton={false}
      />
    );
  }

  if (isError || !data) {
    return (
      <EmptyData
        icon={TriangleAlert}
        title="Không lấy được số liệu"
        description="Dịch vụ AI chưa phản hồi. Hãy thử tải lại trang sau ít phút."
        showButton={false}
      />
    );
  }

  // KG Core chỉ trả các trạng thái đang có tài liệu, thiếu nghĩa là 0
  const documents = data.documents;
  const totalDocuments = documents?.total ?? 0;
  const readyDocuments = Number(documents?.ready ?? 0);
  const failedDocuments = documents?.failed ?? 0;
  const pendingDocuments = Math.max(
    totalDocuments - readyDocuments - failedDocuments,
    0,
  );

  return (
    <div className="space-y-6">
      <p className="text-sm text-muted-foreground">
        Đồ thị tri thức:{" "}
        <span className="font-medium text-foreground">{data.graph.name}</span>
      </p>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatiticCard
          title="Tài liệu"
          value={formatCount(totalDocuments)}
          Icon={FileText}
          iconWrapperClassName="bg-sky-100 dark:bg-sky-950/50"
          iconClassName="text-sky-600 dark:text-sky-400"
        />
        <StatiticCard
          title="Đã xử lý xong"
          value={formatCount(readyDocuments)}
          Icon={CheckCircle2}
          iconWrapperClassName="bg-emerald-100 dark:bg-emerald-950/50"
          iconClassName="text-emerald-600 dark:text-emerald-400"
        />
        <StatiticCard
          title="Đang chờ xử lý"
          value={formatCount(pendingDocuments)}
          description={`Hàng đợi: ${formatCount(data.ingest_queue_size)}`}
          Icon={Clock}
          iconWrapperClassName="bg-amber-100 dark:bg-amber-950/50"
          iconClassName="text-amber-600 dark:text-amber-400"
        />
        <StatiticCard
          title="Xử lý lỗi"
          value={formatCount(failedDocuments)}
          Icon={TriangleAlert}
          iconWrapperClassName="bg-rose-100 dark:bg-rose-950/50"
          iconClassName="text-rose-600 dark:text-rose-400"
        />
      </div>

      <AiUsageReport graphId={graphId} />
    </div>
  );
}
