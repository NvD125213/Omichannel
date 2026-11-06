"use client";

import { IconReportMoney } from "@tabler/icons-react";
import { Home } from "lucide-react";
import { AppBreadcrumb } from "@/components/breadcrumb";
import { ProtectedRoute } from "@/components/protected-route";
import { PERMISSIONS } from "@/constants/permission";
import { SlaList } from "@/features/tickets/ticket-sla/components/sla-list";

export default function TicketSlasPage() {
  return (
    <ProtectedRoute requiredPermissions={[PERMISSIONS.VIEW_TICKETS]}>
      <div className="space-y-4 px-4 py-4 lg:px-6">
        <AppBreadcrumb
          items={[
            { label: "Trang chủ", href: "/", icon: <Home className="size-4" /> },
            {
              label: "Tickets",
              href: "/tickets",
              icon: <IconReportMoney className="size-4" />,
            },
            { label: "Quản lý SLA", href: "/tickets/slas" },
          ]}
        />
        <div>
          <h1 className="text-lg font-semibold">Quản lý SLA</h1>
          <p className="text-muted-foreground text-sm">
            Thời gian phản hồi và xử lý theo mức ưu tiên. Mỗi mức nên có một SLA
            đang áp dụng; nếu có nhiều, ticket dùng SLA tạo sớm nhất.
          </p>
        </div>
        <SlaList />
      </div>
    </ProtectedRoute>
  );
}
