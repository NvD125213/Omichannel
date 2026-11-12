"use client";

import { ProtectedRoute } from "@/components/protected-route";
import { PERMISSIONS } from "@/constants/permission";
import { TasksPage } from "@/features/tasks/components/tasks-page";

export default function WorkTasksPage() {
  return (
    <ProtectedRoute requiredPermissions={[PERMISSIONS.VIEW_CUSTOMERS]}>
      <TasksPage />
    </ProtectedRoute>
  );
}
