"use client";

import { ProtectedRoute } from "@/components/protected-route";
import { PERMISSIONS } from "@/constants/permission";
import { ZaloCampaignsPage } from "@/features/zalo-zbs/components/campaigns-page";

export default function ZaloCampaignsRoute() {
  return (
    <ProtectedRoute
      requiredPermissions={[PERMISSIONS.SEND_ZALO_TEMPLATE, PERMISSIONS.VIEW_ZALO_CAMPAIGNS, PERMISSIONS.SEND_ZALO_CALL_REQUEST]}
    >
      <ZaloCampaignsPage />
    </ProtectedRoute>
  );
}
