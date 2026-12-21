"use client";


import { useLocale } from "@/contexts/locale-context";
import { IconReportMoney } from "@tabler/icons-react";
import { Home } from "lucide-react";
import { AppBreadcrumb } from "@/components/breadcrumb";
import { ProtectedRoute } from "@/components/protected-route";
import { PERMISSIONS } from "@/constants/permission";
import { TicketDistributionForm } from "@/features/tickets/ticket-distribution/components/ticket-distribution-form";

export default function TicketDistributionPage() {
  const { tx: i18n } = useLocale();
  return (
    <ProtectedRoute requiredPermissions={[
        PERMISSIONS.VIEW_OWN_TENANT_SETTINGS,
        PERMISSIONS.MANAGE_TICKET_DISTRIBUTION,
      ]}>
      <div className="space-y-4 px-4 py-4 lg:px-6">
        <AppBreadcrumb
          items={[
            { label: "Trang chủ", href: "/", icon: <Home className="size-4" /> },
            {
              label: "Tickets",
              href: "/tickets",
              icon: <IconReportMoney className="size-4" />,
            },
            { label: "Phân phối ticket", href: "/tickets/distribution" },
          ]}
        />
        <h1 className="text-lg font-semibold">{i18n("Phân phối ticket")}</h1>
        <TicketDistributionForm />
      </div>
    </ProtectedRoute>
  );
}
