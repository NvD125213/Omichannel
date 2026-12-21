"use client";

import { useParams } from "next/navigation";
import { TenantDetail } from "@/features/platform/components/tenant-detail";

export default function AdminTenantPage() {
  const { tenantId } = useParams<{ tenantId: string }>();
  return <TenantDetail tenantId={tenantId} />;
}
