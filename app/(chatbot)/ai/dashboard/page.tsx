import { AiOverview } from "@/features/ai-dashboard/components/ai-overview";

export default function AIDashboardPage() {
  return (
    <>
      <div className="px-4 py-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-2">
          <h1 className="text-2xl font-bold tracking-tight">Tổng quan AI</h1>
          <p className="text-muted-foreground">
            Số liệu thật từ đồ thị tri thức của doanh nghiệp
          </p>
        </div>
      </div>

      <div className="@container/main space-y-4 px-4 pb-6 sm:space-y-6 sm:px-6 lg:px-8">
        <AiOverview />
      </div>
    </>
  );
}
