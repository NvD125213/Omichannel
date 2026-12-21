"use client";

import { Suspense } from "react";
import { ProtectedRoute } from "@/components/protected-route";
import { PERMISSIONS } from "@/constants/permission";
import { ZaloPrivatePage } from "@/features/zalo-private/components/zalo-private-page";

export default function ZaloPrivateRoute() {
  return (
    <ProtectedRoute requiredPermissions={[PERMISSIONS.USE_ZALO_PRIVATE]}>
      {/* Trang đọc ?thread= (mở từ thông báo) nên cần Suspense */}
      <Suspense>
        <ZaloPrivatePage />
      </Suspense>
    </ProtectedRoute>
  );
}
