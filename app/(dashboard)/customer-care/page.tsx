"use client";

import { ProtectedRoute } from "@/components/protected-route";
import { PERMISSIONS } from "@/constants/permission";
import { CarePage } from "@/features/customer-care/components/care-page";

export default function CustomerCarePage() {
  return (
    <ProtectedRoute requiredPermissions={[PERMISSIONS.VIEW_CUSTOMER_CARE]}>
      <CarePage />
    </ProtectedRoute>
  );
}
