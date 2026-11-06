"use client";

import { useParams } from "next/navigation";
import { ProtectedRoute } from "@/components/protected-route";
import { PERMISSIONS } from "@/constants/permission";
import { CustomerProfileView } from "@/features/customers/components/customer-profile";

export default function CustomerProfilePage() {
  const { customerId } = useParams<{ customerId: string }>();

  return (
    <ProtectedRoute requiredPermissions={[PERMISSIONS.VIEW_CUSTOMERS]}>
      <CustomerProfileView customerId={customerId} />
    </ProtectedRoute>
  );
}
