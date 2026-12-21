"use client";

import { ProtectedRoute } from "@/components/protected-route";
import { PERMISSIONS } from "@/constants/permission";
import { LeadsCustomerFeature } from "@/features/customers/components/leads/leads-data-table";

/**
 * Khách hàng tiềm năng từ mọi nguồn (AI agent thu trong chat, khách điền form, nhân viên nhập, nhập file...)
 * nằm chung một danh sách và lọc theo nguồn. Lead của KG Core chỉ dùng thử nghiệm trước đây nên đã bỏ.
 */
export default function LeadPage() {
  return (
    <ProtectedRoute requiredPermissions={[PERMISSIONS.VIEW_CUSTOMERS]}>
      <div className="flex h-full min-h-0 flex-col">
        <LeadsCustomerFeature />
      </div>
    </ProtectedRoute>
  );
}
